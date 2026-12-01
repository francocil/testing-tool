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
from core.security import hash_password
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
    server = _get_param_val(db, "MAIL_SERVER", "smtp.gmail.com")
    port_str = _get_param_val(db, "MAIL_PORT", "465")
    port = int(port_str) if port_str.isdigit() else 465
    from_email = _get_param_val(db, "MAIL_FROM", "no-reply@institucion.gob.ar")
    username = _get_param_val(db, "MAIL_USERNAME", os.getenv("MAIL_USERNAME", ""))
    password = _get_param_val(db, "MAIL_PASSWORD", os.getenv("MAIL_PASSWORD", ""))
    tls_str = _get_param_val(db, "MAIL_TLS", os.getenv("MAIL_TLS", "False"))
    ssl_str = _get_param_val(db, "MAIL_SSL", os.getenv("MAIL_SSL", "True"))

    return ConnectionConfig(
        MAIL_USERNAME=str(username),
        MAIL_PASSWORD=SecretStr(str(password)),
        MAIL_FROM=str(from_email),
        MAIL_PORT=port,
        MAIL_SERVER=str(server),
        MAIL_STARTTLS=str(tls_str).lower() == "true",
        MAIL_SSL_TLS=str(ssl_str).lower() == "true",
        USE_CREDENTIALS=True,
        VALIDATE_CERTS=True,
    )

# ============================================================
# Solicitar recuperación de contraseña
# ============================================================
async def solicitar_recuperacion(
    db: Session,
    email: EmailStr,
    ip: Optional[str] = None,
    user_agent: Optional[str] = None,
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

        token = secrets.token_urlsafe(32)
        expiracion = datetime.utcnow() + timedelta(minutes=60)

        db_token = PasswordResetToken(
            user_id=user.id,
            token=token,
            fecha_expiracion=expiracion,
        )
        db.add(db_token)
        db.commit()
        db.refresh(db_token)

        frontend_url = _get_param_val(db, "FRONTEND_URL", "http://localhost:5173")
        reset_link = f"{frontend_url.rstrip('/')}/reset-password?token={token}"

        message = MessageSchema(
            subject="Recuperación de Contraseña - Testing Tool",
            recipients=[NameEmail(name=user.nombre, email=email)],
            body=(
                f"Hola {user.nombre},\n\n"
                f"Has solicitado restablecer tu contraseña.\n"
                f"Usá el siguiente enlace (válido por 60 minutos):\n\n"
                f"{reset_link}\n\n"
                f"Si no solicitaste este cambio, ignorá este mensaje."
            ),
            subtype=MessageType.plain,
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

    if len(nueva_password) < 8:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="La contraseña debe tener al menos 8 caracteres",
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
