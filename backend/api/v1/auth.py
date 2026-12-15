from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session, joinedload

from db.session import get_db
from core.security import (
    verify_password,
    create_access_token,
    create_refresh_token,
    decode_refresh_token,
)
from core.auth import get_current_user
from schemas.auth import LoginRequest, LoginResponse, AuthUser
from models.usuario import Usuario
from models.usuario_rol import UsuarioRol
from models.rol import Rol
from services.auditoria import registrar_evento
from schemas.auditoria import AuditoriaCreate
from services.auth_service import (
    solicitar_recuperacion,
    procesar_restablecimiento,
    cambiar_password_autenticado,
)

router = APIRouter(prefix="/auth", tags=["Auth"])

def get_client_info(request: Request):
    ip = request.client.host if request.client else None
    user_agent = request.headers.get("User-Agent")
    return ip, user_agent

# ============================================================
# LOGIN
# ============================================================
@router.post("/login", response_model=LoginResponse)
def login(request: Request, payload: LoginRequest, db: Session = Depends(get_db)):
    ip, user_agent = get_client_info(request)

    user = (
        db.query(Usuario)
        .options(
            joinedload(Usuario.roles_relacion)
            .joinedload(UsuarioRol.rol)
            .joinedload(Rol.permisos_relacion)
        )
        .filter(Usuario.email == payload.email, Usuario.activo == True)
        .first()
    )

    if not user or not verify_password(payload.password, user.password_hash):
        registrar_evento(
            db,
            AuditoriaCreate(
                usuario_id=None,
                accion="login_failed",
                entidad_tipo="USUARIO",
                entidad_id=None,
                detalles={
                    "email_intentado": payload.email,
                    "error": "Credenciales inválidas"
                },
                ip=ip,
                user_agent=user_agent,
            ),
        )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email o contraseña incorrectos",
        )

    # Actualizar último login
    user.ultimo_login = datetime.utcnow()
    db.commit()
    db.refresh(user)

    permisos = {
        rp.permiso.nombre
        for ur in user.roles_relacion
        for rp in ur.rol.permisos_relacion
    }

    access_token = create_access_token({"sub": str(user.id)}, db=db)
    refresh_token = create_refresh_token({"sub": str(user.id)})

    registrar_evento(
        db,
        AuditoriaCreate(
            usuario_id=user.id,
            accion="login",
            entidad_tipo="USUARIO",
            entidad_id=user.id,
            detalles={
                "metodo": "JWT_AUTH",
                "status": "success"
            },
            ip=ip,
            user_agent=user_agent,
        ),
    )

    usuario_data = AuthUser.model_validate(user)
    usuario_data.permisos = list(permisos)

    return LoginResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        usuario=usuario_data,
    )

# ============================================================
# REFRESH TOKEN
# ============================================================
@router.post("/refresh")
def refresh_token(refresh_token: str, request: Request, db: Session = Depends(get_db)):
    ip, user_agent = get_client_info(request)
    payload = decode_refresh_token(refresh_token)

    if not payload:
        registrar_evento(
            db,
            AuditoriaCreate(
                usuario_id=None,
                accion="refresh_failed",
                entidad_tipo="USUARIO",
                entidad_id=None,
                ip=ip,
                user_agent=user_agent,
            ),
        )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh token inválido o expirado",
        )

    user_id = payload.get("sub")
    if not user_id:
        registrar_evento(
            db,
            AuditoriaCreate(
                usuario_id=None,
                accion="refresh_failed",
                entidad_tipo="USUARIO",
                entidad_id=None,
                ip=ip,
                user_agent=user_agent,
            ),
        )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh token inválido",
        )

    user = db.query(Usuario).filter(Usuario.id == int(user_id), Usuario.activo == True).first()
    if not user:
        registrar_evento(
            db,
            AuditoriaCreate(
                usuario_id=None,
                accion="refresh_failed",
                entidad_tipo="USUARIO",
                entidad_id=None,
                ip=ip,
                user_agent=user_agent,
            ),
        )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Usuario no encontrado",
        )

    new_access_token = create_access_token({"sub": str(user.id)}, db=db)

    registrar_evento(
        db,
        AuditoriaCreate(
            usuario_id=user.id,
            accion="refresh",
            entidad_tipo="USUARIO",
            entidad_id=user.id,
            ip=ip,
            user_agent=user_agent,
        ),
    )

    return {
        "access_token": new_access_token,
        "token_type": "bearer",
    }

# ============================================================
# CONFIGURACIÓN PÚBLICA DE SESIÓN (TIME_SESSION)
# ============================================================
@router.get("/session-config")
def obtener_config_sesion(db: Session = Depends(get_db)):
    from core.security import _get_expire_minutes
    return {
        "time_session_minutes": _get_expire_minutes(db),
        "variable": "TIME_SESSION"
    }

# ============================================================
# OBTENER USUARIO ACTUAL
# ============================================================
@router.get("/me", response_model=AuthUser)
def obtener_usuario_actual(current_user = Depends(get_current_user)):
    return AuthUser.model_validate(current_user)

# ============================================================
# RECUPERACIÓN DE CONTRASEÑA
# ============================================================
@router.post("/forgot-password")
async def forgot_password(request: Request, data: dict, db: Session = Depends(get_db)):
    ip, user_agent = get_client_info(request)
    email = data.get("email")

    if not email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="El campo 'email' es obligatorio",
        )

    request_origin = request.headers.get("origin") or request.headers.get("referer")
    await solicitar_recuperacion(
        db=db,
        email=email,
        ip=ip,
        user_agent=user_agent,
        request_origin=request_origin,
    )

    return {"msg": "Si el email existe, se envió un enlace de recuperación"}


@router.post("/change-password")
def change_password(
    request: Request,
    data: dict,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    ip, user_agent = get_client_info(request)
    current_password = data.get("current_password") or ""
    new_password = data.get("new_password") or ""

    if not current_password or not new_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Debés ingresar la contraseña actual y la nueva contraseña.",
        )

    return cambiar_password_autenticado(
        db=db,
        user=current_user,
        current_password=current_password,
        new_password=new_password,
        ip=ip,
        user_agent=user_agent,
    )

@router.post("/reset-password")
def reset_password(request: Request, data: dict, db: Session = Depends(get_db)):
    ip, user_agent = get_client_info(request)
    token = data.get("token")
    password = data.get("password")

    if not token or not password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Los campos 'token' y 'password' son obligatorios",
        )

    return procesar_restablecimiento(
        db=db,
        token=token,
        nueva_password=password,
        ip=ip,
        user_agent=user_agent,
    )
