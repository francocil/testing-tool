from fastapi import APIRouter, Depends, Response
from sqlalchemy.orm import Session
from db.session import get_db
from core.permissions import require_permission, require_any_permission
from services.usuario_caso import (
    get_usuario_casos_por_caso,
    create_usuario_caso,
    delete_usuario_caso,
)
from schemas.usuario_caso import (
    UsuarioCasoCreate,
    UsuarioCasoResponse,
)

router = APIRouter(
    prefix="/usuarios-casos",
    tags=["Usuarios-Casos"],
)

@router.get(
    "/caso/{caso_id}",
    response_model=list[UsuarioCasoResponse],
    response_model_exclude_none=True,
    dependencies=[Depends(require_any_permission("seguridad_usuario_rol_asignar", "caso_ver_modulo", "proyecto_ver_todos"))],
)
def listar_asignaciones_por_caso(
    caso_id: int,
    db: Session = Depends(get_db),
):
    return get_usuario_casos_por_caso(db, caso_id)

@router.post(
    "/",
    response_model=UsuarioCasoResponse,
    status_code=201,
    response_model_exclude_none=True,
    dependencies=[Depends(require_any_permission("seguridad_usuario_rol_asignar", "caso_editar"))],
)
def crear_asignacion(
    data: UsuarioCasoCreate,
    db: Session = Depends(get_db),
):
    return create_usuario_caso(db, data)

@router.delete(
    "/{asignacion_id}",
    status_code=204,
    dependencies=[Depends(require_any_permission("seguridad_usuario_rol_asignar", "caso_editar"))],
)
def eliminar_asignacion(
    asignacion_id: int,
    db: Session = Depends(get_db),
):
    delete_usuario_caso(db, asignacion_id)
    return Response(status_code=204)

