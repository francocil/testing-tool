from __future__ import annotations

import logging
import math
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime
from typing import Any, Optional

from fastapi import HTTPException
from sqlalchemy.orm import Session

from db.session import SessionLocal
from models.caso_prueba import CasoPrueba
from models.ejecucion import Ejecucion
from models.ejecucion_paso import EjecucionPaso
from models.entorno import Entorno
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


def obtener_presets_enjambre() -> dict[str, Any]:
    return {
        "network_profiles": [
            {"key": k, **v} for k, v in NETWORK_PROFILES.items()
        ],
        "geo_presets": [
            {"key": k, **v} for k, v in GEO_PRESETS.items()
        ],
        "device_presets": [
            {"key": k, "label": v["label"], "is_mobile": v["is_mobile"]}
            for k, v in DEVICE_PRESETS.items()
        ],
        "variables_dinamicas": [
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
            {"var": "{{random_int}}", "desc": "Número aleatorio de 6 dígitos"},
            {"var": "{{random_cuit}}", "desc": "CUIT sintético válido aleatorio (XX-XXXXXXXX-X)"},
            {"var": "{{random_email}}", "desc": "Email sintético único (bot_xxxx@qa.local)"},
        ],
    }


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
    Fase 1 — Orquestador de Enjambre de Bots (Usuarios Virtuales):
    Lanza N ejecuciones concurrentes aisladas del Caso de Prueba, asignando a cada bot
    su propio perfil de red (CDP/latencia), geolocalización, dispositivo, proxy opcional
    y credencial del pool para simular múltiples usuarios reales operando en paralelo.
    """
    caso = db.query(CasoPrueba).filter(CasoPrueba.id == caso_id).first()
    if not caso:
        raise HTTPException(status_code=404, detail="Caso de prueba no encontrado.")
    if caso.estado != "activo":
        raise HTTPException(status_code=400, detail="El caso debe estar activo para simular bots.")

    pasos = db.query(Paso).filter(Paso.caso_id == caso_id).order_by(Paso.orden.asc()).all()
    if not pasos:
        raise HTTPException(status_code=400, detail="El caso no tiene pasos configurados.")

    tiene_playwright = any((p.tipo or "").lower() == "ui_playwright" for p in pasos)
    max_bots_permitidos = 10 if tiene_playwright else 30
    max_conc_permitida = 5 if tiene_playwright else 10

    n_bots = max(1, min(max_bots_permitidos, int(cantidad_bots or 1)))
    conc = max(1, min(max_conc_permitida, n_bots, int(concurrencia_max or 1)))
    ramp_ms = max(0, min(10000, int(ramp_up_ms or 0)))

    redes = [r for r in (perfiles_red or ["fibra"]) if r in NETWORK_PROFILES] or ["fibra"]
    geos = [g for g in (ubicaciones or ["tucuman_capital"]) if g in GEO_PRESETS] or ["tucuman_capital"]
    devs = [d for d in (dispositivos or ["desktop"]) if d in DEVICE_PRESETS] or ["desktop"]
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

        net_label = NETWORK_PROFILES[net_key]["label"]
        geo_label = GEO_PRESETS[geo_key]["label"]
        dev_label = DEVICE_PRESETS[dev_key]["label"]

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
            "geo_preset": geo_key,
            "geo_label": geo_label,
            "device": dev_key,
            "device_label": dev_label,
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
