from fastapi import APIRouter, Depends, Response
from sqlalchemy.orm import Session
from db.session import get_db
from services.entorno import get_entornos, get_entorno, create_entorno, update_entorno, delete_entorno
from schemas.entorno import EntornoCreate, EntornoUpdate, EntornoResponse
from core.permissions import require_permission, require_any_permission

router = APIRouter(prefix="/entornos", tags=["Perfiles de Entorno"])

@router.get("/", response_model=list[EntornoResponse], response_model_exclude_none=True)
def listar_entornos(proyecto_id: int | None = None, db: Session = Depends(get_db)):
    return get_entornos(db, proyecto_id=proyecto_id)

@router.get("/{entorno_id}", response_model=EntornoResponse, response_model_exclude_none=True)
def obtener_entorno(entorno_id: int, db: Session = Depends(get_db)):
    return get_entorno(db, entorno_id)

@router.post("/", response_model=EntornoResponse, status_code=201, dependencies=[Depends(require_permission("parametro_crear"))])
def crear_entorno_endpoint(data: EntornoCreate, db: Session = Depends(get_db)):
    return create_entorno(db, data)

@router.put("/{entorno_id}", response_model=EntornoResponse, dependencies=[Depends(require_permission("parametro_editar"))])
def actualizar_entorno_endpoint(entorno_id: int, data: EntornoUpdate, db: Session = Depends(get_db)):
    return update_entorno(db, entorno_id, data)

@router.delete("/{entorno_id}", status_code=204, dependencies=[Depends(require_permission("parametro_eliminar"))])
def eliminar_entorno_endpoint(entorno_id: int, db: Session = Depends(get_db)):
    delete_entorno(db, entorno_id)
    return Response(status_code=204)
