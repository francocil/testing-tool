#cod: backend\routes\caso_prueba_version.py

from fastapi import APIRouter, Depends, Response, Query
from sqlalchemy.orm import Session
from db.session import get_db
from services.caso_prueba_version import (
    get_caso_prueba_versiones,
    get_caso_prueba_version,
    create_caso_prueba_version,
    update_caso_prueba_version,
    delete_caso_prueba_version,
    rollback_caso_prueba
)
from schemas.caso_prueba_version import (
    CasoPruebaVersionCreate,
    CasoPruebaVersionUpdate,
    CasoPruebaVersionResponse,
)
from core.permissions import require_permission

router = APIRouter(prefix="/casos-prueba-versiones", tags=["CasoPruebaVersiones"])

@router.get(
    "/",
    response_model=list[CasoPruebaVersionResponse],
    response_model_exclude_none=True,
    dependencies=[Depends(require_permission("caso_ver_modulo"))]
)
def listar_versiones(
    caso_id: int | None = Query(None, description="Filtrar historial de un caso específico"),
    db: Session = Depends(get_db)
):
    """Devuelve el listado de versiones, permitiendo filtrar por caso (Task 51)."""
    return get_caso_prueba_versiones(db, caso_id=caso_id)

@router.get("/{version_id}", response_model=CasoPruebaVersionResponse, dependencies=[Depends(require_permission("caso_ver_modulo"))])
def obtener_version(version_id: int, db: Session = Depends(get_db)):
    return get_caso_prueba_version(db, version_id)

@router.post("/rollback/{version_id}", dependencies=[Depends(require_permission("caso_versionar"))])
def rollback_version_endpoint(version_id: int, db: Session = Depends(get_db)):
    """Ejecuta la restauración de estado (Rollback) definida en el SDD-03."""
    return rollback_caso_prueba(db, version_id)

@router.post("/", response_model=CasoPruebaVersionResponse, status_code=201, response_model_exclude_none=True, dependencies=[Depends(require_permission("caso_versionar"))])
def crear_version(data: CasoPruebaVersionCreate, db: Session = Depends(get_db)):
    return create_caso_prueba_version(db, data)

@router.put("/{version_id}", response_model=CasoPruebaVersionResponse, response_model_exclude_none=True, dependencies=[Depends(require_permission("caso_versionar"))])
def actualizar_version(version_id: int, data: CasoPruebaVersionUpdate, db: Session = Depends(get_db)):
    return update_caso_prueba_version(db, version_id, data)

@router.delete("/{version_id}", status_code=204, dependencies=[Depends(require_permission("caso_versionar"))])
def eliminar_version(version_id: int, db: Session = Depends(get_db)):
    delete_caso_prueba_version(db, version_id)
    return Response(status_code=204)
