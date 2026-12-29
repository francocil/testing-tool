from __future__ import annotations

import logging
import math
import re
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime
from typing import Any, Optional

from fastapi import HTTPException
from sqlalchemy.orm import Session

from db.session import SessionLocal
from models.bot_config import BotEscenario, BotPerfil
from models.caso_prueba import CasoPrueba
from models.ejecucion import Ejecucion
from models.ejecucion_paso import EjecucionPaso
from models.entorno import Entorno
from models.parametro import Parametro
from models.paso import Paso
from services.entorno import get_entorno_default
from services.motor_ejecucion import (
    DEVICE_PRESETS,
    GEO_PRESETS,
    NETWORK_PROFILES,
    ejecutar_ejecucion,
)
from services.telemetria_service import (
    capturar_muestra_sistema,
    consolidar_telemetria,
)

logger = logging.getLogger("bot_swarm_service")

DEFAULT_BOT_LIMITS = {
    "BOT_MAX_PLAYWRIGHT": (10, "Cantidad máxima de bots permitidos en un enjambre cuando el caso usa navegador Playwright."),
    "BOT_MAX_CONCURRENCIA_PLAYWRIGHT": (5, "Cantidad máxima de navegadores Playwright ejecutándose simultáneamente."),
    "BOT_MAX_API": (30, "Cantidad máxima de bots permitidos en un enjambre para casos API / SQL / Script."),
    "BOT_MAX_CONCURRENCIA_API": (10, "Cantidad máxima de bots API/SQL ejecutándose simultáneamente."),
    "BOT_MAX_RAMP_UP_MS": (10000, "Tiempo máximo de escalonamiento (ramp-up) en milisegundos entre bots."),
}

VARIABLES_DINAMICAS_DOC = [
    {"var": "{{bot_id}}", "desc": "Número de bot virtual (1, 2, 3...)"},
    {"var": "{{bot_nombre}}", "desc": "Etiqueta del bot (ej: Bot #1)"},
    {"var": "{{bot_email}}", "desc": "Email asignado al bot desde el Pool de Credenciales"},
    {"var": "{{bot_password}}", "desc": "Password asignado al bot desde el Pool de Credenciales"},
    {"var": "{{bot_red}}", "desc": "Perfil de red asignado al bot (fibra, 4g, 3g...)"},
    {"var": "{{bot_ubicacion}}", "desc": "Ubicación geográfica asignada al bot"},
    {"var": "{{uuid}}", "desc": "UUID v4 único por llamada"},
    {"var": "{{uuid_short}}", "desc": "Código aleatorio único de 8 caracteres"},
    {"var": "{{timestamp}}", "desc": "Marca de tiempo Unix en segundos"},
    {"var": "{{fecha_hoy}}", "desc": "Fecha actual YYYY-MM-DD"},
    {"var": "{{fecha_hora}}", "desc": "Fecha y hora ISO actual"},
    {"var": "{{random_int}}", "desc": "Número aleatorio de 6 dígitos"},
    {"var": "{{random_cuit}}", "desc": "CUIT sintético válido aleatorio (XX-XXXXXXXX-X)"},
    {"var": "{{random_email}}", "desc": "Email sintético único (bot_xxxx@qa.local)"},
]


def _slugify_clave(texto: str) -> str:
    s = re.sub(r"[^a-zA-Z0-9_]+", "_", (texto or "").strip().lower())
    s = re.sub(r"_+", "_", s).strip("_")
    return s[:75] or f"perfil_{int(time.time())}"


