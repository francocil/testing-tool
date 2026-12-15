import os
import secrets
import logging
from datetime import datetime, timedelta
from typing import Optional
from pathlib import Path
from dotenv import load_dotenv
from fastapi import HTTPException, status
from fastapi_mail import FastMail, MessageSchema, ConnectionConfig, MessageType, NameEmail
from sqlalchemy.orm import Session
from pydantic import EmailStr, SecretStr

from models.usuario import Usuario
from models.password_reset import PasswordResetToken
from models.parametro import Parametro
from core.security import hash_password, verify_password
from services.auditoria import registrar_evento
from schemas.auditoria import AuditoriaCreate

logger = logging.getLogger("auth_service")

# ============================================================
# Carga robusta del archivo .env
# ============================================================
BASE_DIR = Path(__file__).resolve().parent.parent  # carpeta backend
ENV_PATH = BASE_DIR / ".env"
load_dotenv(dotenv_path=ENV_PATH)

# ============================================================
# Lectura dinámica con fallback a .env / Parámetros
# ============================================================
def _get_param_val(db: Optional[Session], clave: str, default: str = "") -> str:
    if db is not None:
        try:
            p = db.query(Parametro).filter(Parametro.clave == clave).first()
            if p and p.valor and str(p.valor).strip():
                return str(p.valor).strip()
        except Exception as ex:
            logger.warning(f"Error consultando parametro {clave} en BD: {ex}")
    return os.getenv(clave, default)

# ============================================================
# Configuración de fastapi-mail (SSD-01)
# ============================================================
def get_mail_config(db: Optional[Session] = None) -> ConnectionConfig:
    mailer = _get_param_val(db, "MAIL_MAILER", os.getenv("MAIL_MAILER", "smtp")).lower()
    scheme = _get_param_val(db, "MAIL_SCHEME", os.getenv("MAIL_SCHEME", "smtps")).lower()
    server = _get_param_val(db, "MAIL_SERVER", os.getenv("MAIL_SERVER", "zimbra.dime.gob.ar"))
    port_str = _get_param_val(db, "MAIL_PORT", os.getenv("MAIL_PORT", "465"))
    port = int(port_str) if port_str.isdigit() else 465
    from_email = _get_param_val(db, "MAIL_FROM", os.getenv("MAIL_FROM", "hit@dgidd.gob.ar"))
    from_name = _get_param_val(db, "MAIL_FROM_NAME", os.getenv("MAIL_FROM_NAME", "HIT - DGiDD"))
    username = _get_param_val(db, "MAIL_USERNAME", os.getenv("MAIL_USERNAME", "hit@dgidd.gob.ar"))
    # La contraseña SMTP se lee preferentemente desde .env (MAIL_PASSWORD) por seguridad
    password = os.getenv("MAIL_PASSWORD") or _get_param_val(db, "MAIL_PASSWORD", "")

    if mailer != "smtp":
        logger.warning(f"MAIL_MAILER configurado en '{mailer}'; usando transporte SMTP.")

    # MAIL_SCHEME=smtps -> SSL/TLS directo (puerto 465); otro valor -> STARTTLS o flags explícitos
    if scheme == "smtps":
        use_ssl_tls = True
        use_starttls = False
    elif scheme in ("starttls", "tls"):
        use_ssl_tls = False
        use_starttls = True
    else:
        tls_str = _get_param_val(db, "MAIL_TLS", os.getenv("MAIL_TLS", "False"))
        ssl_str = _get_param_val(db, "MAIL_SSL", os.getenv("MAIL_SSL", "True"))
        use_starttls = str(tls_str).lower() == "true"
        use_ssl_tls = str(ssl_str).lower() == "true"

    return ConnectionConfig(
        MAIL_USERNAME=str(username),
        MAIL_PASSWORD=SecretStr(str(password)),
        MAIL_FROM=str(from_email),
        MAIL_FROM_NAME=str(from_name),
        MAIL_PORT=port,
        MAIL_SERVER=str(server),
        MAIL_STARTTLS=use_starttls,
        MAIL_SSL_TLS=use_ssl_tls,
        USE_CREDENTIALS=True,
        VALIDATE_CERTS=True,
    )

