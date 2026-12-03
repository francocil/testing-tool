import json
import logging
import time
from contextvars import ContextVar
from datetime import datetime, date
from decimal import Decimal
from typing import Dict, List, Optional, Set

from sqlalchemy import event, inspect as sa_inspect
from sqlalchemy.orm import Session

from db.base import Base
from db.session import SessionLocal
from core.audit_context import current_user_id, current_ip, current_user_agent
from services.auditoria import registrar_evento
from schemas.auditoria import AuditoriaCreate

logger = logging.getLogger("audit")

PARAM_GRABAR_KEY = "AUDITORIA_ACCIONES_GRABAR"

# Tablas excluidas para evitar recursión infinita o ruido interno de tokens
EXCLUDED_TABLES: Set[str] = {
    "auditoria",
    "password_reset_token",
    "alembic_version",
}

# Entidades activas por defecto para grabación si aún no se personalizó en Parametro
DEFAULT_RECORDING_ENTITIES: Set[str] = {
    "PROYECTO",
    "MODULO",
    "CASO_PRUEBA",
    "PASO",
    "API",
    "AGENTE",
    "PARAMETRO",
    "EJECUCION",
    "USUARIO",
    "ROL",
}

AUTH_ACTIONS: List[str] = [
    "login",
    "login_failed",
    "password_reset_requested",
    "password_reset_completed",
]

SENSITIVE_FIELD_KEYWORDS = ("password", "secret", "token", "hash")

# Guard anti-recursión por tarea/hilo
_in_audit_listener: ContextVar[bool] = ContextVar("_in_audit_listener", default=False)

# Caché en memoria de acciones a grabar (se invalida en caliente al guardar configuración)
_cache_acciones_grabar: Optional[Set[str]] = None
_cache_timestamp: float = 0.0
_CACHE_TTL_SECONDS: float = 60.0


def invalidar_cache_auditoria() -> None:
    """Invalida la caché en memoria para que los cambios de configuración apliquen en caliente."""
    global _cache_acciones_grabar, _cache_timestamp
    _cache_acciones_grabar = None
    _cache_timestamp = 0.0


# Alias para conservar compatibilidad con nombres históricos en auditoria
TABLE_NAME_ALIASES: Dict[str, str] = {
    "agentes": "AGENTE",
}


def get_entidad_tipo_for_model(model_cls) -> Optional[str]:
    tablename = getattr(model_cls, "__tablename__", None)
    if not tablename or tablename.lower() in EXCLUDED_TABLES:
        return None
    return TABLE_NAME_ALIASES.get(tablename.lower(), tablename.upper())


def descubrir_entidades_auditables() -> Dict[str, List[str]]:
    """
    Introspección dinámica de todos los modelos SQLAlchemy registrados en Base.
    Cualquier tabla nueva que se agregue al sistema aparecerá automáticamente aquí.
    """
    catalogo: Dict[str, Set[str]] = {}

    for mapper in Base.registry.mappers:
        cls = mapper.class_
        entidad = get_entidad_tipo_for_model(cls)
        if not entidad:
            continue
        if entidad not in catalogo:
            catalogo[entidad] = set()
        catalogo[entidad].update({
            f"CREATE_{entidad}",
            f"UPDATE_{entidad}",
            f"DELETE_{entidad}",
        })

    # Agregar acciones de autenticación bajo USUARIO
    if "USUARIO" not in catalogo:
        catalogo["USUARIO"] = set()
    catalogo["USUARIO"].update(AUTH_ACTIONS)

    return {ent: sorted(list(accs)) for ent, accs in sorted(catalogo.items())}


def _acciones_grabar_por_defecto() -> Set[str]:
    catalogo = descubrir_entidades_auditables()
    default_set: Set[str] = set()
    for ent, accs in catalogo.items():
        if ent in DEFAULT_RECORDING_ENTITIES:
            default_set.update(accs)
    default_set.update(AUTH_ACTIONS)
    return default_set


def obtener_acciones_a_grabar(db: Optional[Session] = None, force_refresh: bool = False) -> Set[str]:
    """Obtiene el conjunto de acciones habilitadas para grabarse en BD (con caché TTL)."""
    global _cache_acciones_grabar, _cache_timestamp

    now = time.monotonic()
    if not force_refresh and _cache_acciones_grabar is not None and (now - _cache_timestamp) < _CACHE_TTL_SECONDS:
        return _cache_acciones_grabar

    own_session = db is None
    session = db or SessionLocal()
    try:
        from models.parametro import Parametro
        param = session.query(Parametro).filter(Parametro.clave == PARAM_GRABAR_KEY).first()
        if param and param.valor:
            parsed = json.loads(param.valor)
            if isinstance(parsed, list):
                _cache_acciones_grabar = {str(x) for x in parsed}
                _cache_timestamp = now
                return _cache_acciones_grabar
    except Exception as exc:
        logger.warning(f"[AUDIT] No se pudo leer {PARAM_GRABAR_KEY}, usando defaults: {exc}")
    finally:
        if own_session:
            session.close()

    _cache_acciones_grabar = _acciones_grabar_por_defecto()
    _cache_timestamp = now
    return _cache_acciones_grabar


