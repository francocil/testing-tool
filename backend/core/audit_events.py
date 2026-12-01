import logging
from datetime import datetime, date
from decimal import Decimal

from sqlalchemy import event, inspect as sa_inspect
from sqlalchemy.orm import Session

from db.session import SessionLocal
from core.audit_context import current_user_id, current_ip, current_user_agent
from services.auditoria import registrar_evento
from schemas.auditoria import AuditoriaCreate

# Logger
logger = logging.getLogger("audit")

# Modelos sujetos a trazabilidad
from models.proyecto import Proyecto
from models.modulo import Modulo
from models.caso_prueba import CasoPrueba
from models.paso import Paso
from models.my_api import Api
from models.agente import Agente
from models.parametro import Parametro

ENTITY_MODEL_MAP = {
    Proyecto: "PROYECTO",
    Modulo: "MODULO",
    CasoPrueba: "CASO_PRUEBA",
    Paso: "PASO",
    Api: "API",
    Agente: "AGENTE",
    Parametro: "PARAMETRO"
}

# ---------------------------------------------------------
# JSON SAFE CONVERSION
# ---------------------------------------------------------

def _json_safe(value):
    """Convierte valores a tipos compatibles con JSON."""
    if isinstance(value, (datetime, date)):
        return value.isoformat()
    if isinstance(value, Decimal):
        return float(value)
    if isinstance(value, bytes):
        return value.decode("utf-8", errors="ignore")
    return value


# ---------------------------------------------------------
# SNAPSHOT
# ---------------------------------------------------------

def _get_snapshot(target):
    """Extrae el estado actual del objeto para CREATE o DELETE."""
    try:
        snap = {}
        for c in sa_inspect(target).mapper.column_attrs:
            raw = getattr(target, c.key)
            snap[c.key] = _json_safe(raw)
        return snap
    except Exception as e:
        logger.error(f"[AUDIT ERROR] Snapshot falló para {target}: {e}")
        raise


# ---------------------------------------------------------
# DIFF UPDATE (versión mejorada Tarea 62)
# ---------------------------------------------------------

def _get_update_diff(target):
    """Genera un Diff forense limpio para UPDATE (Tarea 62)."""
    try:
        state = sa_inspect(target)
        changes = {}

        for attr in state.attrs:
            if attr.history.has_changes():
                raw_old = attr.history.deleted if attr.history.deleted else None
                raw_new = attr.history.added if attr.history.added else None

                # Convertir listas o valores simples
                if isinstance(raw_old, list):
                    raw_old = [_json_safe(v) for v in raw_old]
                else:
                    raw_old = _json_safe(raw_old)

                if isinstance(raw_new, list):
                    raw_new = [_json_safe(v) for v in raw_new]
                else:
                    raw_new = _json_safe(raw_new)

                changes[attr.key] = {
                    "old": raw_old,
                    "new": raw_new
                }

        return changes if changes else None

    except Exception as e:
        logger.error(f"[AUDIT ERROR] Diff falló para {target}: {e}")
        return None


# ---------------------------------------------------------
# REGISTRO DE EVENTO
# ---------------------------------------------------------

def _registrar_evento_completo(model, action, target, details=None):
    entidad_tipo = ENTITY_MODEL_MAP.get(model)
    if not entidad_tipo:
        logger.error(f"[AUDIT] Modelo no registrado en ENTITY_MODEL_MAP: {model}")
        return

    db: Session = SessionLocal()
    try:
        data = AuditoriaCreate(
            usuario_id=current_user_id.get(),
            accion=action,
            entidad_tipo=entidad_tipo,
            entidad_id=getattr(target, "id", None),
            detalles=details,
            ip=current_ip.get(),
            user_agent=current_user_agent.get()
        )
        registrar_evento(db, data)

    except Exception as e:
        logger.error(f"[AUDIT ERROR] Falló registrar evento {action} {entidad_tipo}: {e}")
        raise

    finally:
        db.close()


# ---------------------------------------------------------
# LISTENERS SQLALCHEMY
# ---------------------------------------------------------

@event.listens_for(Proyecto, "after_insert")
@event.listens_for(Modulo, "after_insert")
@event.listens_for(CasoPrueba, "after_insert")
@event.listens_for(Paso, "after_insert")
@event.listens_for(Api, "after_insert")
@event.listens_for(Agente, "after_insert")
@event.listens_for(Parametro, "after_insert")
def after_insert(mapper, connection, target):
    logger.info(f"[AUDIT] after_insert ejecutado para {target}")
    _registrar_evento_completo(
        type(target),
        f"CREATE_{ENTITY_MODEL_MAP[type(target)]}",
        target,
        _get_snapshot(target)
    )


@event.listens_for(Proyecto, "after_update")
@event.listens_for(Modulo, "after_update")
@event.listens_for(CasoPrueba, "after_update")
@event.listens_for(Paso, "after_update")
@event.listens_for(Api, "after_update")
@event.listens_for(Agente, "after_update")
@event.listens_for(Parametro, "after_update")
def after_update(mapper, connection, target):
    logger.info(f"[AUDIT] after_update ejecutado para {target}")
    _registrar_evento_completo(
        type(target),
        f"UPDATE_{ENTITY_MODEL_MAP[type(target)]}",
        target,
        _get_update_diff(target)
    )


@event.listens_for(Proyecto, "after_delete")
@event.listens_for(Modulo, "after_delete")
@event.listens_for(CasoPrueba, "after_delete")
@event.listens_for(Paso, "after_delete")
@event.listens_for(Api, "after_delete")
@event.listens_for(Agente, "after_delete")
@event.listens_for(Parametro, "after_delete")
def after_delete(mapper, connection, target):
    logger.info(f"[AUDIT] after_delete ejecutado para {target}")
    _registrar_evento_completo(
        type(target),
        f"DELETE_{ENTITY_MODEL_MAP[type(target)]}",
        target,
        _get_snapshot(target)
    )