def asegurar_config_bots_inicial(db: Session) -> None:
    """
    Siembra en PostgreSQL los perfiles iniciales (red, ubicacion, dispositivo)
    si la tabla bot_perfil está vacía, y asegura que existan los parámetros BOT_MAX_*
    en la tabla parametro. Idempotente.
    """
    # 1. Parámetros globales de límites
    existentes_params = {
        p.clave
        for p in db.query(Parametro)
        .filter(Parametro.clave.in_(list(DEFAULT_BOT_LIMITS.keys())))
        .all()
    }
    agregados = False
    for clave, (val_def, desc) in DEFAULT_BOT_LIMITS.items():
        if clave not in existentes_params:
            db.add(
                Parametro(
                    clave=clave,
                    valor=str(val_def),
                    categoria="BOTS",
                    descripcion=desc,
                )
            )
            agregados = True

    # 2. Catálogo bot_perfil (solo si está completamente vacío)
    total_perfiles = db.query(BotPerfil).count()
    if total_perfiles == 0:
        orden = 1
        for k, v in NETWORK_PROFILES.items():
            db.add(
                BotPerfil(
                    tipo="red",
                    clave=k,
                    etiqueta=v["label"],
                    config_json={
                        "latency_ms": v["latency_ms"],
                        "download_kbps": v["download_kbps"],
                        "upload_kbps": v["upload_kbps"],
                    },
                    activo=True,
                    orden=orden,
                )
            )
            orden += 1

        orden = 1
        for k, v in GEO_PRESETS.items():
            db.add(
                BotPerfil(
                    tipo="ubicacion",
                    clave=k,
                    etiqueta=v["label"],
                    config_json={
                        "latitude": v["latitude"],
                        "longitude": v["longitude"],
                        "timezone": v["timezone"],
                        "locale": v["locale"],
                    },
                    activo=True,
                    orden=orden,
                )
            )
            orden += 1

        orden = 1
        for k, v in DEVICE_PRESETS.items():
            db.add(
                BotPerfil(
                    tipo="dispositivo",
                    clave=k,
                    etiqueta=v["label"],
                    config_json={
                        "viewport": v["viewport"],
                        "user_agent": v.get("user_agent"),
                        "is_mobile": bool(v.get("is_mobile", False)),
                    },
                    activo=True,
                    orden=orden,
                )
            )
            orden += 1
        agregados = True

    if agregados:
        db.commit()


def obtener_limites_bots(db: Session) -> dict[str, int]:
    rows = (
        db.query(Parametro)
        .filter(Parametro.clave.in_(list(DEFAULT_BOT_LIMITS.keys())))
        .all()
    )
    mapa = {r.clave: r.valor for r in rows}

    def _int_val(clave: str, minimo: int, maximo: int) -> int:
        default_v = DEFAULT_BOT_LIMITS[clave][0]
        try:
            v = int(str(mapa.get(clave, default_v)).strip())
            return max(minimo, min(maximo, v))
        except Exception:
            return default_v

    return {
        "max_playwright": _int_val("BOT_MAX_PLAYWRIGHT", 1, 50),
        "max_concurrencia_playwright": _int_val("BOT_MAX_CONCURRENCIA_PLAYWRIGHT", 1, 20),
        "max_api": _int_val("BOT_MAX_API", 1, 200),
        "max_concurrencia_api": _int_val("BOT_MAX_CONCURRENCIA_API", 1, 50),
        "max_ramp_up_ms": _int_val("BOT_MAX_RAMP_UP_MS", 0, 60000),
    }


def actualizar_limites_bots(db: Session, payload: dict[str, int]) -> dict[str, int]:
    asegurar_config_bots_inicial(db)
    mapping = {
        "max_playwright": "BOT_MAX_PLAYWRIGHT",
        "max_concurrencia_playwright": "BOT_MAX_CONCURRENCIA_PLAYWRIGHT",
        "max_api": "BOT_MAX_API",
        "max_concurrencia_api": "BOT_MAX_CONCURRENCIA_API",
        "max_ramp_up_ms": "BOT_MAX_RAMP_UP_MS",
    }
    for campo, clave in mapping.items():
        if campo in payload and payload[campo] is not None:
            param = db.query(Parametro).filter(Parametro.clave == clave).first()
            if param:
                param.valor = str(int(payload[campo]))
            else:
                db.add(
                    Parametro(
                        clave=clave,
                        valor=str(int(payload[campo])),
                        categoria="BOTS",
                        descripcion=DEFAULT_BOT_LIMITS[clave][1],
                    )
                )
    db.commit()
    return obtener_limites_bots(db)


