# ============================================================
#  ROUTES: ROL_PERMISO - ENDPOINTS DE SEGURIDAD
# ============================================================

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from db.session import get_db
from services.rol_permiso import (
    get_roles_permisos,
    get_rol_permiso,
    get_permisos_por_rol, # 🔥 Importado Task 47
    create_rol_permiso,
    update_rol_permiso,
    delete_rol_permiso,
)
from schemas.rol_permiso import RolPermisoCreate, RolPermisoUpdate, RolPermisoResponse
from core.permissions import require_permission

router = APIRouter(prefix="/roles-permisos", tags=["Roles - Permisos"])

@router.get("/", response_model=list[RolPermisoResponse])
def listar_roles_permisos(db: Session = Depends(get_db)):
    return get_roles_permisos(db)

# 🔥 NUEVO ENDPOINT Task 47
@router.get("/rol/{rol_id}", response_model=list[RolPermisoResponse])
def obtener_permisos_de_un_rol(rol_id: int, db: Session = Depends(get_db)):
    """Endpoint para que el frontend recupere la matriz de un rol."""
    return get_permisos_por_rol(db, rol_id)

@router.get("/{rp_id}", response_model=RolPermisoResponse)
def obtener_rol_permiso(rp_id: int, db: Session = Depends(get_db)):
    return get_rol_permiso(db, rp_id)

@router.post("/", response_model=RolPermisoResponse)
def crear_rol_permiso(data: RolPermisoCreate, db: Session = Depends(get_db)):
    return create_rol_permiso(db, data)

@router.delete("/{rp_id}")
def eliminar_rol_permiso(rp_id: int, db: Session = Depends(get_db)):
    delete_rol_permiso(db, rp_id)
    return {"detail": "Permiso quitado del rol"}