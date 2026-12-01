from fastapi import APIRouter, Depends, Response
from sqlalchemy.orm import Session

from db.session import get_db
from core.permissions import require_permission, require_any_permission

from services.usuario_proyecto import (
    get_usuario_proyectos,
    get_usuario_proyectos_por_proyecto,
    get_usuario_proyecto,
    create_usuario_proyecto,
    update_usuario_proyecto,
    delete_usuario_proyecto,
)

from schemas.usuario_proyecto import (
    UsuarioProyectoCreate,
    UsuarioProyectoUpdate,
    UsuarioProyectoResponse,
)

router = APIRouter(
    prefix="/usuarios-proyectos",
    tags=["Usuarios-Proyectos"],
)


# ==========================
#  LISTAR TODAS LAS ASIGNACIONES
# ==========================
@router.get(
    "/",
    response_model=list[UsuarioProyectoResponse],
    response_model_exclude_none=True,
    dependencies=[Depends(require_permission("seguridad_usuario_rol_asignar"))],
)
def listar_asignaciones(db: Session = Depends(get_db)):
    return get_usuario_proyectos(db)


# ==========================
#  LISTAR ASIGNACIONES POR PROYECTO
# ==========================
@router.get(
    "/proyecto/{proyecto_id}",
    response_model=list[UsuarioProyectoResponse],
    response_model_exclude_none=True,
    dependencies=[Depends(require_any_permission("seguridad_usuario_rol_asignar", "proyecto_ver_todos"))],
)
def listar_asignaciones_por_proyecto(
    proyecto_id: int,
    db: Session = Depends(get_db),
):
    return get_usuario_proyectos_por_proyecto(db, proyecto_id)


# ==========================
#  OBTENER ASIGNACIÓN POR ID
# ==========================
@router.get(
    "/{asignacion_id}",
    response_model=UsuarioProyectoResponse,
    response_model_exclude_none=True,
    dependencies=[Depends(require_permission("seguridad_usuario_rol_asignar"))],
)
def obtener_asignacion(
    asignacion_id: int,
    db: Session = Depends(get_db),
):
    return get_usuario_proyecto(db, asignacion_id)


# ==========================
#  CREAR ASIGNACIÓN USUARIO-PROYECTO
# ==========================
@router.post(
    "/",
    response_model=UsuarioProyectoResponse,
    status_code=201,
    response_model_exclude_none=True,
    dependencies=[Depends(require_permission("seguridad_usuario_rol_asignar"))],
)
def crear_asignacion(
    data: UsuarioProyectoCreate,
    db: Session = Depends(get_db),
):
    return create_usuario_proyecto(db, data)


# ==========================
#  ACTUALIZAR ASIGNACIÓN USUARIO-PROYECTO
# ==========================
@router.put(
    "/{asignacion_id}",
    response_model=UsuarioProyectoResponse,
    response_model_exclude_none=True,
    dependencies=[Depends(require_permission("seguridad_usuario_rol_asignar"))],
)
def actualizar_asignacion(
    asignacion_id: int,
    data: UsuarioProyectoUpdate,
    db: Session = Depends(get_db),
):
    return update_usuario_proyecto(db, asignacion_id, data)


# ==========================
#  ELIMINAR ASIGNACIÓN USUARIO-PROYECTO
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
    delete_usuario_proyecto(db, asignacion_id)
    return Response(status_code=204)