def _extract_origin(origin_or_referer: Optional[str]) -> Optional[str]:
    if not origin_or_referer:
        return None
    from urllib.parse import urlparse
    try:
        parsed = urlparse(origin_or_referer.strip())
        if parsed.scheme in ("http", "https") and parsed.netloc:
            return f"{parsed.scheme}://{parsed.netloc}"
    except Exception:
        return None
    return None


def _resolve_frontend_url(db: Optional[Session], request_origin: Optional[str] = None) -> str:
    configured = _get_param_val(db, "FRONTEND_URL", "").strip().rstrip("/")
    req_origin = _extract_origin(request_origin)

    is_configured_local = (
        not configured
        or "localhost" in configured.lower()
        or "127.0.0.1" in configured.lower()
    )

    # Si FRONTEND_URL en BD sigue en localhost y el request viene desde una IP/dominio real, usar ese Origin automáticamente
    if req_origin and is_configured_local:
        return req_origin.rstrip("/")
    if configured:
        return configured
    if req_origin:
        return req_origin.rstrip("/")
    return "http://localhost:5173"


def _safe_recipient_name(nombre: Optional[str]) -> str:
    # Evitar comas en el Display Name porque servidores como Zimbra las interpretan como separador de destinatarios
    return (nombre or "Usuario").replace(",", " ").replace('"', "").strip()


# ============================================================
# Solicitar recuperación de contraseña
# ============================================================
async def solicitar_recuperacion(
    db: Session,
    email: EmailStr,
    ip: Optional[str] = None,
    user_agent: Optional[str] = None,
    request_origin: Optional[str] = None,
) -> bool:
    user = (
        db.query(Usuario)
        .filter(Usuario.email == email, Usuario.activo == True)
        .first()
    )
    if user:
        # Invalidar tokens anteriores
        db.query(PasswordResetToken).filter(
            PasswordResetToken.user_id == user.id,
            PasswordResetToken.utilizado == False
        ).update({"utilizado": True})

        reset_mins_str = _get_param_val(db, "PASSWORD_RESET_TOKEN_MINUTES", "60")
        reset_mins = int(reset_mins_str) if reset_mins_str.isdigit() and int(reset_mins_str) > 0 else 60

        token = secrets.token_urlsafe(32)
        expiracion = datetime.utcnow() + timedelta(minutes=reset_mins)

        db_token = PasswordResetToken(
            user_id=user.id,
            token=token,
            fecha_expiracion=expiracion,
        )
        db.add(db_token)
        db.commit()
        db.refresh(db_token)

        frontend_url = _resolve_frontend_url(db, request_origin=request_origin)
        reset_link = f"{frontend_url.rstrip('/')}/reset-password?token={token}"

        html_body = f"""
        <div style="font-family: Arial, Helvetica, sans-serif; color: #1f2937; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 10px;">
          <h2 style="color: #005CA2; margin-top: 0;">Recuperación de Contraseña — HIT - DGiDD</h2>
          <p>Hola <strong>{user.nombre}</strong>,</p>
          <p>Recibimos una solicitud para restablecer tu contraseña de acceso en la plataforma <strong>Quality Assurance Tool</strong>.</p>
          <p>Hacé clic en el siguiente botón para definir tu nueva contraseña (enlace válido por <strong>{reset_mins} minutos</strong>):</p>
          <p style="text-align: center; margin: 24px 0;">
            <a href="{reset_link}" target="_blank" rel="noopener noreferrer"
               style="background-color: #005CA2; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">
              Cambiar mi contraseña
            </a>
          </p>
          <p style="font-size: 13px; color: #4b5563;">
            Si el botón no funciona, copiá o hacé clic en el siguiente enlace:<br/>
            <a href="{reset_link}" target="_blank" rel="noopener noreferrer" style="color: #005CA2; word-break: break-all;">{reset_link}</a>
          </p>
          <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 20px 0;" />
          <p style="font-size: 12px; color: #6b7280;">Si no solicitaste este cambio, podés ignorar este mensaje de forma segura.</p>
        </div>
        """

        message = MessageSchema(
            subject="Recuperación de Contraseña - HIT - DGiDD",
            recipients=[NameEmail(name="", email=email)],
            body=html_body,
            subtype=MessageType.html,
        )

        conf = get_mail_config(db)
        fm = FastMail(conf)
        await fm.send_message(message)

        registrar_evento(
            db,
            AuditoriaCreate(
                usuario_id=user.id,
                accion="password_reset_requested",
                entidad_tipo="USUARIO",
                entidad_id=user.id,
                detalles={"email": email},
                ip=ip,
                user_agent=user_agent,
            ),
        )
        return True
    return False


