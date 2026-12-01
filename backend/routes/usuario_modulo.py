from fastapi import APIRouter, Depends, Response
from sqlalchemy.orm import Session
from db.session import get_db
from core.permissions import require_permission, require_any_permission
from services.usuario_modulo import (
    get_usuario_modulos_por_modulo,
    create_usuario_modulo,
    delete_usuario_modulo,
)
from schemas.usuario_modulo import (
    UsuarioModuloCreate,
    UsuarioModuloResponse,
)

router = APIRouter(
    prefix="/usuarios-modulos",
    tags=["Usuarios-Módulos"],
)

# ==========================
#  LISTAR ASIGNACIONES POR MÓDULO
# ==========================
@router.get(
    "/modulo/{modulo_id}",
    response_model=list[UsuarioModuloResponse],
    response_model_exclude_none=True,
    dependencies=[Depends(require_any_permission("seguridad_usuario_rol_asignar", "modulo_ver", "proyecto_ver_todos"))],
)
def listar_asignaciones_por_modulo(
    modulo_id: int,
    db: Session = Depends(get_db),
):
    return get_usuario_modulos_por_modulo(db, modulo_id)

# ==========================
#  CREAR ASIGNACIÓN USUARIO-MÓDULO
# ==========================
@router.post(
    "/",
    response_model=UsuarioModuloResponse,
    status_code=201,
    response_model_exclude_none=True,
    dependencies=[Depends(require_permission("seguridad_usuario_rol_asignar"))],
)
def crear_asignacion(
    data: UsuarioModuloCreate,
    db: Session = Depends(get_db),
):
    return create_usuario_modulo(db, data)

# ==========================
#  ELIMINAR ASIGNACIÓN USUARIO-MÓDULO
# ==========================
@router.delete(
    "/{asignacion_id}",
    status_code=204,
    dependencies=[Depends(require_permission("seguridad_usuario_rol_asignar"))],
)
def eliminar_asignacion(
    asignacion_id: int,
    db: Session = Depends(get_db),
):
    delete_usuario_modulo(db, asignacion_id)
    return Response(status_code=204)
