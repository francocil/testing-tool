# ============================================================
#  SERVICES: USUARIO_ROL - LÓGICA INSTITUCIONAL
# ============================================================

from sqlalchemy.orm import Session
from fastapi import HTTPException
from models.usuario_rol import UsuarioRol
from schemas.usuario_rol import UsuarioRolCreate, UsuarioRolUpdate

def get_usuarios_roles(db: Session) -> list[UsuarioRol]:
    return db.query(UsuarioRol).all()

# 🔥 NUEVA FUNCIÓN Task 48
def get_roles_por_usuario(db: Session, usuario_id: int) -> list[UsuarioRol]:
    """Retorna la lista de roles asignados a un usuario específico."""
    return db.query(UsuarioRol).filter(UsuarioRol.usuario_id == usuario_id).all()

def get_usuario_rol(db: Session, ur_id: int) -> UsuarioRol:
    ur = db.query(UsuarioRol).filter(UsuarioRol.id == ur_id).first()
    if not ur:
        raise HTTPException(status_code=404, detail="Asignación no encontrada")
    return ur

def create_usuario_rol(db: Session, data: UsuarioRolCreate) -> UsuarioRol:
    # Validar duplicado
    existente = db.query(UsuarioRol).filter(
        UsuarioRol.usuario_id == data.usuario_id,
        UsuarioRol.rol_id == data.rol_id
    ).first()
    if existente:
        raise HTTPException(status_code=400, detail="El usuario ya tiene este rol")
    
    nuevo = UsuarioRol(usuario_id=data.usuario_id, rol_id=data.rol_id)
    db.add(nuevo)
    db.commit()
    db.refresh(nuevo)
    return nuevo

def update_usuario_rol(db: Session, ur_id: int, data: UsuarioRolUpdate) -> UsuarioRol:
    ur = get_usuario_rol(db, ur_id)
    for field, value in data.dict(exclude_unset=True).items():
        setattr(ur, field, value)
    db.commit()
    db.refresh(ur)
    return ur

def delete_usuario_rol(db: Session, ur_id: int) -> None:
    ur = get_usuario_rol(db, ur_id)
    db.delete(ur)
    db.commit()