# ============================================================
# Enviar correo de bienvenida y enlace de cambio de contraseña
# ============================================================
async def enviar_correo_bienvenida_usuario(
    db: Session,
    user_id: int,
    request_origin: Optional[str] = None,
) -> bool:
    user = db.query(Usuario).filter(Usuario.id == user_id, Usuario.activo == True).first()
    if not user or not user.email:
        return False

    try:
        reset_mins_str = _get_param_val(db, "PASSWORD_RESET_TOKEN_MINUTES", "60")
        reset_mins = int(reset_mins_str) if reset_mins_str.isdigit() and int(reset_mins_str) > 0 else 60

        token = secrets.token_urlsafe(32)
        expiracion = datetime.utcnow() + timedelta(minutes=reset_mins)

        db_token = PasswordResetToken(
            user_id=user.id,
            token=token,
            fecha_expiracion=expiracion,
        )
        db.add(db_token)
        db.commit()
        db.refresh(db_token)

        frontend_url = _resolve_frontend_url(db, request_origin=request_origin)
        reset_link = f"{frontend_url.rstrip('/')}/reset-password?token={token}"

        html_body = f"""
        <div style="font-family: Arial, Helvetica, sans-serif; color: #1f2937; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 10px;">
          <h2 style="color: #005CA2; margin-top: 0;">Bienvenido/a a HIT - DGiDD — Acceso Habilitado</h2>
          <p>Hola <strong>{user.nombre}</strong>,</p>
          <p>Se ha creado tu usuario de acceso en la plataforma <strong>HIT - DGiDD (Quality Assurance Tool)</strong>.</p>
          <div style="background-color: #f3f4f6; padding: 14px 16px; border-radius: 8px; margin: 16px 0;">
            <p style="margin: 4px 0;"><strong>Usuario / Correo:</strong> {user.email}</p>
            <p style="margin: 4px 0;"><strong>Contraseña inicial:</strong> {user.email}</p>
          </div>
          <p>Por seguridad, te pedimos cambiar tu contraseña desde el siguiente botón (enlace válido por <strong>{reset_mins} minutos</strong>):</p>
          <p style="text-align: center; margin: 24px 0;">
            <a href="{reset_link}" target="_blank" rel="noopener noreferrer"
               style="background-color: #005CA2; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">
              Cambiar mi contraseña
            </a>
          </p>
          <p style="font-size: 13px; color: #4b5563;">
            También podés abrir directamente este enlace:<br/>
            <a href="{reset_link}" target="_blank" rel="noopener noreferrer" style="color: #005CA2; word-break: break-all;">{reset_link}</a>
          </p>
          <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 20px 0;" />
          <p style="font-size: 12px; color: #6b7280;">
            Si el enlace expiró, podés solicitar uno nuevo desde la pantalla de inicio de sesión haciendo clic en <em>¿Olvidaste tu contraseña?</em>.<br/>
            Saludos, Equipo HIT - DGiDD.
          </p>
        </div>
        """

        message = MessageSchema(
            subject="Bienvenido/a a HIT - DGiDD — Acceso Habilitado",
            recipients=[NameEmail(name="", email=user.email)],
            body=html_body,
            subtype=MessageType.html,
        )

        conf = get_mail_config(db)
        fm = FastMail(conf)
        await fm.send_message(message)
        logger.info(f"[MAIL BIENVENIDA] Correo de bienvenida enviado correctamente a {user.email}")
        return True
    except Exception as ex:
        logger.error(f"[MAIL BIENVENIDA ERROR] No se pudo enviar el correo a {user.email}: {ex}")
        return False


