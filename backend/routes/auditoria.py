#cod: backend\routes\auditoria.py
import json
import logging
from datetime import datetime, time
from typing import Dict, List, Optional

from fastapi import APIRouter, Depends, Query, Response
from pydantic import BaseModel
from sqlalchemy.orm import Session, joinedload

from core.audit_events import (
    PARAM_GRABAR_KEY,
    descubrir_entidades_auditables,
    invalidar_cache_auditoria,
    obtener_acciones_a_grabar,
)
from core.permissions import require_permission
from db.session import get_db
from models.auditoria import Auditoria
from models.parametro import Parametro
from schemas.auditoria import AuditoriaOut

logger = logging.getLogger("fastapi")
router = APIRouter(prefix="/auditoria", tags=["Auditoría"])

PARAM_VISIBLES_KEY = "AUDITORIA_ACCIONES_VISIBLES"


class AccionesConfigUpdate(BaseModel):
    acciones_visibles: Optional[List[str]] = None
    acciones_grabar: Optional[List[str]] = None
    acciones_habilitadas: Optional[List[str]] = None  # Compatibilidad


def _construir_catalogo_dinamico(db: Session) -> Dict[str, List[str]]:
    """
    Combina el descubrimiento automático de modelos SQLAlchemy (Base.registry.mappers)
    con cualquier entidad/acción histórica ya registrada en la tabla auditoria.
    """
    base_cat = descubrir_entidades_auditables()
    catalogo: Dict[str, set] = {ent: set(accs) for ent, accs in base_cat.items()}

    rows = db.query(Auditoria.entidad_tipo, Auditoria.accion).distinct().all()
    for entidad, accion in rows:
        if not accion:
            continue
        clave = (entidad or "SISTEMA").upper()
        if clave not in catalogo:
            catalogo[clave] = set()
        catalogo[clave].add(accion)

    return {ent: sorted(list(accs)) for ent, accs in sorted(catalogo.items())}


def _obtener_acciones_visibles(db: Session) -> Optional[List[str]]:
    """Lee las acciones visibles desde Parametro. None = todas visibles."""
    param = db.query(Parametro).filter(Parametro.clave == PARAM_VISIBLES_KEY).first()
    if not param or not param.valor:
        return None
    try:
        parsed = json.loads(param.valor)
        if isinstance(parsed, list):
            return [str(x) for x in parsed]
    except Exception as exc:
        logger.warning(f"[AUDIT] No se pudo parsear {PARAM_VISIBLES_KEY}: {exc}")
    return None


def _upsert_parametro(db: Session, clave: str, valor: str, descripcion: str) -> None:
    param = db.query(Parametro).filter(Parametro.clave == clave).first()
    if not param:
        param = Parametro(
            clave=clave,
            valor=valor,
            categoria="AUDITORIA",
            descripcion=descripcion,
        )
        db.add(param)
    else:
        param.valor = valor


@router.get(
    "/catalogo-acciones",
    dependencies=[Depends(require_permission("auditoria_ver"))],
)
def obtener_catalogo_acciones(db: Session = Depends(get_db)):
    por_pantalla = _construir_catalogo_dinamico(db)
    todas = sorted({acc for accs in por_pantalla.values() for acc in accs})
    visibles_config = _obtener_acciones_visibles(db)
    visibles = visibles_config if visibles_config is not None else todas
    grabar = sorted(list(obtener_acciones_a_grabar(db=db, force_refresh=True)))

    return {
        "por_pantalla": por_pantalla,
        "acciones_visibles": visibles,
        "acciones_grabar": grabar,
        "acciones_habilitadas": visibles,  # Compatibilidad
        "personalizado": visibles_config is not None,
    }


@router.put(
    "/catalogo-acciones",
    dependencies=[Depends(require_permission("parametro_editar"))],
)
def actualizar_catalogo_acciones(
    payload: AccionesConfigUpdate,
    db: Session = Depends(get_db),
):
    lista_visibles = (
        payload.acciones_visibles
        if payload.acciones_visibles is not None
        else payload.acciones_habilitadas
    )

    if lista_visibles is not None:
        visibles_limpias = sorted({a.strip() for a in lista_visibles if a and a.strip()})
        _upsert_parametro(
            db,
            PARAM_VISIBLES_KEY,
            json.dumps(visibles_limpias),
            "Listado dinámico de acciones técnicas visibles en la pantalla de Auditoría.",
        )

    if payload.acciones_grabar is not None:
        grabar_limpias = sorted({a.strip() for a in payload.acciones_grabar if a and a.strip()})
        _upsert_parametro(
            db,
            PARAM_GRABAR_KEY,
            json.dumps(grabar_limpias),
            "Listado dinámico de acciones técnicas que el motor de Auditoría graba en BD.",
        )

    db.commit()
    invalidar_cache_auditoria()

    por_pantalla = _construir_catalogo_dinamico(db)
    todas = sorted({acc for accs in por_pantalla.values() for acc in accs})
    visibles_final = _obtener_acciones_visibles(db)
    visibles_out = visibles_final if visibles_final is not None else todas
    grabar_out = sorted(list(obtener_acciones_a_grabar(db=db, force_refresh=True)))

    return {
        "por_pantalla": por_pantalla,
        "acciones_visibles": visibles_out,
        "acciones_grabar": grabar_out,
        "acciones_habilitadas": visibles_out,
        "personalizado": True,
    }


@router.get(
    "/",
    response_model=List[AuditoriaOut],
    dependencies=[Depends(require_permission("auditoria_ver"))],
)
def obtener_auditoria(
    response: Response,
    usuario_id: Optional[int] = Query(None),
    accion: Optional[str] = Query(None),
    entidad_tipo: Optional[str] = Query(None),
    entidad_id: Optional[int] = Query(None),
    fecha_desde: Optional[str] = Query(None),
    fecha_hasta: Optional[str] = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=5000),
    db: Session = Depends(get_db),
):
    query = db.query(Auditoria).options(joinedload(Auditoria.usuario))

    # Aplicar filtro global dinámico de acciones visibles (si fue configurado)
    acciones_visibles = _obtener_acciones_visibles(db)
    if acciones_visibles is not None:
        if len(acciones_visibles) == 0:
            response.headers["X-Total-Count"] = "0"
            return []
        query = query.filter(Auditoria.accion.in_(acciones_visibles))

    if usuario_id is not None:
        query = query.filter(Auditoria.usuario_id == usuario_id)
    if accion:
        query = query.filter(Auditoria.accion.ilike(f"%{accion}%"))
    if entidad_tipo:
        query = query.filter(Auditoria.entidad_tipo == entidad_tipo)
    if entidad_id is not None:
        query = query.filter(Auditoria.entidad_id == entidad_id)

    if fecha_desde:
        try:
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

    total = query.count()
    response.headers["X-Total-Count"] = str(total)

    query = query.order_by(Auditoria.fecha.desc())
    return query.offset(skip).limit(limit).all()
