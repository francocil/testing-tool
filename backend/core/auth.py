from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session, joinedload

from db.session import get_db
from core.security import decode_access_token
from models.usuario import Usuario
from models.usuario_rol import UsuarioRol
from models.rol import Rol


oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")


# ============================================================
# OBTENER USUARIO DESDE TOKEN
# ============================================================

def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db)
):
    payload = decode_access_token(token)
    if not payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token inválido o expirado",
            headers={"WWW-Authenticate": "Bearer"},
        )

    user_id = payload.get("sub")
    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token inválido",
            headers={"WWW-Authenticate": "Bearer"},
        )

    user = (
        db.query(Usuario)
        .options(
            joinedload(Usuario.roles_relacion)
            .joinedload(UsuarioRol.rol)
            .joinedload(Rol.permisos_relacion)
        )
        .filter(Usuario.id == int(user_id), Usuario.activo == True)
        .first()
    )

    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Usuario no encontrado o inactivo",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Permisos efectivos (NO se asignan al modelo)
    permisos = {
        rp.permiso.nombre
        for ur in user.roles_relacion
        for rp in ur.rol.permisos_relacion
    }

    # Se guardan en un atributo temporal permitido por Pydantic v2
    setattr(user, "_permisos_temp", permisos)

    return user


# ============================================================
# VALIDACIÓN DE PERMISOS
# ============================================================

def require_permission(permiso: str):
    def dependency(current_user: Usuario = Depends(get_current_user)):
        permisos = getattr(current_user, "_permisos_temp", set())
        if permiso not in permisos:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"No tenés permiso para realizar esta acción: {permiso}",
            )
        return current_user

    return dependency


# ============================================================
# VALIDACIÓN DE ROLES
# ============================================================

def require_role(*roles_permitidos):
    def dependency(current_user: Usuario = Depends(get_current_user)):
        roles_usuario = {ur.rol.nombre for ur in current_user.roles_relacion}

        if not roles_usuario.intersection(roles_permitidos):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Acceso denegado. Se requiere uno de los roles: {roles_permitidos}",
            )

        return current_user

    return dependency
