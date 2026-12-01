# ============================================================
#  SERVICES: ROL_PERMISO - LÓGICA INSTITUCIONAL
# ============================================================

from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from models.rol_permiso import RolPermiso
from models.rol import Rol
from models.permiso import Permiso
from schemas.rol_permiso import RolPermisoCreate, RolPermisoUpdate

def get_roles_permisos(db: Session) -> list[RolPermiso]:
    return db.query(RolPermiso).all()

# 🔥 NUEVA FUNCIÓN Task 47
def get_permisos_por_rol(db: Session, rol_id: int) -> list[RolPermiso]:
    """Retorna la lista de permisos asignados a un rol específico."""
    return db.query(RolPermiso).filter(RolPermiso.rol_id == rol_id).all()

def get_rol_permiso(db: Session, rp_id: int) -> RolPermiso:
    rp = db.query(RolPermiso).filter(RolPermiso.id == rp_id).first()
    if not rp:
        raise HTTPException(status_code=404, detail="Asignación no encontrada")
    return rp

def create_rol_permiso(db: Session, data: RolPermisoCreate) -> RolPermiso:
    # Validar duplicado
    existente = db.query(RolPermiso).filter(
        RolPermiso.rol_id == data.rol_id,
        RolPermiso.permiso_id == data.permiso_id
    ).first()
    if existente:
        raise HTTPException(status_code=400, detail="El rol ya tiene este permiso")
    
    nuevo = RolPermiso(rol_id=data.rol_id, permiso_id=data.permiso_id)
    db.add(nuevo)
    db.commit()
    db.refresh(nuevo)
    return nuevo

def update_rol_permiso(db: Session, rp_id: int, data: RolPermisoUpdate) -> RolPermiso:
    rp = get_rol_permiso(db, rp_id)
    for field, value in data.dict(exclude_unset=True).items():
        setattr(rp, field, value)
    db.commit()
    db.refresh(rp)
    return rp

def delete_rol_permiso(db: Session, rp_id: int) -> None:
    rp = get_rol_permiso(db, rp_id)
    db.delete(rp)
    db.commit()