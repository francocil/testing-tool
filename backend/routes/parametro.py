from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from db.session import get_db
from schemas.parametro import ParametroCreate, ParametroUpdate, ParametroResponse
from services import parametro as service
from core.permissions import require_permission

router = APIRouter(prefix="/parametros", tags=["Parámetros Sistema"])

@router.get("/", response_model=list[ParametroResponse])
def listar(db: Session = Depends(get_db), current_user=Depends(require_permission("parametro_ver"))):
    return service.get_parametros(db)

@router.post("/", response_model=ParametroResponse, status_code=201)
def crear(data: ParametroCreate, db: Session = Depends(get_db), current_user=Depends(require_permission("parametro_crear"))):
    return service.create_parametro(db, data)

@router.put("/{param_id}", response_model=ParametroResponse)
def actualizar(param_id: int, data: ParametroUpdate, db: Session = Depends(get_db), current_user=Depends(require_permission("parametro_editar"))):
    return service.update_parametro(db, param_id, data)

@router.delete("/{param_id}", status_code=204)
def eliminar(param_id: int, db: Session = Depends(get_db), current_user=Depends(require_permission("parametro_eliminar"))):
    service.delete_parametro(db, param_id)