def _cargar_mapas_perfiles(db: Session) -> tuple[dict[str, dict], dict[str, dict], dict[str, dict]]:
    asegurar_config_bots_inicial(db)
    rows = (
        db.query(BotPerfil)
        .filter(BotPerfil.activo == True)
        .order_by(BotPerfil.orden.asc(), BotPerfil.id.asc())
        .all()
    )
    redes: dict[str, dict] = {}
    geos: dict[str, dict] = {}
    devs: dict[str, dict] = {}

    for r in rows:
        cfg = dict(r.config_json or {})
        cfg["id"] = r.id
        cfg["key"] = r.clave
        cfg["label"] = r.etiqueta
        if r.tipo == "red":
            redes[r.clave] = cfg
        elif r.tipo == "ubicacion":
            geos[r.clave] = cfg
        elif r.tipo == "dispositivo":
            devs[r.clave] = cfg

    # Fallback de seguridad si el usuario desactivó todos
    if not redes:
        redes = {k: {"key": k, **v} for k, v in NETWORK_PROFILES.items()}
    if not geos:
        geos = {k: {"key": k, **v} for k, v in GEO_PRESETS.items()}
    if not devs:
        devs = {k: {"key": k, **v} for k, v in DEVICE_PRESETS.items()}

    return redes, geos, devs


def obtener_presets_enjambre(db: Optional[Session] = None) -> dict[str, Any]:
    if db is None:
        return {
            "network_profiles": [{"key": k, **v} for k, v in NETWORK_PROFILES.items()],
            "geo_presets": [{"key": k, **v} for k, v in GEO_PRESETS.items()],
            "device_presets": [
                {"key": k, "label": v["label"], "is_mobile": v["is_mobile"], "viewport": v["viewport"]}
                for k, v in DEVICE_PRESETS.items()
            ],
            "limites": {
                "max_playwright": 10,
                "max_concurrencia_playwright": 5,
                "max_api": 30,
                "max_concurrencia_api": 10,
                "max_ramp_up_ms": 10000,
            },
            "variables_dinamicas": VARIABLES_DINAMICAS_DOC,
        }

    redes, geos, devs = _cargar_mapas_perfiles(db)
    limites = obtener_limites_bots(db)
    return {
        "network_profiles": list(redes.values()),
        "geo_presets": list(geos.values()),
        "device_presets": list(devs.values()),
        "limites": limites,
        "variables_dinamicas": VARIABLES_DINAMICAS_DOC,
    }


# ============================================================
# CRUD DE PERFILES EDITABLES EN BD (RED / UBICACIÓN / DISPOSITIVO)
# ============================================================

def listar_perfiles_bot(db: Session, tipo: Optional[str] = None) -> list[dict[str, Any]]:
    asegurar_config_bots_inicial(db)
    q = db.query(BotPerfil)
    if tipo:
        q = q.filter(BotPerfil.tipo == tipo)
    rows = q.order_by(BotPerfil.tipo.asc(), BotPerfil.orden.asc(), BotPerfil.id.asc()).all()
    return [
        {
            "id": r.id,
            "tipo": r.tipo,
            "clave": r.clave,
            "etiqueta": r.etiqueta,
            "config_json": r.config_json or {},
            "activo": bool(r.activo),
            "orden": r.orden,
        }
        for r in rows
    ]


def crear_perfil_bot(
    db: Session,
    tipo: str,
    etiqueta: str,
    config_json: dict[str, Any],
    clave: Optional[str] = None,
    activo: bool = True,
    orden: int = 100,
) -> dict[str, Any]:
    if tipo not in ("red", "ubicacion", "dispositivo"):
        raise HTTPException(status_code=400, detail="Tipo inválido. Debe ser: red, ubicacion o dispositivo.")
    etiqueta_clean = (etiqueta or "").strip()
    if not etiqueta_clean:
        raise HTTPException(status_code=400, detail="La etiqueta es obligatoria.")

    clave_clean = _slugify_clave(clave or etiqueta_clean)
    dup = (
        db.query(BotPerfil)
        .filter(BotPerfil.tipo == tipo, BotPerfil.clave == clave_clean)
        .first()
    )
    if dup:
        raise HTTPException(status_code=409, detail=f"Ya existe un perfil '{tipo}' con clave '{clave_clean}'.")

    obj = BotPerfil(
        tipo=tipo,
        clave=clave_clean,
        etiqueta=etiqueta_clean,
        config_json=config_json or {},
        activo=bool(activo),
        orden=int(orden or 0),
    )
    db.add(obj)
    db.commit()
    db.refresh(obj)
    return {
        "id": obj.id,
        "tipo": obj.tipo,
        "clave": obj.clave,
        "etiqueta": obj.etiqueta,
        "config_json": obj.config_json or {},
        "activo": bool(obj.activo),
        "orden": obj.orden,
    }