async def enviar_correo_bienvenida_usuario_bg(
    user_id: int,
    request_origin: Optional[str] = None,
) -> None:
    from db.session import SessionLocal
    db = SessionLocal()
    try:
        await enviar_correo_bienvenida_usuario(db, user_id, request_origin=request_origin)
    finally:
        db.close()


# ============================================================
# Cambio de contraseña autenticado (desde perfil de usuario)
# ============================================================
def cambiar_password_autenticado(
    db: Session,
    user: Usuario,
    current_password: str,
    new_password: str,
    ip: Optional[str] = None,
    user_agent: Optional[str] = None,
):
    if not verify_password(current_password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="La contraseña actual es incorrecta.",
        )

    min_len_str = _get_param_val(db, "PASSWORD_MIN_LENGTH", "8")
    min_len = int(min_len_str) if min_len_str.isdigit() and int(min_len_str) >= 4 else 8

    if len(new_password) < min_len:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"La nueva contraseña debe tener al menos {min_len} caracteres.",
        )

    if current_password == new_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="La nueva contraseña debe ser diferente a la contraseña actual.",
        )

    db_user = db.query(Usuario).filter(Usuario.id == user.id).first()
    if not db_user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Usuario no encontrado.")

    db_user.password_hash = hash_password(new_password)
    db.commit()
    db.refresh(db_user)

    registrar_evento(
        db,
        AuditoriaCreate(
            usuario_id=db_user.id,
            accion="password_changed",
            entidad_tipo="USUARIO",
            entidad_id=db_user.id,
            detalles={"origen": "perfil_usuario"},
            ip=ip,
            user_agent=user_agent,
        ),
    )

    return {"msg": "Contraseña actualizada correctamente."}

# ============================================================
# Procesar restablecimiento de contraseña
# ============================================================
def procesar_restablecimiento(
    db: Session,
    token: str,
    nueva_password: str,
    ip: Optional[str] = None,
    user_agent: Optional[str] = None,
):
    db_token = (
        db.query(PasswordResetToken)
        .filter(
            PasswordResetToken.token == token,
            PasswordResetToken.utilizado == False,
        )
        .first()
    )

    if not db_token or db_token.is_expired():
        registrar_evento(
            db,
            AuditoriaCreate(
                usuario_id=None,
                accion="password_reset_failed",
                entidad_tipo="PASSWORD_RESET_TOKEN",
                entidad_id=None,
                detalles={"razon": "Token inválido o expirado"},
                ip=ip,
                user_agent=user_agent,
            ),
        )
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Token inválido o expirado",
        )

    user = db.query(Usuario).filter(Usuario.id == db_token.user_id).first()
    if not user:
        registrar_evento(
            db,
            AuditoriaCreate(
                usuario_id=None,
                accion="password_reset_failed",
                entidad_tipo="USUARIO",
                entidad_id=db_token.user_id,
                detalles={"razon": "Usuario no encontrado"},
                ip=ip,
                user_agent=user_agent,
            ),
        )
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Usuario no encontrado",
        )

    min_len_str = _get_param_val(db, "PASSWORD_MIN_LENGTH", "8")
    min_len = int(min_len_str) if min_len_str.isdigit() and int(min_len_str) >= 4 else 8

    if len(nueva_password) < min_len:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"La contraseña debe tener al menos {min_len} caracteres",
        )

    user.password_hash = hash_password(nueva_password)
    user.ultimo_login = datetime.utcnow()
    db_token.utilizado = True

    db.commit()
    db.refresh(user)
    db.refresh(db_token)

    registrar_evento(
        db,
        AuditoriaCreate(
            usuario_id=user.id,
            accion="password_reset_completed",
            entidad_tipo="USUARIO",
            entidad_id=user.id,
            detalles={"token_id": db_token.id},
            ip=ip,
            user_agent=user_agent,
        ),
    )

    return {"msg": "Contraseña actualizada correctamente"}
