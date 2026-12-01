from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from db.session import get_db

from schemas.scheduler import ScheduledJobCreate, ScheduledJobResponse
from services.scheduler_service import (
    JOBS_STORE,
    get_job_by_caso,
    create_or_update_job,
    delete_job,
    ejecutar_trabajo_programado
)

router = APIRouter(prefix="/scheduler", tags=["Scheduler"])

@router.get("/jobs", response_model=List[ScheduledJobResponse])
def listar_trabajos():
    return list(JOBS_STORE.values())

@router.get("/by-caso/{caso_id}", response_model=Optional[ScheduledJobResponse])
@router.get("/caso/{caso_id}", response_model=Optional[ScheduledJobResponse])
def obtener_trabajo(caso_id: int):
    return get_job_by_caso(caso_id)

@router.post("/jobs", response_model=ScheduledJobResponse)
@router.post("/programar", response_model=ScheduledJobResponse)
def guardar_trabajo(data: ScheduledJobCreate):
    return create_or_update_job(
        caso_id=data.caso_id,
        intervalo_valor=data.intervalo_valor,
        intervalo_unidad=data.intervalo_unidad,
        activo=data.activo,
        entorno_id=data.entorno_id,
    )

@router.delete("/jobs/{caso_id}")
@router.delete("/caso/{caso_id}")
def eliminar_trabajo(caso_id: int):
    delete_job(caso_id)
    return {"detail": "Trabajo programado eliminado"}

@router.post("/jobs/ejecutar/{caso_id}")
def ejecutar_trabajo(caso_id: int, db: Session = Depends(get_db)):
    return ejecutar_trabajo_programado(db, caso_id)