def actualizar_perfil_bot(
    db: Session,
    perfil_id: int,
    etiqueta: Optional[str] = None,
    config_json: Optional[dict[str, Any]] = None,
    activo: Optional[bool] = None,
    orden: Optional[int] = None,
) -> dict[str, Any]:
    obj = db.query(BotPerfil).filter(BotPerfil.id == perfil_id).first()
    if not obj:
        raise HTTPException(status_code=404, detail="Perfil de bot no encontrado.")
    if etiqueta is not None and etiqueta.strip():
        obj.etiqueta = etiqueta.strip()
    if config_json is not None:
        obj.config_json = config_json
    if activo is not None:
        obj.activo = bool(activo)
    if orden is not None:
        obj.orden = int(orden)
    db.commit()
    db.refresh(obj)
    return {
        "id": obj.id,
        "tipo": obj.tipo,
        "clave": obj.clave,
        "etiqueta": obj.etiqueta,
        "config_json": obj.config_json or {},
        "activo": bool(obj.activo),
        "orden": obj.orden,
    }


def eliminar_perfil_bot(db: Session, perfil_id: int) -> dict[str, Any]:
    obj = db.query(BotPerfil).filter(BotPerfil.id == perfil_id).first()
    if not obj:
        raise HTTPException(status_code=404, detail="Perfil de bot no encontrado.")
    db.delete(obj)
    db.commit()
    return {"ok": True, "deleted_id": perfil_id}


# ============================================================
# CRUD DE ESCENARIOS GUARDADOS POR CASO DE PRUEBA
# ============================================================

def listar_escenarios_bot(db: Session, caso_id: int) -> list[dict[str, Any]]:
    rows = (
        db.query(BotEscenario)
        .filter(BotEscenario.caso_id == caso_id)
        .order_by(BotEscenario.fecha_actualizacion.desc(), BotEscenario.id.desc())
        .all()
    )
    return [
        {
            "id": r.id,
            "caso_id": r.caso_id,
            "nombre": r.nombre,
            "config_json": r.config_json or {},
            "fecha_actualizacion": r.fecha_actualizacion.isoformat() if r.fecha_actualizacion else None,
        }
        for r in rows
    ]


def guardar_escenario_bot(
    db: Session,
    caso_id: int,
    nombre: str,
    config_json: dict[str, Any],
    usuario_id: Optional[int] = None,
    escenario_id: Optional[int] = None,
) -> dict[str, Any]:
    nombre_clean = (nombre or "").strip()
    if not nombre_clean:
        raise HTTPException(status_code=400, detail="El nombre del escenario es obligatorio.")

    if escenario_id:
        obj = (
            db.query(BotEscenario)
            .filter(BotEscenario.id == escenario_id, BotEscenario.caso_id == caso_id)
            .first()
        )
        if not obj:
            raise HTTPException(status_code=404, detail="Escenario no encontrado.")
        obj.nombre = nombre_clean
        obj.config_json = config_json or {}
    else:
        obj = BotEscenario(
            caso_id=caso_id,
            nombre=nombre_clean,
            config_json=config_json or {},
            creado_por=usuario_id,
        )
        db.add(obj)

    db.commit()
    db.refresh(obj)
    return {
        "id": obj.id,
        "caso_id": obj.caso_id,
        "nombre": obj.nombre,
        "config_json": obj.config_json or {},
        "fecha_actualizacion": obj.fecha_actualizacion.isoformat() if obj.fecha_actualizacion else None,
    }


def eliminar_escenario_bot(db: Session, escenario_id: int) -> dict[str, Any]:
    obj = db.query(BotEscenario).filter(BotEscenario.id == escenario_id).first()
    if not obj:
        raise HTTPException(status_code=404, detail="Escenario no encontrado.")
    db.delete(obj)
    db.commit()
    return {"ok": True, "deleted_id": escenario_id}


def _pct(values: list[float], p: float) -> float:
    if not values:
        return 0.0
    s = sorted(values)
    idx = max(0, min(len(s) - 1, math.ceil((p / 100.0) * len(s)) - 1))
    return round(s[idx], 2)


