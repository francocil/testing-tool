# ============================================================
#  ROUTES: USUARIO_ROL - ENDPOINTS DE SEGURIDAD
# ============================================================

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from db.session import get_db
from services.usuario_rol import (
    get_usuarios_roles,
    get_usuario_rol,
    get_roles_por_usuario, # 🔥 Importado Task 48
    create_usuario_rol,
    update_usuario_rol,
    delete_usuario_rol,
)
from schemas.usuario_rol import UsuarioRolCreate, UsuarioRolUpdate, UsuarioRolResponse
from core.permissions import require_permission

router = APIRouter(prefix="/usuarios-roles", tags=["Usuarios - Roles"])

@router.get("/", response_model=list[UsuarioRolResponse])
def listar_usuarios_roles(db: Session = Depends(get_db)):
    return get_usuarios_roles(db)

# 🔥 NUEVO ENDPOINT Task 48
@router.get("/usuario/{usuario_id}", response_model=list[UsuarioRolResponse])
def obtener_roles_de_un_usuario(usuario_id: int, db: Session = Depends(get_db)):
    """Endpoint para que el frontend recupere los roles de un usuario."""
    return get_roles_por_usuario(db, usuario_id)

@router.get("/{ur_id}", response_model=UsuarioRolResponse)
def obtener_usuario_rol(ur_id: int, db: Session = Depends(get_db)):
    return get_usuario_rol(db, ur_id)

@router.post("/", response_model=UsuarioRolResponse)
def crear_usuario_rol(data: UsuarioRolCreate, db: Session = Depends(get_db)):
    return create_usuario_rol(db, data)

@router.delete("/{ur_id}")
def eliminar_usuario_rol(ur_id: int, db: Session = Depends(get_db)):
    delete_usuario_rol(db, ur_id)
    return {"detail": "Rol quitado al usuario"}