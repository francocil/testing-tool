#cod: backend\\routes\\paso_assert.py

from fastapi import APIRouter, Depends, Response
from sqlalchemy.orm import Session

from db.session import get_db
from core.permissions import require_permission
from schemas.paso_assert import (
    PasoAssertCreate,
    PasoAssertUpdate,
    PasoAssertResponse
)
from services.paso_assert import (
    list_asserts_by_paso,
    create_assert,
    update_assert,
    delete_assert
)

router = APIRouter(prefix="/paso-assert", tags=["PasoAssert"])

@router.get(
    "/by-paso/{paso_id}",
    response_model=list[PasoAssertResponse],
    response_model_exclude_none=True,
    dependencies=[Depends(require_permission("paso_ver_caso"))]
)
def listar_asserts_por_paso(paso_id: int, db: Session = Depends(get_db)):
    return list_asserts_by_paso(db, paso_id)

@router.post(
    "/",
    response_model=PasoAssertResponse,
    status_code=201,
    response_model_exclude_none=True,
    dependencies=[Depends(require_permission("paso_crear"))]
)
def crear_assert_endpoint(data: PasoAssertCreate, db: Session = Depends(get_db)):
    return create_assert(db, data)

@router.put(
    "/{assert_id}",
    response_model=PasoAssertResponse,
    response_model_exclude_none=True,
    dependencies=[Depends(require_permission("paso_editar"))]
)
def actualizar_assert_endpoint(assert_id: int, data: PasoAssertUpdate, db: Session = Depends(get_db)):
    return update_assert(db, assert_id, data)

@router.delete(
    "/{assert_id}",
    status_code=204,
    dependencies=[Depends(require_permission("paso_eliminar"))]
)
def eliminar_assert_endpoint(assert_id: int, db: Session = Depends(get_db)):
    delete_assert(db, assert_id)
    return Response(status_code=204)