def ejecutar_enjambre_bots(
    db: Session,
    caso_id: int,
    usuario_id: int,
    cantidad_bots: int = 3,
    concurrencia_max: int = 3,
    ramp_up_ms: int = 400,
    entorno_id: Optional[int] = None,
    perfiles_red: Optional[list[str]] = None,
    ubicaciones: Optional[list[str]] = None,
    dispositivos: Optional[list[str]] = None,
    proxies: Optional[list[str]] = None,
    pool_credenciales: Optional[list[dict[str, str]]] = None,
) -> dict[str, Any]:
    """
    Orquestador de Enjambre de Bots (Usuarios Virtuales):
    Lee perfiles activos (redes, ubicaciones, dispositivos) y límites de seguridad
    directamente desde PostgreSQL y lanza N ejecuciones concurrentes aisladas.
    """
    caso = db.query(CasoPrueba).filter(CasoPrueba.id == caso_id).first()
    if not caso:
        raise HTTPException(status_code=404, detail="Caso de prueba no encontrado.")
    if caso.estado != "activo":
        raise HTTPException(status_code=400, detail="El caso debe estar activo para simular bots.")

    pasos = db.query(Paso).filter(Paso.caso_id == caso_id).order_by(Paso.orden.asc()).all()
    if not pasos:
        raise HTTPException(status_code=400, detail="El caso no tiene pasos configurados.")

    redes_db, geos_db, devs_db = _cargar_mapas_perfiles(db)
    limites = obtener_limites_bots(db)

    tiene_playwright = any((p.tipo or "").lower() == "ui_playwright" for p in pasos)
    max_bots_permitidos = limites["max_playwright"] if tiene_playwright else limites["max_api"]
    max_conc_permitida = (
        limites["max_concurrencia_playwright"] if tiene_playwright else limites["max_concurrencia_api"]
    )

    n_bots = max(1, min(max_bots_permitidos, int(cantidad_bots or 1)))
    conc = max(1, min(max_conc_permitida, n_bots, int(concurrencia_max or 1)))
    ramp_ms = max(0, min(limites["max_ramp_up_ms"], int(ramp_up_ms or 0)))

    default_red = next(iter(redes_db.keys()))
    default_geo = next(iter(geos_db.keys()))
    default_dev = next(iter(devs_db.keys()))

    redes = [r for r in (perfiles_red or [default_red]) if r in redes_db] or [default_red]
    geos = [g for g in (ubicaciones or [default_geo]) if g in geos_db] or [default_geo]
    devs = [d for d in (dispositivos or [default_dev]) if d in devs_db] or [default_dev]
    proxy_list = [p.strip() for p in (proxies or []) if p and str(p).strip()]
    creds = [
        c for c in (pool_credenciales or [])
        if isinstance(c, dict) and (c.get("email") or c.get("password"))
    ]

    # Resolver entorno base (proyecto o global)
    entorno_obj = None
    if entorno_id:
        entorno_obj = db.query(Entorno).filter(Entorno.id == entorno_id).first()
    else:
        proyecto_id_caso = getattr(getattr(caso, "modulo", None), "proyecto_id", None)
        entorno_obj = get_entorno_default(db, proyecto_id=proyecto_id_caso)

    base_ctx_entorno: dict[str, Any] = {}
    entorno_nombre_base = "Sin entorno"
    if entorno_obj is not None:
        entorno_nombre_base = entorno_obj.nombre
        if isinstance(entorno_obj.variables_json, dict):
            for k, v in entorno_obj.variables_json.items():
                if k:
                    base_ctx_entorno[str(k)] = v
        if entorno_obj.base_url:
            clean_base = str(entorno_obj.base_url).strip().rstrip("/")
            base_ctx_entorno["base_url"] = clean_base
            base_ctx_entorno["BASE_URL"] = clean_base
            base_ctx_entorno["_entorno_base_url"] = clean_base
        base_ctx_entorno["_entorno_id"] = entorno_obj.id

    caso_snapshot = {
        "caso_id": caso.id,
        "version": getattr(caso, "version_actual", 1) or 1,
        "nombre": caso.nombre,
        "objetivo": getattr(caso, "objetivo", None),
        "precondiciones": getattr(caso, "precondiciones", None),
        "postcondiciones": getattr(caso, "postcondiciones", None),
    }

    def _run_single_bot(bot_idx: int) -> dict[str, Any]:
        if ramp_ms > 0 and bot_idx > 1:
            time.sleep(((bot_idx - 1) * ramp_ms) / 1000.0)

        net_key = redes[(bot_idx - 1) % len(redes)]
        geo_key = geos[(bot_idx - 1) % len(geos)]
        dev_key = devs[(bot_idx - 1) % len(devs)]
        proxy_url = proxy_list[(bot_idx - 1) % len(proxy_list)] if proxy_list else None
        cred = creds[(bot_idx - 1) % len(creds)] if creds else {}

        net_cfg = redes_db[net_key]
        geo_cfg = geos_db[geo_key]
        dev_cfg = devs_db[dev_key]

        net_label = net_cfg["label"]
        geo_label = geo_cfg["label"]
        dev_label = dev_cfg["label"]

        bot_ctx = dict(base_ctx_entorno)
        bot_ctx["bot_id"] = str(bot_idx)
        bot_ctx["bot_nombre"] = f"Bot #{bot_idx}"
        bot_ctx["bot_red"] = net_key
        bot_ctx["bot_ubicacion"] = geo_label
        bot_ctx["bot_dispositivo"] = dev_key
        if cred.get("email"):
            bot_ctx["bot_email"] = cred["email"]
        if cred.get("password"):
            bot_ctx["bot_password"] = cred["password"]
        bot_ctx["_entorno_nombre"] = f"BOT #{bot_idx} | {net_key.upper()} | {geo_label}"
        bot_ctx["_bot_profile"] = {
            "bot_id": bot_idx,
            "network_profile": net_key,
            "network_label": net_label,
            "network_config": net_cfg,
            "geo_preset": geo_key,
            "geo_label": geo_label,
            "geo_config": geo_cfg,
            "device": dev_key,
            "device_label": dev_label,
            "device_config": dev_cfg,
            "proxy": proxy_url,
            "credencial_email": cred.get("email") or "(default del caso)",
        }

        t0 = time.perf_counter()
        bot_db = SessionLocal()
        ej_id: Optional[int] = None
        try:
            ej = Ejecucion(
                caso_id=caso_snapshot["caso_id"],
                usuario_id=usuario_id,
                modo="automatico",
                estado="pendiente",
                fecha=datetime.utcnow(),
                caso_version=caso_snapshot["version"],
                caso_nombre=caso_snapshot["nombre"],
                caso_objetivo=caso_snapshot["objetivo"],
                caso_precondiciones=caso_snapshot["precondiciones"],
                caso_postcondiciones=caso_snapshot["postcondiciones"],
                contexto=bot_ctx,
            )
            bot_db.add(ej)
            bot_db.commit()
            bot_db.refresh(ej)
            ej_id = ej.id

            ej_final = ejecutar_ejecucion(bot_db, ej.id)
            wall_ms = round((time.perf_counter() - t0) * 1000.0, 2)

            ep_rows = (
                bot_db.query(EjecucionPaso)
                .filter(EjecucionPaso.ejecucion_id == ej.id)
                .order_by(EjecucionPaso.id.asc())
                .all()
            )
            pasos_ok = sum(
                1 for ep in ep_rows
                if (ep.tipo_resultado or "").lower() in ("ok", "simulado", "manual_ok")
            )
            errores = []
            for ep in ep_rows:
                if ep.errores_json and isinstance(ep.errores_json, list):
                    errores.extend([str(x) for x in ep.errores_json[:2]])

            res_global = (ej_final.resultado_global or ej_final.estado or "error").lower()
            exitoso = res_global == "ok"

            return {
                "bot_id": bot_idx,
                "ejecucion_id": ej_id,
                "network_profile": net_key,
                "network_label": net_label,
                "geo_preset": geo_key,
                "geo_label": geo_label,
                "device": dev_key,
                "device_label": dev_label,
                "proxy": proxy_url or "Directo",
                "credencial": cred.get("email") or "(default del caso)",
                "estado": res_global,
                "exitoso": exitoso,
                "duracion_ms": float(ej_final.duracion_ms or wall_ms),
                "pasos_ok": pasos_ok,
                "pasos_total": len(ep_rows),
                "error_resumen": errores[0] if errores else None,
            }
        except Exception as exc:
            wall_ms = round((time.perf_counter() - t0) * 1000.0, 2)
            logger.exception(f"[BOT SWARM] Error en Bot #{bot_idx}: {exc}")
            return {
                "bot_id": bot_idx,
                "ejecucion_id": ej_id,
                "network_profile": net_key,
                "network_label": net_label,
                "geo_preset": geo_key,
                "geo_label": geo_label,
                "device": dev_key,
                "device_label": dev_label,
                "proxy": proxy_url or "Directo",
                "credencial": cred.get("email") or "(default del caso)",
                "estado": "error_tecnico",
                "exitoso": False,
                "duracion_ms": wall_ms,
                "pasos_ok": 0,
                "pasos_total": len(pasos),
                "error_resumen": str(exc)[:250],
            }
        finally:
            bot_db.close()

    t_swarm_start = time.perf_counter()
    muestra_inicio = capturar_muestra_sistema(db)

    resultados_bots: list[dict[str, Any]] = []
    try:
        with ThreadPoolExecutor(max_workers=conc) as executor:
            futures = {executor.submit(_run_single_bot, i): i for i in range(1, n_bots + 1)}
            for fut in as_completed(futures):
                resultados_bots.append(fut.result())
    finally:
        muestra_fin = capturar_muestra_sistema(db)
        telemetria_resumen = consolidar_telemetria(muestra_inicio, muestra_fin)

    resultados_bots.sort(key=lambda r: r["bot_id"])
    duracion_total_ms = round((time.perf_counter() - t_swarm_start) * 1000.0, 2)

    latencias = [r["duracion_ms"] for r in resultados_bots]
    exitosos = sum(1 for r in resultados_bots if r["exitoso"])
    fallidos = len(resultados_bots) - exitosos

    def _agrupar(campo_key: str, campo_label: str) -> list[dict[str, Any]]:
        grupos: dict[str, dict[str, Any]] = {}
        for r in resultados_bots:
            k = r[campo_key]
            if k not in grupos:
                grupos[k] = {"key": k, "label": r[campo_label], "latencias": [], "ok": 0, "fail": 0}
            grupos[k]["latencias"].append(r["duracion_ms"])
            if r["exitoso"]:
                grupos[k]["ok"] += 1
            else:
                grupos[k]["fail"] += 1
        salida = []
        for g in grupos.values():
            lats = g["latencias"]
            total_g = g["ok"] + g["fail"]
            salida.append({
                "key": g["key"],
                "label": g["label"],
                "total": total_g,
                "exitosos": g["ok"],
                "fallidos": g["fail"],
                "tasa_exito_pct": round((g["ok"] / total_g) * 100.0, 1) if total_g else 0.0,
                "promedio_ms": round(sum(lats) / len(lats), 2) if lats else 0.0,
                "p95_ms": _pct(lats, 95),
                "max_ms": round(max(lats), 2) if lats else 0.0,
            })
        return salida

    return {
        "caso_id": caso.id,
        "caso_nombre": caso.nombre,
        "entorno_base": entorno_nombre_base,
        "tiene_playwright": tiene_playwright,
        "limites": limites,
        "configuracion": {
            "cantidad_bots": n_bots,
            "concurrencia_max": conc,
            "ramp_up_ms": ramp_ms,
            "perfiles_red": redes,
            "ubicaciones": geos,
            "dispositivos": devs,
            "proxies_usados": len(proxy_list),
            "credenciales_pool": len(creds),
        },
        "resumen": {
            "total_bots": len(resultados_bots),
            "exitosos": exitosos,
            "fallidos": fallidos,
            "tasa_exito_pct": round((exitosos / len(resultados_bots)) * 100.0, 1) if resultados_bots else 0.0,
            "duracion_total_ms": duracion_total_ms,
            "promedio_ms": round(sum(latencias) / len(latencias), 2) if latencias else 0.0,
            "p95_ms": _pct(latencias, 95),
            "max_ms": round(max(latencias), 2) if latencias else 0.0,
            "min_ms": round(min(latencias), 2) if latencias else 0.0,
        },
        "telemetria": telemetria_resumen,
        "por_red": _agrupar("network_profile", "network_label"),
        "por_ubicacion": _agrupar("geo_preset", "geo_label"),
        "bots": resultados_bots,
    }
