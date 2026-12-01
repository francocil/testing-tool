#cod: backend\routes\auditoria.py
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session, joinedload
from datetime import datetime, time
from typing import List, Optional
import logging
from db.session import get_db
from models.auditoria import Auditoria
from schemas.auditoria import AuditoriaOut
from core.permissions import require_permission

logger = logging.getLogger("fastapi")
router = APIRouter(prefix="/auditoria", tags=["Auditoría"])

@router.get("/", response_model=List[AuditoriaOut], dependencies=[Depends(require_permission("auditoria_ver"))])
def obtener_auditoria(
    usuario_id: Optional[int] = Query(None),
    accion: Optional[str] = Query(None),
    entidad_tipo: Optional[str] = Query(None),
    entidad_id: Optional[int] = Query(None),
    fecha_desde: Optional[str] = Query(None),  # 🌟 Recibido como str para parsear de forma segura en Python
    fecha_hasta: Optional[str] = Query(None),  # 🌟 Recibido como str para parsear de forma segura en Python
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db)
):
    # Optimización con joinedload para evitar el problema de consultas N+1
    query = db.query(Auditoria).options(joinedload(Auditoria.usuario))
    
    if usuario_id is not None:
        query = query.filter(Auditoria.usuario_id == usuario_id)
    if accion:
        query = query.filter(Auditoria.accion.ilike(f"%{accion}%"))
    if entidad_tipo:
        query = query.filter(Auditoria.entidad_tipo == entidad_tipo)
    if entidad_id is not None:
        query = query.filter(Auditoria.entidad_id == entidad_id)
        
    # Ajuste inclusivo de rangos de fecha para trazabilidad forense
    if fecha_desde:
        try:
            # Parsear fecha en formato ISO o YYYY-MM-DD
            dt_desde = datetime.fromisoformat(fecha_desde.replace("Z", "+00:00"))
            inicio_dia = datetime.combine(dt_desde.date(), time.min)
            query = query.filter(Auditoria.fecha >= inicio_dia)
        except Exception:
            try:
                dt_desde = datetime.strptime(fecha_desde, "%Y-%m-%d")
                inicio_dia = datetime.combine(dt_desde.date(), time.min)
                query = query.filter(Auditoria.fecha >= inicio_dia)
            except Exception as e:
                logger.error(f"[AUDIT] Error parsing fecha_desde {fecha_desde}: {e}")
                
    if fecha_hasta:
        try:
            dt_hasta = datetime.fromisoformat(fecha_hasta.replace("Z", "+00:00"))
            fin_dia = datetime.combine(dt_hasta.date(), time.max)
            query = query.filter(Auditoria.fecha <= fin_dia)
        except Exception:
            try:
                dt_hasta = datetime.strptime(fecha_hasta, "%Y-%m-%d")
                fin_dia = datetime.combine(dt_hasta.date(), time.max)
                query = query.filter(Auditoria.fecha <= fin_dia)
            except Exception as e:
                logger.error(f"[AUDIT] Error parsing fecha_hasta {fecha_hasta}: {e}")
                
    query = query.order_by(Auditoria.fecha.desc())
    return query.offset(skip).limit(limit).all()