def debe_grabar_accion(accion: str) -> bool:
    return accion in obtener_acciones_a_grabar()


# ---------------------------------------------------------
# JSON SAFE & MASKING
# ---------------------------------------------------------

def _is_sensitive_key(key: str) -> bool:
    k = (key or "").lower()
    return any(word in k for word in SENSITIVE_FIELD_KEYWORDS)


def _json_safe(value, key: str = ""):
    """Convierte valores a tipos compatibles con JSON y enmascara campos sensibles."""
    if _is_sensitive_key(key) and value is not None:
        return "***"
    if isinstance(value, (datetime, date)):
        return value.isoformat()
    if isinstance(value, Decimal):
        return float(value)
    if isinstance(value, bytes):
        return value.decode("utf-8", errors="ignore")
    return value


def _get_snapshot(target):
    """Extrae el estado actual del objeto para CREATE o DELETE."""
    try:
        snap = {}
        for c in sa_inspect(target).mapper.column_attrs:
            raw = getattr(target, c.key)
            snap[c.key] = _json_safe(raw, c.key)
        return snap
    except Exception as e:
        logger.error(f"[AUDIT ERROR] Snapshot falló para {target}: {e}")
        return None


def _get_update_diff(target):
    """Genera un Diff forense limpio para UPDATE (enmascarando campos sensibles)."""
    try:
        state = sa_inspect(target)
        changes = {}

        for attr in state.attrs:
            if attr.key not in state.mapper.column_attrs:
                continue
            if attr.history.has_changes():
                raw_old = attr.history.deleted if attr.history.deleted else None
                raw_new = attr.history.added if attr.history.added else None

                if isinstance(raw_old, list):
                    raw_old = [_json_safe(v, attr.key) for v in raw_old]
                else:
                    raw_old = _json_safe(raw_old, attr.key)

                if isinstance(raw_new, list):
                    raw_new = [_json_safe(v, attr.key) for v in raw_new]
                else:
                    raw_new = _json_safe(raw_new, attr.key)

                changes[attr.key] = {
                    "old": raw_old,
                    "new": raw_new,
                }

        return changes if changes else None
    except Exception as e:
        logger.error(f"[AUDIT ERROR] Diff falló para {target}: {e}")
        return None


# ---------------------------------------------------------
# REGISTRO DE EVENTO
# ---------------------------------------------------------

def _registrar_evento_completo(model_cls, action: str, target, details=None):
    entidad_tipo = get_entidad_tipo_for_model(model_cls)
    if not entidad_tipo:
        return

    token = _in_audit_listener.set(True)
    db: Session = SessionLocal()
    try:
        data = AuditoriaCreate(
            usuario_id=current_user_id.get(),
            accion=action,
            entidad_tipo=entidad_tipo,
            entidad_id=getattr(target, "id", None),
            detalles=details,
            ip=current_ip.get(),
            user_agent=current_user_agent.get(),
        )
        registrar_evento(db, data)
    except Exception as e:
        logger.error(f"[AUDIT ERROR] Falló registrar evento {action} {entidad_tipo}: {e}")
    finally:
        db.close()
        _in_audit_listener.reset(token)


# ---------------------------------------------------------
# LISTENERS SQLALCHEMY DINÁMICOS SOBRE BASE (propagate=True)
# ---------------------------------------------------------

@event.listens_for(Base, "after_insert", propagate=True)
def after_insert(mapper, connection, target):
    if _in_audit_listener.get():
        return
    entidad = get_entidad_tipo_for_model(type(target))
    if not entidad:
        return
    action = f"CREATE_{entidad}"
    if not debe_grabar_accion(action):
        return
    _registrar_evento_completo(type(target), action, target, _get_snapshot(target))


@event.listens_for(Base, "after_update", propagate=True)
def after_update(mapper, connection, target):
    if _in_audit_listener.get():
        return
    entidad = get_entidad_tipo_for_model(type(target))
    if not entidad:
        return
    action = f"UPDATE_{entidad}"
    if not debe_grabar_accion(action):
        return

    diff = _get_update_diff(target)
    if not diff:
        return
    # Evitar duplicar eventos UPDATE_USUARIO cuando solo se actualiza ultimo_login en el login
    if entidad == "USUARIO" and set(diff.keys()).issubset({"ultimo_login"}):
        return

    _registrar_evento_completo(type(target), action, target, diff)


@event.listens_for(Base, "after_delete", propagate=True)
def after_delete(mapper, connection, target):
    if _in_audit_listener.get():
        return
    entidad = get_entidad_tipo_for_model(type(target))
    if not entidad:
        return
    action = f"DELETE_{entidad}"
    if not debe_grabar_accion(action):
        return
    _registrar_evento_completo(type(target), action, target, _get_snapshot(target))
