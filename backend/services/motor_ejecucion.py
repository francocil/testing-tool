import io
import contextlib
import logging
import json
import re
import httpx
from datetime import datetime
from typing import Optional, Tuple, List, Dict, Any

from sqlalchemy.orm import Session
from sqlalchemy.orm.attributes import flag_modified
from sqlalchemy import create_engine, text
from fastapi import HTTPException

from models.ejecucion import Ejecucion
from models.ejecucion_paso import EjecucionPaso
from models.paso import Paso
from models.caso_prueba import CasoPrueba
from models.my_api import Api
from services.notificacion_service import despachar_incidencia_assert, despachar_incidencia_error_tecnico

logger = logging.getLogger("motor_ejecucion")

def _extraer_path_manual(data: Any, path: str) -> Any:
    if not data or not path:
        return None
    clean_path = path.strip()
    if clean_path.startswith("$."):
        clean_path = clean_path[2:]
    elif clean_path.startswith("$"):
        clean_path = clean_path[1:]
    clean_path = clean_path.strip(".")
    if not clean_path:
        return data
    partes = clean_path.split(".")
    curr = data
    for p in partes:
        if isinstance(curr, dict):
            curr = curr.get(p)
        elif isinstance(curr, list) and p.isdigit():
            idx = int(p)
            if 0 <= idx < len(curr):
                curr = curr[idx]
            else:
                return None
        else:
            return None
    return curr

# ============================================================
# PERFILES DE RED, GEOLOCALIZACIÓN Y DISPOSITIVO (BOTS / FASE 1)
# ============================================================

NETWORK_PROFILES: dict[str, dict] = {
    "sin_limite": {
        "label": "Sin límite (Red local)",
        "latency_ms": 0,
        "download_kbps": -1,
        "upload_kbps": -1,
    },
    "fibra": {
        "label": "Fibra Óptica (50 Mbps / 15 ms)",
        "latency_ms": 15,
        "download_kbps": 50000,
        "upload_kbps": 20000,
    },
    "4g": {
        "label": "Móvil 4G LTE (12 Mbps / 60 ms)",
        "latency_ms": 60,
        "download_kbps": 12000,
        "upload_kbps": 4000,
    },
    "3g": {
        "label": "Móvil 3G Interior (1.6 Mbps / 300 ms)",
        "latency_ms": 300,
        "download_kbps": 1600,
        "upload_kbps": 750,
    },
    "3g_lenta": {
        "label": "3G Lenta / Rural (500 Kbps / 650 ms)",
        "latency_ms": 650,
        "download_kbps": 500,
        "upload_kbps": 250,
    },
    "2g": {
        "label": "2G / Saturada (150 Kbps / 1200 ms)",
        "latency_ms": 1200,
        "download_kbps": 150,
        "upload_kbps": 80,
    },
}

GEO_PRESETS: dict[str, dict] = {
    "tucuman_capital": {
        "label": "San Miguel de Tucumán (AR)",
        "latitude": -26.8083,
        "longitude": -65.2176,
        "timezone": "America/Argentina/Tucuman",
        "locale": "es-AR",
    },
    "concepcion": {
        "label": "Concepción, Tucumán (AR)",
        "latitude": -27.3458,
        "longitude": -65.5914,
        "timezone": "America/Argentina/Tucuman",
        "locale": "es-AR",
    },
    "tafi_del_valle": {
        "label": "Tafí del Valle, Tucumán (AR)",
        "latitude": -26.8528,
        "longitude": -65.7097,
        "timezone": "America/Argentina/Tucuman",
        "locale": "es-AR",
    },
    "monteros": {
        "label": "Monteros, Tucumán (AR)",
        "latitude": -27.1674,
        "longitude": -65.4983,
        "timezone": "America/Argentina/Tucuman",
        "locale": "es-AR",
    },
    "buenos_aires": {
        "label": "Buenos Aires CABA (AR)",
        "latitude": -34.6037,
        "longitude": -58.3816,
        "timezone": "America/Argentina/Buenos_Aires",
        "locale": "es-AR",
    },
    "cordoba": {
        "label": "Córdoba Capital (AR)",
        "latitude": -31.4201,
        "longitude": -64.1888,
        "timezone": "America/Argentina/Cordoba",
        "locale": "es-AR",
    },
    "madrid": {
        "label": "Madrid (ES)",
        "latitude": 40.4168,
        "longitude": -3.7038,
        "timezone": "Europe/Madrid",
        "locale": "es-ES",
    },
    "miami": {
        "label": "Miami (US)",
        "latitude": 25.7617,
        "longitude": -80.1918,
        "timezone": "America/New_York",
        "locale": "en-US",
    },
}

DEVICE_PRESETS: dict[str, dict] = {
    "desktop": {
        "label": "PC Escritorio (1366x820)",
        "viewport": {"width": 1366, "height": 820},
        "user_agent": None,
        "is_mobile": False,
    },
    "mobile_android": {
        "label": "Celular Android (390x844)",
        "viewport": {"width": 390, "height": 844},
        "user_agent": "Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36",
        "is_mobile": True,
    },
    "mobile_iphone": {
        "label": "iPhone Safari (390x844)",
        "viewport": {"width": 390, "height": 844},
        "user_agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
        "is_mobile": True,
    },
}


def _generar_cuit_sintetico() -> str:
    import random
    prefijo = random.choice(["20", "23", "27", "30"])
    dni = str(random.randint(10000000, 45999999))
    base = prefijo + dni
    pesos = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2]
    total = sum(int(d) * w for d, w in zip(base, pesos))
    resto = 11 - (total % 11)
    dv = 0 if resto == 11 else (9 if resto == 10 else resto)
    return f"{prefijo}-{dni}-{dv}"


def _resolver_generador_dinamico(var_name: str) -> str | None:
    import random
    import uuid as _uuid
    key = var_name.lower()
    if key == "uuid":
        return str(_uuid.uuid4())
    if key == "uuid_short":
        return _uuid.uuid4().hex[:8]
    if key == "timestamp":
        return str(int(datetime.now().timestamp()))
    if key == "fecha_hoy":
        return datetime.now().strftime("%Y-%m-%d")
    if key == "fecha_hora":
        return datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    if key == "random_int":
        return str(random.randint(100000, 999999))
    if key == "random_cuit":
        return _generar_cuit_sintetico()
    if key == "random_email":
        return f"bot_{_uuid.uuid4().hex[:8]}@qa.local"
    return None


def reemplazar_variables(texto: str | None, contexto: dict) -> str | None:
    if not texto:
        return texto
    if not isinstance(texto, str):
        return texto

    def _sub(match: re.Match[str]) -> str:
        var_name = match.group(1).strip()
        if var_name in contexto and contexto[var_name] is not None:
            return str(contexto[var_name])
        dyn = _resolver_generador_dinamico(var_name)
        if dyn is not None:
            return dyn
        return ""

    return re.sub(r"\{\{\s*([\w\.-]+)\s*\}\}", _sub, texto)

def _evaluar_asserts(ejec_paso: EjecucionPaso, paso: Paso, contexto: dict, db: Session) -> bool:
    asserts_lista = getattr(paso, "asserts", []) or []
    if not asserts_lista:
        return True
    res_json = ejec_paso.response_json or {}
    if not isinstance(res_json, dict):
        res_json = {}
    status_code = res_json.get("status_code")
    body_text = str(res_json.get("body") or ejec_paso.valor_obtenido or "")
    headers = res_json.get("headers") or {}
    parsed_json = res_json.get("json") if "json" in res_json else res_json
    todo_ok = True
    resultados_detalle = []
    ctx = contexto or {}
    caso = (
        db.query(CasoPrueba)
        .filter(CasoPrueba.id == paso.caso_id)
        .first()
        if getattr(paso, "caso_id", None)
        else None
    )
    caso_nom = (
        str(getattr(caso, "nombre", f"Caso #{getattr(paso, 'caso_id', 0)}"))
        if caso
        else "Caso de Prueba"
    )

    for a in asserts_lista:
        tipo = getattr(a, "tipo", "status_code")
        expr_raw = getattr(a, "expresion", "") or ""
        expr_text = reemplazar_variables(expr_raw, ctx) or ""
        op = getattr(a, "operador", "equals")
        esperado_raw = getattr(a, "valor_esperado", "")
        msg_err_def = getattr(a, "mensaje_error", "") or f"Aserción {tipo} falló"
        esperado = (
            reemplazar_variables(str(esperado_raw), ctx)
            if esperado_raw is not None
            else ""
        )
        pass_assert = False
        valor_obtenido: Any = ""

        try:
            if tipo == "status_code":
                valor_obtenido = str(status_code or "")
                val_cmp = str(status_code or "").strip()
                esp_str = str(esperado or "").strip()
                if op == "equals":
                    if esp_str.lower() in ("true", "false"):
                        pass_assert = val_cmp.lower() == esp_str.lower()
                    else:
                        pass_assert = val_cmp == esp_str
                elif op == "not_equals":
                    if esp_str.lower() in ("true", "false"):
                        pass_assert = val_cmp.lower() != esp_str.lower()
                    else:
                        pass_assert = val_cmp != esp_str
                elif op == "contains":
                    pass_assert = esp_str in val_cmp
                elif op == "not_contains":
                    pass_assert = esp_str not in val_cmp
                elif op in ("gt", "greater_than"):
                    pass_assert = float(val_cmp) > float(esp_str)
                elif op in ("gte", "greater_than_or_equal"):
                    pass_assert = float(val_cmp) >= float(esp_str)
                elif op in ("lt", "less_than"):
                    pass_assert = float(val_cmp) < float(esp_str)
                elif op in ("lte", "less_than_or_equal"):
                    pass_assert = float(val_cmp) <= float(esp_str)
                else:
                    pass_assert = val_cmp == esp_str
            elif tipo in ("jsonpath", "sql_equals"):
                if parsed_json is not None:
                    try:
                        import jsonpath_ng
                        jp_expr = jsonpath_ng.parse(expr_text)
                        matches = [m.value for m in jp_expr.find(parsed_json)]
                        if matches:
                            valor_obtenido = matches[0] if len(matches) == 1 else matches
                        else:
                            valor_obtenido = _extraer_path_manual(parsed_json, expr_text)
                    except Exception:
                        valor_obtenido = _extraer_path_manual(parsed_json, expr_text)
                else:
                    valor_obtenido = (
                        _extraer_path_manual(res_json, expr_text)
                        if isinstance(res_json, dict)
                        else ""
                    )

                if (
                    (valor_obtenido is None or valor_obtenido == "")
                    and isinstance(parsed_json, dict)
                    and "rows" in parsed_json
                ):
                    rows_data = parsed_json.get("rows")
                    if (
                        isinstance(rows_data, list)
                        and len(rows_data) > 0
                        and isinstance(rows_data[0], dict)
                    ):
                        val_f = rows_data[0].get(expr_text)
                        if val_f is None:
                            val_f = _extraer_path_manual(rows_data[0], expr_text)
                        if val_f is not None:
                            valor_obtenido = val_f

                val_cmp = str(
                    valor_obtenido if valor_obtenido is not None else ""
                ).strip()
                esp_str = str(esperado or "").strip()

                if op == "equals":
                    if esp_str.lower() in ("true", "false"):
                        pass_assert = val_cmp.lower() == esp_str.lower()
                    else:
                        pass_assert = val_cmp == esp_str
                elif op == "not_equals":
                    if esp_str.lower() in ("true", "false"):
                        pass_assert = val_cmp.lower() != esp_str.lower()
                    else:
                        pass_assert = val_cmp != esp_str
                elif op == "contains":
                    pass_assert = esp_str in val_cmp
                elif op == "not_contains":
                    pass_assert = esp_str not in val_cmp
                elif op in ("gt", "greater_than"):
                    pass_assert = float(val_cmp) > float(esp_str)
                elif op in ("gte", "greater_than_or_equal"):
                    pass_assert = float(val_cmp) >= float(esp_str)
                elif op in ("lt", "less_than"):
                    pass_assert = float(val_cmp) < float(esp_str)
                elif op in ("lte", "less_than_or_equal"):
                    pass_assert = float(val_cmp) <= float(esp_str)
                elif op == "matches_regex":
                    pass_assert = bool(re.search(esp_str, val_cmp))
                elif op == "len_gt":
                    pass_assert = len(
                        valor_obtenido if isinstance(valor_obtenido, list) else val_cmp
                    ) > int(esp_str or 0)
                elif op == "len_equals":
                    pass_assert = len(
                        valor_obtenido if isinstance(valor_obtenido, list) else val_cmp
                    ) == int(esp_str or 0)
                else:
                    pass_assert = val_cmp == esp_str
            elif tipo == "header":
                if expr_text and isinstance(headers, dict):
                    headers_lower = {str(k).lower(): str(v) for k, v in headers.items()}
                    valor_obtenido = headers_lower.get(expr_text.lower(), "")
                else:
                    valor_obtenido = ""
                val_str = str(valor_obtenido).strip()
                esp_str = str(esperado or "").strip()

                if op == "equals":
                    pass_assert = val_str == esp_str
                elif op == "not_equals":
                    pass_assert = val_str != esp_str
                elif op == "contains":
                    pass_assert = esp_str in val_str
                elif op == "not_contains":
                    pass_assert = esp_str not in val_str
                else:
                    pass_assert = val_str == esp_str
            elif tipo in ("body_contains", "regex"):
                valor_obtenido = body_text
                val_str = str(body_text)
                esp_str = str(esperado or "")
                if tipo == "body_contains":
                    if op == "contains":
                        pass_assert = esp_str in val_str
                    elif op == "not_contains":
                        pass_assert = esp_str not in val_str
                    else:
                        pass_assert = esp_str in val_str
                else:
                    pass_assert = bool(re.search(esp_str, val_str))
            elif tipo == "response_time_ms":
                metric_key = (expr_text or "").strip().lower()
                bench = res_json.get("benchmark") if isinstance(res_json, dict) else None
                explain = res_json.get("explain_analyze") if isinstance(res_json, dict) else None
                ui_m = res_json.get("ui_metrics") if isinstance(res_json, dict) else None

                if metric_key == "p95" and isinstance(bench, dict):
                    medido = float(bench.get("p95_ms", 0.0))
                elif metric_key == "p95" and isinstance(ui_m, dict):
                    medido = float(ui_m.get("network_p95_ms", 0.0))
                elif metric_key == "avg" and isinstance(bench, dict):
                    medido = float(bench.get("avg_ms", 0.0))
                elif metric_key == "avg" and isinstance(ui_m, dict):
                    medido = float(ui_m.get("network_avg_ms", 0.0))
                elif metric_key == "max" and isinstance(bench, dict):
                    medido = float(bench.get("max_ms", 0.0))
                elif metric_key == "max" and isinstance(ui_m, dict):
                    medido = float(ui_m.get("network_max_ms", 0.0))
                elif metric_key == "min" and isinstance(bench, dict):
                    medido = float(bench.get("min_ms", 0.0))
                elif metric_key == "p50" and isinstance(bench, dict):
                    medido = float(bench.get("p50_ms", 0.0))
                elif metric_key in ("error_rate", "error_rate_pct") and isinstance(bench, dict):
                    medido = float(bench.get("error_rate_pct", 0.0))
                elif metric_key in ("sql", "execution_time", "execution_time_ms") and isinstance(explain, dict):
                    medido = float(explain.get("execution_time_ms", 0.0))
                elif isinstance(bench, dict):
                    medido = float(bench.get("avg_ms", getattr(ejec_paso, "duracion_ms", 0.0) or 0.0))
                elif isinstance(explain, dict) and explain.get("execution_time_ms") is not None:
                    medido = float(explain.get("execution_time_ms", 0.0))
                else:
                    medido = float(getattr(ejec_paso, "duracion_ms", 0.0) or 0.0)

                valor_obtenido = round(medido, 2)
                esp_num = float(str(esperado or "0").strip())
                if op in ("lt", "less_than"):
                    pass_assert = medido < esp_num
                elif op == "lte":
                    pass_assert = medido <= esp_num
                elif op in ("gt", "greater_than"):
                    pass_assert = medido > esp_num
                elif op == "gte":
                    pass_assert = medido >= esp_num
                elif op == "equals":
                    pass_assert = round(medido, 2) == round(esp_num, 2)
                elif op == "not_equals":
                    pass_assert = round(medido, 2) != round(esp_num, 2)
                else:
                    pass_assert = medido <= esp_num
            elif tipo == "length":
                valor_obtenido = len(body_text)
                val_len = len(body_text)
                esp_len = int(esperado or 0)
                if op == "equals":
                    pass_assert = val_len == esp_len
                elif op == "gt":
                    pass_assert = val_len > esp_len
                elif op == "lt":
                    pass_assert = val_len < esp_len
                else:
                    pass_assert = val_len == esp_len
            else:
                pass_assert = True
                valor_obtenido = str(status_code or "")
        except Exception as ex:
            pass_assert = False
            valor_obtenido = f"Exception: {str(ex)}"

        if not pass_assert:
            todo_ok = False
            msg_err_str = str(reemplazar_variables(msg_err_def, ctx) or msg_err_def)
            err_list: List[str] = list(getattr(ejec_paso, "errores_json", None) or [])
            err_list.append(f"Assert #{getattr(a, 'orden', 1)} falló: {msg_err_str}")
            ejec_paso.errores_json = err_list

            resp_tel = getattr(a, "responsable_telefono", None)
            if resp_tel and str(resp_tel).strip():
                paso_nom = str(
                    getattr(paso, "nombre", f"Paso #{getattr(paso, 'orden', 1)}")
                )
                try:
                    despachar_incidencia_assert(
                        db=db,
                        caso_nom=caso_nom,
                        paso_nom=paso_nom,
                        assert_item=a,
                        response_info=valor_obtenido,
                        caso_id=getattr(paso, "caso_id", None)
                    )
                except Exception as n_ex:
                    logger.error(f"Error despachando notificación de assert: {n_ex}")

        resultados_detalle.append({
            "orden": getattr(a, "orden", 1),
            "tipo": tipo,
            "expresion": expr_text,
            "operador": op,
            "esperado": esperado,
            "obtenido": valor_obtenido,
            "pass": pass_assert,
            "mensaje_error": getattr(a, "mensaje_error", "")
        })

    ejec_paso.asserts_json = resultados_detalle
    if (
        not todo_ok
        and ejec_paso.tipo_resultado
        in (None, "pendiente", "ok", "simulado", "manual_ok")
    ):
        ejec_paso.tipo_resultado = "fallo_assert"
    return todo_ok

def _notificar_error_tecnico_fallback(
    db: Session,
    ejecucion: Ejecucion,
    paso: Paso,
    error_msg: str
) -> None:
    try:
        c_id = int(getattr(ejecucion, "caso_id", 0) or 0)
        paso_nom = str(getattr(paso, "nombre", "Paso sin nombre"))
        if c_id > 0:
            despachar_incidencia_error_tecnico(
                db=db,
                caso_id=c_id,
                paso_nom=paso_nom,
                error_msg=error_msg
            )
    except Exception as ex:
        logger.error(
            f"[ERROR TECNICO NOTIF] Falló la comprobación de alerta fallback: {ex}"
        )

def _generar_snapshots_para_paso(
    paso: Paso
) -> Tuple[List[Dict[str, Any]], List[Dict[str, Any]]]:
    p_snaps: List[Dict[str, Any]] = []
    a_snaps: List[Dict[str, Any]] = []

    for p in getattr(paso, "parametros", []) or []:
        p_snaps.append({
            "id": getattr(p, "id", None),
            "nombre": getattr(p, "nombre", None),
            "tipo": getattr(p, "tipo", None),
            "origen": getattr(p, "origen", None),
            "valor_entrada": getattr(p, "valor_entrada", None),
            "valor_esperado": getattr(p, "valor_esperado", None)
        })

    for a in getattr(paso, "asserts", []) or []:
        a_snaps.append({
            "id": getattr(a, "id", None),
            "tipo": getattr(a, "tipo", None),
            "expresion": getattr(a, "expresion", None),
            "operador": getattr(a, "operador", None),
            "valor_esperado": getattr(a, "valor_esperado", None),
            "mensaje_error": getattr(a, "mensaje_error", None),
            "orden": getattr(a, "orden", None)
        })

    return p_snaps, a_snaps

def _extraer_variables_contexto(
    response: httpx.Response,
    res_body_text: str,
    res_json_parsed: Any,
    paso: Paso,
    ctx: dict
) -> None:
    ext_map = paso.extraccion_contexto
    if not ext_map or not isinstance(ext_map, dict):
        return

    response_headers = (
        dict(response.headers)
        if hasattr(response, "headers") and response.headers
        else {}
    )
    res_headers_lower = {
        str(k).lower(): str(v)
        for k, v in response_headers.items()
    }

    clean_cookies_str = ""
    raw_set_cookie = response_headers.get("set-cookie") or response_headers.get("Set-Cookie")

    if hasattr(response, "cookies") and response.cookies:
        cookie_pairs = [f"{k}={v}" for k, v in response.cookies.items()]
        clean_cookies_str = "; ".join(cookie_pairs)

    xsrf_cookie_val = None
    if hasattr(response, "cookies") and response.cookies:
        for c_key, c_val in response.cookies.items():
            if "xsrf" in c_key.lower() or "csrf" in c_key.lower():
                xsrf_cookie_val = c_val
                break

    html_csrf_token = None
    match = re.search(
        r'name=["\']_token["\']\s+value=["\']([^"\']+)["\']',
        res_body_text,
        re.IGNORECASE
    )
    if not match:
        match = re.search(
            r'name=["\']csrf-token["\']\s+content=["\']([^"\']+)["\']',
            res_body_text,
            re.IGNORECASE
        )
    if match:
        html_csrf_token = match.group(1)

    # Soporte nativo para Filament / Livewire 3 (wire:snapshot)
    html_livewire_snapshot = None
    snap_matches = re.findall(r'wire:snapshot=["\']([^"\']+)["\']', res_body_text, re.IGNORECASE)
    if snap_matches:
        import html as _html_mod
        # Priorizar el snapshot que contiene el formulario de login/datos (evitando Notifications)
        chosen_snap = None
        for sm in snap_matches:
            unescaped = _html_mod.unescape(sm)
            if "email" in unescaped or "authenticate" in unescaped or "login" in unescaped.lower():
                chosen_snap = unescaped
                break
        if chosen_snap is None:
            chosen_snap = _html_mod.unescape(snap_matches[0])
        html_livewire_snapshot = json.dumps(chosen_snap)

    for var_destino, expr in ext_map.items():
        if not var_destino or not expr:
            continue
        var_clean = str(var_destino).replace("\\", "").strip()
        expr_clean = str(expr).replace("\\", "").strip()
        if not var_clean or not expr_clean:
            continue

        var_lower = var_clean.lower()
        expr_lower = expr_clean.lower()
        val_extraido: Any = None

        if (
            "csrf" in var_lower
            or "xsrf" in var_lower
            or "csrf" in expr_lower
            or "xsrf" in expr_lower
        ):
            if html_csrf_token:
                val_extraido = html_csrf_token
            elif xsrf_cookie_val:
                val_extraido = xsrf_cookie_val
            elif "xsrf-token" in res_headers_lower:
                val_extraido = res_headers_lower["xsrf-token"]

        if (
            val_extraido is None
            and html_livewire_snapshot
            and ("snapshot" in var_lower or "snapshot" in expr_lower or "livewire" in expr_lower)
        ):
            val_extraido = html_livewire_snapshot

        if (
            val_extraido is None
            and (
                "cookie" in var_lower
                or "cookie" in expr_lower
                or expr_lower == "set-cookie"
            )
        ):
            if clean_cookies_str:
                val_extraido = clean_cookies_str
            elif raw_set_cookie:
                val_extraido = raw_set_cookie

        if val_extraido is None and expr_lower in res_headers_lower:
            val_extraido = res_headers_lower[expr_lower]

        if val_extraido is None and res_json_parsed is not None:
            try:
                val_extraido = _extraer_path_manual(
                    res_json_parsed,
                    expr_clean
                )
            except Exception:
                val_extraido = None

        if (
            val_extraido is None
            and html_csrf_token
            and ("token" in var_lower or "token" in expr_lower)
        ):
            val_extraido = html_csrf_token

        if val_extraido is not None:
            ctx[var_clean] = str(val_extraido)
            logger.info(
                f"[MOTOR EXTRACCIÓN] Variable '{var_clean}' capturada con éxito: "
                f"{str(val_extraido)[:60]}..."
            )

def _extraer_variables_contexto_sql(
    rows: Optional[Any],
    paso: Paso,
    ctx: dict
) -> None:
    ext_map = paso.extraccion_contexto
    if (
        not ext_map
        or not isinstance(ext_map, dict)
        or not rows
        or not isinstance(rows, list)
        or len(rows) == 0
    ):
        return

    primera_fila = rows[0] if isinstance(rows[0], dict) else {}
    for var_destino, col_expr in ext_map.items():
        if not var_destino or not col_expr:
            continue
        var_clean = str(var_destino).replace("\\", "").strip()
        col_clean = str(col_expr).replace("\\", "").strip()
        if not var_clean or not col_clean:
            continue

        val_extraido: Any = None
        if col_clean in primera_fila:
            val_extraido = primera_fila[col_clean]
        else:
            val_extraido = _extraer_path_manual(
                primera_fila,
                col_clean
            )

        if val_extraido is not None:
            ctx[var_clean] = str(val_extraido)
            logger.info(
                f"[MOTOR EXTRACCIÓN SQL] Variable '{var_clean}' capturada desde "
                f"columna/expresión '{col_clean}': {str(val_extraido)[:60]}..."
            )

def _ejecutar_paso_automatico_real(
    db: Session,
    ejecucion: Ejecucion,
    ejec_paso: EjecucionPaso,
    paso: Paso,
    contexto: Optional[dict] = None
) -> None:
    ctx = contexto if contexto is not None else {}
    parametros_snapshot, asserts_snapshot = _generar_snapshots_para_paso(paso)
    ejec_paso.parametros_snapshot = parametros_snapshot
    ejec_paso.asserts_snapshot = asserts_snapshot
    inicio = datetime.now()
    contexto_antes = ctx.copy()

    api = paso.api
    if api is None and paso.api_id:
        api = db.query(Api).filter(Api.id == paso.api_id).first()

    metodo = (
        (api.metodo or "GET").strip().upper()
        if api is not None and api.metodo
        else "GET"
    )

    if api is None:
        pj_temp = paso.parametros_json or {}
        if isinstance(pj_temp, str):
            try:
                pj_temp = json.loads(pj_temp)
            except Exception:
                pj_temp = {}
        custom_url = getattr(paso, "url", None) or (
            pj_temp.get("url")
            if isinstance(pj_temp, dict)
            else None
        )

        if not custom_url:
            err_msg = "ERROR: El paso automático no tiene API ni URL asociada"
            ejec_paso.tipo_resultado = "error_tecnico"
            ejec_paso.valor_obtenido = err_msg
            ejec_paso.request_json = {
                "method": metodo,
                "url": "Sin URL (API no asociada)",
                "payload": {},
                "headers": {},
                "query": {}
            }
            ejec_paso.response_json = {
                "status": "error",
                "error_message": err_msg
            }
            ejec_paso.fecha = datetime.now()
            _notificar_error_tecnico_fallback(
                db,
                ejecucion,
                paso,
                err_msg
            )
            db.commit()
            return

        base = ""
        raw_endp = str(custom_url)
    else:
        raw_api_base = (api.base_url or "").strip()
        if "{{" in raw_api_base:
            base = (reemplazar_variables(raw_api_base, ctx) or raw_api_base).rstrip("/")
        elif raw_api_base:
            base = raw_api_base.rstrip("/")
        elif ctx.get("_entorno_base_url"):
            base = str(ctx["_entorno_base_url"]).rstrip("/")
        elif ctx.get("base_url"):
            base = str(ctx["base_url"]).rstrip("/")
        else:
            base = ""
        raw_endp = (api.endpoint or "").strip()

    proc_endp = reemplazar_variables(raw_endp, ctx) or raw_endp
    if base and proc_endp:
        if not base.endswith("/") and not proc_endp.startswith("/"):
            url = f"{base}/{proc_endp}"
        elif base.endswith("/") and proc_endp.startswith("/"):
            url = f"{base}{proc_endp[1:]}"
        else:
            url = f"{base}{proc_endp}"
    else:
        url = base or proc_endp

    headers_dict: Dict[str, str] = {}
    if api is not None and api.headers_por_defecto:
        try:
            raw_h = api.headers_por_defecto
            parsed_h = json.loads(raw_h) if isinstance(raw_h, str) else raw_h
            if isinstance(parsed_h, dict):
                headers_dict = {
                    str(k): reemplazar_variables(str(v), ctx) or ""
                    for k, v in parsed_h.items()
                }
        except Exception:
            logger.warning("No se pudieron procesar los headers por defecto")

    query_dict: Dict[str, str] = {}
    payload_data: Any = None

    pj = paso.parametros_json or {}
    if isinstance(pj, str):
        try:
            pj = json.loads(pj)
        except Exception:
            pj = {}

    if isinstance(pj, dict):
        p_headers = pj.get("headers", [])
        if isinstance(p_headers, list):
            for item in p_headers:
                if isinstance(item, dict) and item.get("key"):
                    key = str(item["key"]).replace("\\", "").strip()
                    value = reemplazar_variables(
                        str(item.get("value", "")),
                        ctx
                    ) or ""
                    headers_dict[key] = value

        p_query = pj.get("query_params", [])
        if isinstance(p_query, list):
            for item in p_query:
                if isinstance(item, dict) and item.get("key"):
                    key = str(item["key"]).replace("\\", "").strip()
                    value = reemplazar_variables(
                        str(item.get("value", "")),
                        ctx
                    ) or ""
                    query_dict[key] = value

        raw_body = pj.get("body_raw", "")
        if raw_body and isinstance(raw_body, str):
            processed_body = reemplazar_variables(raw_body, ctx) or raw_body
            try:
                payload_data = json.loads(processed_body)
            except Exception:
                payload_data = processed_body

    if payload_data is None and api is not None and api.body_ejemplo:
        try:
            raw_body = api.body_ejemplo
            if isinstance(raw_body, str):
                processed_body = reemplazar_variables(raw_body, ctx) or raw_body
                payload_data = json.loads(processed_body)
            else:
                payload_data = raw_body
        except Exception:
            payload_data = api.body_ejemplo

    httpx_auth: Any = None
    auth_tipo = (
        (api.auth_tipo or "none").lower()
        if api is not None
        else "none"
    )

    if (
        api is not None
        and auth_tipo != "none"
        and api.auth_config
    ):
        try:
            raw_ac = api.auth_config
            auth_config = (
                json.loads(raw_ac)
                if isinstance(raw_ac, str)
                else raw_ac
            )
            if isinstance(auth_config, dict):
                if auth_tipo == "basic":
                    username = reemplazar_variables(
                        str(auth_config.get("username", "")),
                        ctx
                    ) or ""
                    password = reemplazar_variables(
                        str(auth_config.get("password", "")),
                        ctx
                    ) or ""
                    httpx_auth = (username, password)
                elif auth_tipo == "bearer":
                    token = reemplazar_variables(
                        str(auth_config.get("token", "")),
                        ctx
                    ) or ""
                    headers_dict["Authorization"] = f"Bearer {token}"
                elif auth_tipo == "api_key":
                    key_name = str(
                        auth_config.get("key_name", "X-API-Key")
                    )
                    key_value = reemplazar_variables(
                        str(auth_config.get("key_value", "")),
                        ctx
                    ) or ""
                    if str(auth_config.get("in", "header")).lower() == "query":
                        query_dict[key_name] = key_value
                    else:
                        headers_dict[key_name] = key_value
        except Exception:
            logger.warning("No se pudo procesar la autenticación de la API")

    request_info = {
        "method": metodo,
        "url": url,
        "headers": headers_dict,
        "query": query_dict,
        "payload": payload_data
    }
    ejec_paso.request_json = request_info

    try:
        verify_ssl = (
            getattr(api, "verify_ssl", True)
            if api is not None
            else True
        )
        follow_redirects = (
            getattr(api, "follow_redirects", True)
            if api is not None
            else True
        )

        request_kwargs = {
            "headers": headers_dict,
            "params": query_dict,
            "auth": httpx_auth,
            "timeout": getattr(api, "timeout_segundos", 10) or 10
        }
        if payload_data is not None:
            if isinstance(payload_data, (dict, list)):
                request_kwargs["json"] = payload_data
            else:
                request_kwargs["content"] = str(payload_data)

        raw_iters = (pj.get("benchmark_iteraciones") if isinstance(pj, dict) else 1) or 1
        raw_conc = (pj.get("benchmark_concurrencia") if isinstance(pj, dict) else 1) or 1
        try:
            bench_iters = max(1, min(200, int(raw_iters)))
        except Exception:
            bench_iters = 1
        try:
            bench_conc = max(1, min(20, int(raw_conc)))
        except Exception:
            bench_conc = 1

        bot_prof = ctx.get("_bot_profile") if isinstance(ctx.get("_bot_profile"), dict) else {}
        bot_proxy = (bot_prof.get("proxy") or "").strip() or None
        bot_net_key = (bot_prof.get("network_profile") or "sin_limite").strip().lower()
        bot_net_cfg = (
            bot_prof.get("network_config")
            if isinstance(bot_prof.get("network_config"), dict)
            else NETWORK_PROFILES.get(bot_net_key, NETWORK_PROFILES["sin_limite"])
        )
        bot_lat_ms = int(bot_net_cfg.get("latency_ms") or 0)
        client_extra_kwargs: dict[str, Any] = {}
        if bot_proxy:
            client_extra_kwargs["proxy"] = bot_proxy

        if bench_iters > 1:
            from concurrent.futures import ThreadPoolExecutor, as_completed
            import math
            import time

            def _run_single_req(_idx: int):
                t0 = time.perf_counter()
                try:
                    if bot_lat_ms > 0:
                        time.sleep(bot_lat_ms / 1000.0)
                    with httpx.Client(verify=verify_ssl, follow_redirects=follow_redirects, **client_extra_kwargs) as c:
                        r = c.request(metodo, url, **request_kwargs)
                        elapsed = (time.perf_counter() - t0) * 1000.0
                        return {
                            "ok": r.is_success,
                            "status_code": r.status_code,
                            "ms": elapsed,
                            "response": r,
                            "error": None,
                        }
                except Exception as req_ex:
                    elapsed = (time.perf_counter() - t0) * 1000.0
                    return {
                        "ok": False,
                        "status_code": 0,
                        "ms": elapsed,
                        "response": None,
                        "error": str(req_ex),
                    }

            wall_t0 = time.perf_counter()
            samples = []
            with ThreadPoolExecutor(max_workers=bench_conc) as pool:
                futures = [pool.submit(_run_single_req, i) for i in range(bench_iters)]
                for fut in as_completed(futures):
                    samples.append(fut.result())
            total_wall_ms = (time.perf_counter() - wall_t0) * 1000.0

            latencies = sorted([s["ms"] for s in samples])
            exitosas = sum(1 for s in samples if s["ok"])
            fallidas = len(samples) - exitosas
            status_counts: Dict[str, int] = {}
            for s in samples:
                sc_key = str(s["status_code"] or "ERR")
                status_counts[sc_key] = status_counts.get(sc_key, 0) + 1

            def _pct(sorted_vals: list[float], p: float) -> float:
                if not sorted_vals:
                    return 0.0
                idx = max(0, min(len(sorted_vals) - 1, math.ceil((p / 100.0) * len(sorted_vals)) - 1))
                return round(sorted_vals[idx], 2)

            avg_ms = round(sum(latencies) / len(latencies), 2) if latencies else 0.0
            min_ms = round(latencies[0], 2) if latencies else 0.0
            max_ms = round(latencies[-1], 2) if latencies else 0.0
            p50_ms = _pct(latencies, 50)
            p95_ms = _pct(latencies, 95)
            error_rate_pct = round((fallidas / len(samples)) * 100.0, 2) if samples else 0.0
            rps = round(len(samples) / (total_wall_ms / 1000.0), 2) if total_wall_ms > 0 else 0.0

            benchmark_metrics = {
                "iteraciones": bench_iters,
                "concurrencia": bench_conc,
                "exitosas": exitosas,
                "fallidas": fallidas,
                "error_rate_pct": error_rate_pct,
                "min_ms": min_ms,
                "avg_ms": avg_ms,
                "p50_ms": p50_ms,
                "p95_ms": p95_ms,
                "max_ms": max_ms,
                "total_wall_ms": round(total_wall_ms, 2),
                "rps": rps,
                "status_codes": status_counts,
            }

            last_resp_sample = next((s for s in reversed(samples) if s["response"] is not None), None)
            if last_resp_sample is not None:
                response = last_resp_sample["response"]
                res_body_text = response.text
                try:
                    res_json_parsed = response.json()
                except Exception:
                    res_json_parsed = None
                last_status = response.status_code
                last_headers = dict(response.headers)
            else:
                response = None
                res_body_text = samples[-1]["error"] if samples else "Sin respuesta"
                res_json_parsed = None
                last_status = 0
                last_headers = {}

            ejec_paso.duracion_ms = avg_ms
            ejec_paso.valor_obtenido = res_body_text
            ejec_paso.response_json = {
                "status_code": last_status,
                "body": res_body_text,
                "json": res_json_parsed,
                "headers": last_headers,
                "benchmark": benchmark_metrics,
            }
            ejec_paso.tipo_resultado = "ok" if fallidas == 0 else "error"
            ctx["response_time_ms"] = str(avg_ms)
            ctx["benchmark_avg_ms"] = str(avg_ms)
            ctx["benchmark_p95_ms"] = str(p95_ms)
            ctx["benchmark_max_ms"] = str(max_ms)
            ctx["benchmark_error_rate"] = str(error_rate_pct)

            if response is not None:
                _extraer_variables_contexto(
                    response,
                    res_body_text,
                    res_json_parsed,
                    paso,
                    ctx
                )
            _evaluar_asserts(
                ejec_paso,
                paso,
                ctx,
                db=db
            )
        else:
            if bot_lat_ms > 0:
                import time as _time
                _time.sleep(bot_lat_ms / 1000.0)
            with httpx.Client(
                verify=verify_ssl,
                follow_redirects=follow_redirects,
                **client_extra_kwargs,
            ) as client:
                response = client.request(
                    metodo,
                    url,
                    **request_kwargs
                )
                ejec_paso.duracion_ms = round((datetime.now() - inicio).total_seconds() * 1000.0, 2)
                ctx["response_time_ms"] = str(ejec_paso.duracion_ms)
                res_body_text = response.text
                try:
                    res_json_parsed = response.json()
                except Exception:
                    res_json_parsed = None

                ejec_paso.valor_obtenido = res_body_text
                ejec_paso.response_json = {
                    "status_code": response.status_code,
                    "body": res_body_text,
                    "json": res_json_parsed,
                    "headers": dict(response.headers)
                }
                ejec_paso.tipo_resultado = (
                    "ok"
                    if response.is_success
                    else "error"
                )
                _extraer_variables_contexto(
                    response,
                    res_body_text,
                    res_json_parsed,
                    paso,
                    ctx
                )
                _evaluar_asserts(
                    ejec_paso,
                    paso,
                    ctx,
                    db=db
                )
    except Exception as ex:
        err_msg = f"Error HTTP/Red: {str(ex)}"
        ejec_paso.tipo_resultado = "error_tecnico"
        ejec_paso.valor_obtenido = err_msg
        err_list: List[str] = list(
            getattr(ejec_paso, "errores_json", None) or []
        )
        err_list.append(f"Error de conexión: {str(ex)}")
        ejec_paso.errores_json = err_list
        ejec_paso.request_json = request_info
        ejec_paso.response_json = {
            "status": "error",
            "error_message": str(ex)
        }
        _notificar_error_tecnico_fallback(
            db,
            ejecucion,
            paso,
            err_msg
        )

    fin = datetime.now()
    if not ejec_paso.duracion_ms:
        ejec_paso.duracion_ms = round((fin - inicio).total_seconds() * 1000.0, 2)
    ejec_paso.fecha = fin
    ejec_paso.auditoria_json = {
        "fecha_inicio": inicio.isoformat(),
        "fecha_fin": fin.isoformat(),
        "duracion_ms": ejec_paso.duracion_ms,
        "tipo_ejecucion": "automatico_real",
        "request": ejec_paso.request_json,
        "response": ejec_paso.response_json,
        "asserts_evaluados": ejec_paso.asserts_snapshot,
        "errores": ejec_paso.errores_json,
        "contexto_antes": contexto_antes,
        "contexto_despues": ctx.copy(),
        "resultado": ejec_paso.tipo_resultado
    }
    db.commit()
    db.refresh(ejec_paso)

def _ejecutar_paso_automatico_simulado(
    db: Session,
    ejecucion: Ejecucion,
    ejec_paso: EjecucionPaso,
    paso: Paso,
    contexto: Optional[dict] = None
) -> None:
    ctx = contexto if contexto is not None else {}
    parametros_snapshot, asserts_snapshot = _generar_snapshots_para_paso(paso)
    ejec_paso.parametros_snapshot = parametros_snapshot
    ejec_paso.asserts_snapshot = asserts_snapshot
    inicio = datetime.now()
    mock_response = {
        "status_code": 200,
        "status": "ok",
        "simulado": True
    }
    ejec_paso.request_json = {"simulado": True}
    ejec_paso.response_json = mock_response
    ejec_paso.valor_obtenido = json.dumps(
        mock_response,
        ensure_ascii=False
    )
    ejec_paso.tipo_resultado = "simulado"
    _evaluar_asserts(
        ejec_paso,
        paso,
        ctx,
        db=db
    )
    fin = datetime.now()
    if not ejec_paso.duracion_ms:
        ejec_paso.duracion_ms = round((fin - inicio).total_seconds() * 1000.0, 2)
    ejec_paso.fecha = fin
    db.commit()
    db.refresh(ejec_paso)

def _ejecutar_paso_sql(
    db: Session,
    ejecucion: Ejecucion,
    ejec_paso: EjecucionPaso,
    paso: Paso,
    contexto: Optional[dict] = None
) -> None:
    ctx = contexto if contexto is not None else {}
    parametros_snapshot, asserts_snapshot = _generar_snapshots_para_paso(paso)
    ejec_paso.parametros_snapshot = parametros_snapshot
    ejec_paso.asserts_snapshot = asserts_snapshot
    inicio = datetime.now()
    parametros_json = paso.parametros_json or {}
    if isinstance(parametros_json, str):
        try:
            parametros_json = json.loads(parametros_json)
        except Exception:
            parametros_json = {}
    if not isinstance(parametros_json, dict):
        parametros_json = {}

    host = parametros_json.get("db_host") or "127.0.0.1"
    port = parametros_json.get("db_port") or "5432"
    dbname = parametros_json.get("db_name") or ""
    user = parametros_json.get("db_user") or ""
    password = parametros_json.get("db_password") or ""

    query = reemplazar_variables(
        paso.codigo_fuente or "",
        ctx
    ) or ""
    if not query.strip():
        err_msg = "Error: Sentencia SQL vacía"
        ejec_paso.tipo_resultado = "error_tecnico"
        ejec_paso.valor_obtenido = err_msg
        ejec_paso.fecha = datetime.now()
        _notificar_error_tecnico_fallback(
            db,
            ejecucion,
            paso,
            err_msg
        )
        db.commit()
        return

    engine = None
    try:
        from sqlalchemy.engine import URL as SA_URL
        if user and dbname:
            db_url = SA_URL.create(
                "postgresql+psycopg2",
                username=str(user).strip(),
                password=str(password),
                host=str(host).strip(),
                port=int(str(port).strip() or 5432),
                database=str(dbname).strip(),
            )
        else:
            db_url = os.getenv(
                "DATABASE_URL",
                "postgresql+psycopg2://tt_admin:Tool123$@10.1.17.203:5432/testing_tool_db"
            )
        sql_explain_enabled = str(parametros_json.get("sql_explain_analyze", False)).lower() in ("true", "1", "yes", "si")
        explain_summary = None
        rows_list = []

        engine = create_engine(db_url)
        with engine.connect() as conn:
            resultado = conn.execute(text(query))
            if resultado.returns_rows:
                rows = resultado.fetchall()
                keys = resultado.keys()
                rows_list = json.loads(
                    json.dumps([dict(zip(keys, row)) for row in rows], default=str)
                )
                response_data = {
                    "rows": rows_list,
                    "count": len(rows_list)
                }
            else:
                response_data = {
                    "rowcount": resultado.rowcount
                }

            # Asistente EXPLAIN ANALYZE (PostgreSQL) para consultas de lectura (SELECT / WITH)
            q_clean = query.strip().rstrip(";").strip()
            if sql_explain_enabled and re.match(r"^(SELECT|WITH)\b", q_clean, re.IGNORECASE):
                try:
                    exp_res = conn.execute(text(f"EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) {q_clean}"))
                    raw_plan = exp_res.scalar()
                    if isinstance(raw_plan, str):
                        raw_plan = json.loads(raw_plan)
                    if isinstance(raw_plan, list) and len(raw_plan) > 0:
                        root_obj = raw_plan[0]
                        seq_tables: list[str] = []
                        index_used: list[str] = []
                        total_hit = 0
                        total_read = 0

                        def _walk_plan(node: dict):
                            nonlocal total_hit, total_read
                            if not isinstance(node, dict):
                                return
                            ntype = node.get("Node Type", "")
                            rel = node.get("Relation Name")
                            idx_name = node.get("Index Name")
                            if ntype == "Seq Scan" and rel and rel not in seq_tables:
                                seq_tables.append(rel)
                            if idx_name and idx_name not in index_used:
                                index_used.append(idx_name)
                            total_hit += int(node.get("Shared Hit Blocks") or 0)
                            total_read += int(node.get("Shared Read Blocks") or 0)
                            for child in node.get("Plans") or []:
                                _walk_plan(child)

                        plan_root = root_obj.get("Plan") or {}
                        _walk_plan(plan_root)
                        exec_ms = round(float(root_obj.get("Execution Time") or 0.0), 3)
                        plan_ms = round(float(root_obj.get("Planning Time") or 0.0), 3)
                        has_seq = len(seq_tables) > 0
                        diag = (
                            f"ALERTA: Sequential Scan detectado en tabla(s): {', '.join(seq_tables)}"
                            if has_seq
                            else (
                                f"OK: Consulta respaldada por índice(s): {', '.join(index_used)}"
                                if index_used
                                else "OK: Sin Sequential Scan detectado"
                            )
                        )
                        explain_summary = {
                            "execution_time_ms": exec_ms,
                            "planning_time_ms": plan_ms,
                            "has_seq_scan": has_seq,
                            "seq_scan_tables": seq_tables,
                            "index_scans": index_used,
                            "actual_rows": plan_root.get("Actual Rows"),
                            "shared_hit_blocks": total_hit,
                            "shared_read_blocks": total_read,
                            "diagnostico": diag,
                        }
                        response_data["explain_analyze"] = explain_summary
                        ctx["sql_execution_time_ms"] = str(exec_ms)
                        ctx["sql_has_seq_scan"] = str(has_seq).lower()
                except Exception as exp_ex:
                    response_data["explain_analyze"] = {
                        "error": f"No se pudo ejecutar EXPLAIN ANALYZE: {str(exp_ex)}"
                    }

        ejec_paso.duracion_ms = (
            explain_summary["execution_time_ms"]
            if explain_summary and "execution_time_ms" in explain_summary
            else round((datetime.now() - inicio).total_seconds() * 1000.0, 2)
        )
        ctx["response_time_ms"] = str(ejec_paso.duracion_ms)

        ejec_paso.request_json = {
            "sql": query,
            "host": host,
            "db": dbname,
            "explain_analyze": sql_explain_enabled,
        }
        ejec_paso.response_json = response_data
        ejec_paso.valor_obtenido = json.dumps(
            response_data,
            ensure_ascii=False,
            default=str
        )
        ejec_paso.tipo_resultado = "ok"
        _extraer_variables_contexto_sql(
            rows_list,
            paso,
            ctx
        )
        _evaluar_asserts(
            ejec_paso,
            paso,
            ctx,
            db=db
        )
    except Exception as ex:
        err_msg = f"Error SQL: {str(ex)}"
        ejec_paso.tipo_resultado = "error_tecnico"
        ejec_paso.valor_obtenido = err_msg
        err_list: List[str] = list(
            getattr(ejec_paso, "errores_json", None) or []
        )
        err_list.append(str(ex))
        ejec_paso.errores_json = err_list
        ejec_paso.response_json = {
            "error": str(ex)
        }
        _notificar_error_tecnico_fallback(
            db,
            ejecucion,
            paso,
            err_msg
        )
    finally:
        if engine is not None:
            engine.dispose()

    fin = datetime.now()
    if not ejec_paso.duracion_ms:
        ejec_paso.duracion_ms = round((fin - inicio).total_seconds() * 1000.0, 2)
    ejec_paso.fecha = fin
    db.commit()
    db.refresh(ejec_paso)

def _ejecutar_paso_script(
    db: Session,
    ejecucion: Ejecucion,
    ejec_paso: EjecucionPaso,
    paso: Paso,
    contexto: Optional[dict] = None
) -> None:
    ctx = contexto if contexto is not None else {}
    parametros_snapshot, asserts_snapshot = _generar_snapshots_para_paso(paso)
    ejec_paso.parametros_snapshot = parametros_snapshot
    ejec_paso.asserts_snapshot = asserts_snapshot
    inicio = datetime.now()

    raw_script = (paso.codigo_fuente or "").strip()
    script_final = reemplazar_variables(raw_script, ctx) or raw_script

    ejec_paso.request_json = {
        "naturaleza": "script",
        "script": script_final,
        "contexto_entrada": dict(ctx)
    }

    if not script_final:
        err_msg = "ERROR: El paso de tipo Script no tiene código fuente Python definido."
        ejec_paso.tipo_resultado = "error_tecnico"
        ejec_paso.valor_obtenido = err_msg
        ejec_paso.errores_json = [err_msg]
        ejec_paso.response_json = {"status": "error", "error": err_msg}
        ejec_paso.fecha = datetime.now()
        _notificar_error_tecnico_fallback(db, ejecucion, paso, err_msg)
        db.commit()
        return

    stdout_buffer = io.StringIO()
    local_env: Dict[str, Any] = {
        "contexto": ctx,
        "ctx": ctx,
        "resultado": None,
    }
    try:
        with contextlib.redirect_stdout(stdout_buffer):
            exec(script_final, {"__builtins__": __builtins__}, local_env)
        stdout_text = stdout_buffer.getvalue()
        res_val = local_env.get("resultado")

        ext_map = paso.extraccion_contexto
        if isinstance(ext_map, dict):
            for var_dest, expr_key in ext_map.items():
                if var_dest and expr_key:
                    k_clean = str(var_dest).strip()
                    e_clean = str(expr_key).strip()
                    if isinstance(res_val, dict) and e_clean in res_val:
                        ctx[k_clean] = res_val[e_clean]
                    elif e_clean in local_env:
                        ctx[k_clean] = local_env[e_clean]

        safe_res_val = (
            json.loads(json.dumps(res_val, default=str))
            if res_val is not None
            else None
        )
        resumen_salida = (
            stdout_text.strip()
            or (json.dumps(safe_res_val, ensure_ascii=False) if safe_res_val is not None else "")
            or "Script Python ejecutado exitosamente."
        )
        ejec_paso.valor_obtenido = resumen_salida
        resp_script = {
            "status_code": 200,
            "status": "ok",
            "stdout": stdout_text,
            "resultado": safe_res_val,
            "body": safe_res_val if safe_res_val is not None else stdout_text,
        }
        if isinstance(safe_res_val, (dict, list)):
            resp_script["json"] = safe_res_val
        ejec_paso.response_json = resp_script
        ejec_paso.tipo_resultado = "ok"
        _evaluar_asserts(ejec_paso, paso, ctx, db=db)
    except AssertionError as a_ex:
        err_msg = f"Fallo de aserción en Script Python: {str(a_ex) or 'assert False'}"
        ejec_paso.tipo_resultado = "fallo_assert"
        ejec_paso.valor_obtenido = err_msg
        err_list: List[str] = list(getattr(ejec_paso, "errores_json", None) or [])
        err_list.append(err_msg)
        ejec_paso.errores_json = err_list
        ejec_paso.response_json = {
            "status": "fallo_assert",
            "stdout": stdout_buffer.getvalue(),
            "error": err_msg,
        }
    except Exception as ex:
        err_msg = f"Error en Script Python: {str(ex)}"
        ejec_paso.tipo_resultado = "error_tecnico"
        ejec_paso.valor_obtenido = err_msg
        err_list2: List[str] = list(getattr(ejec_paso, "errores_json", None) or [])
        err_list2.append(str(ex))
        ejec_paso.errores_json = err_list2
        ejec_paso.response_json = {
            "status": "error",
            "stdout": stdout_buffer.getvalue(),
            "error": str(ex),
        }
        _notificar_error_tecnico_fallback(db, ejecucion, paso, err_msg)

    fin = datetime.now()
    if not ejec_paso.duracion_ms:
        ejec_paso.duracion_ms = round((fin - inicio).total_seconds() * 1000.0, 2)
    ejec_paso.fecha = fin
    db.commit()
    db.refresh(ejec_paso)


def _ejecutar_paso_ui_playwright(
    db: Session,
    ejecucion: Ejecucion,
    ejec_paso: EjecucionPaso,
    paso: Paso,
    contexto: Optional[dict] = None
) -> None:
    """
    Etapa 2: Automatización de UI real con Playwright (Chromium headless).
    Simula escritura lenta/rápida (debounce), cuenta peticiones XHR/Fetch reales,
    valida consistencia del DOM final y adjunta captura de pantalla automática.
    """
    from concurrent.futures import ThreadPoolExecutor
    from pathlib import Path
    import math
    import time
    import uuid
    from models.ejecucion_paso_evidencia import EjecucionPasoEvidencia

    ctx = contexto if contexto is not None else {}
    parametros_snapshot, asserts_snapshot = _generar_snapshots_para_paso(paso)
    ejec_paso.parametros_snapshot = parametros_snapshot
    ejec_paso.asserts_snapshot = asserts_snapshot
    inicio = datetime.now()

    parametros_json = paso.parametros_json or {}
    if isinstance(parametros_json, str):
        try:
            parametros_json = json.loads(parametros_json)
        except Exception:
            parametros_json = {}
    if not isinstance(parametros_json, dict):
        parametros_json = {}

    raw_url = parametros_json.get("ui_url") or getattr(paso, "url", None) or ctx.get("base_url") or ""
    ui_url = (reemplazar_variables(str(raw_url), ctx) or "").strip()
    network_filter = (reemplazar_variables(str(parametros_json.get("ui_network_filter") or ""), ctx) or "").strip()
    try:
        timeout_ms = max(2000, min(60000, int(parametros_json.get("ui_timeout_ms") or 15000)))
    except Exception:
        timeout_ms = 15000
    capturar_pantalla = str(parametros_json.get("ui_capturar_pantalla", True)).lower() not in ("false", "0", "no")
    raw_acciones = parametros_json.get("ui_acciones") or []
    if not isinstance(raw_acciones, list):
        raw_acciones = []

    acciones_resueltas = []
    for act in raw_acciones:
        if not isinstance(act, dict):
            continue
        acciones_resueltas.append({
            "tipo": str(act.get("tipo") or "").strip().lower(),
            "selector": reemplazar_variables(str(act.get("selector") or ""), ctx) or "",
            "valor": reemplazar_variables(str(act.get("valor") or ""), ctx) or "",
            "delay_ms": int(act.get("delay_ms") or 0),
        })

    ejec_paso.request_json = {
        "naturaleza": "ui_playwright",
        "url": ui_url,
        "network_filter": network_filter,
        "timeout_ms": timeout_ms,
        "acciones": acciones_resueltas,
    }

    if not ui_url and not any(a["tipo"] == "goto" and a["valor"] for a in acciones_resueltas):
        err_msg = "Error UI Playwright: Debe indicar una URL inicial o una acción 'goto'."
        ejec_paso.tipo_resultado = "error_tecnico"
        ejec_paso.valor_obtenido = err_msg
        ejec_paso.errores_json = [err_msg]
        ejec_paso.response_json = {"status": "error", "error": err_msg}
        ejec_paso.fecha = datetime.now()
        db.commit()
        return

    def _run_playwright_sync() -> dict:
        try:
            from playwright.sync_api import sync_playwright
        except ImportError:
            raise RuntimeError(
                "Playwright no está instalado en el entorno Python del backend. "
                "Ejecute: pip install playwright && playwright install chromium"
            )

        network_records: list[dict] = []
        req_timings: dict[int, float] = {}
        console_errors: list[str] = []
        screenshot_bytes: Optional[bytes] = None

        bot_prof = ctx.get("_bot_profile") if isinstance(ctx.get("_bot_profile"), dict) else {}
        net_key = (bot_prof.get("network_profile") or parametros_json.get("ui_network_profile") or "sin_limite").strip().lower()
        geo_key = (bot_prof.get("geo_preset") or parametros_json.get("ui_geo_preset") or "").strip().lower()
        dev_key = (bot_prof.get("device") or parametros_json.get("ui_device") or "desktop").strip().lower()
        proxy_url = (bot_prof.get("proxy") or parametros_json.get("ui_proxy") or "").strip() or None

        net_cfg = (
            bot_prof.get("network_config")
            if isinstance(bot_prof.get("network_config"), dict)
            else NETWORK_PROFILES.get(net_key, NETWORK_PROFILES["sin_limite"])
        )
        geo_cfg = (
            bot_prof.get("geo_config")
            if isinstance(bot_prof.get("geo_config"), dict)
            else (GEO_PRESETS.get(geo_key) if geo_key else None)
        )
        dev_cfg = (
            bot_prof.get("device_config")
            if isinstance(bot_prof.get("device_config"), dict)
            else DEVICE_PRESETS.get(dev_key, DEVICE_PRESETS["desktop"])
        )

        with sync_playwright() as pw:
            launch_kwargs: dict[str, Any] = {"headless": True}
            if proxy_url:
                launch_kwargs["proxy"] = {"server": proxy_url}
            browser = pw.chromium.launch(**launch_kwargs)

            ctx_kwargs: dict[str, Any] = {
                "viewport": dev_cfg["viewport"],
                "ignore_https_errors": True,
            }
            if dev_cfg.get("user_agent"):
                ctx_kwargs["user_agent"] = dev_cfg["user_agent"]
            if dev_cfg.get("is_mobile"):
                ctx_kwargs["is_mobile"] = True
                ctx_kwargs["has_touch"] = True
            if geo_cfg:
                ctx_kwargs["geolocation"] = {
                    "latitude": geo_cfg["latitude"],
                    "longitude": geo_cfg["longitude"],
                }
                ctx_kwargs["permissions"] = ["geolocation"]
                ctx_kwargs["timezone_id"] = geo_cfg["timezone"]
                ctx_kwargs["locale"] = geo_cfg["locale"]

            b_ctx = browser.new_context(**ctx_kwargs)
            page = b_ctx.new_page()
            page.set_default_timeout(timeout_ms)

            # Emulación de condiciones de red real vía Chrome DevTools Protocol (CDP)
            if net_cfg.get("download_kbps", -1) > 0 or net_cfg.get("latency_ms", 0) > 0:
                try:
                    cdp = b_ctx.new_cdp_session(page)
                    cdp.send("Network.enable")
                    dl_bps = int((net_cfg["download_kbps"] * 1024) / 8) if net_cfg["download_kbps"] > 0 else -1
                    ul_bps = int((net_cfg["upload_kbps"] * 1024) / 8) if net_cfg["upload_kbps"] > 0 else -1
                    cdp.send("Network.emulateNetworkConditions", {
                        "offline": False,
                        "latency": int(net_cfg["latency_ms"]),
                        "downloadThroughput": dl_bps,
                        "uploadThroughput": ul_bps,
                    })
                except Exception as cdp_ex:
                    logger.warning(f"[PLAYWRIGHT CDP] No se pudo emular red {net_key}: {cdp_ex}")

            def _matches_filter(req) -> bool:
                if req.resource_type not in ("xhr", "fetch"):
                    return False
                if network_filter:
                    return network_filter.lower() in req.url.lower()
                return True

            def _on_request(req):
                if _matches_filter(req):
                    req_timings[id(req)] = time.perf_counter()

            def _on_response(res):
                req = res.request
                if _matches_filter(req):
                    t0 = req_timings.pop(id(req), None)
                    elapsed_ms = round((time.perf_counter() - t0) * 1000.0, 2) if t0 else 0.0
                    network_records.append({
                        "method": req.method,
                        "url": req.url,
                        "status": res.status,
                        "ms": elapsed_ms,
                    })

            def _on_request_failed(req):
                if _matches_filter(req):
                    t0 = req_timings.pop(id(req), None)
                    elapsed_ms = round((time.perf_counter() - t0) * 1000.0, 2) if t0 else 0.0
                    network_records.append({
                        "method": req.method,
                        "url": req.url,
                        "status": 0,
                        "ms": elapsed_ms,
                        "error": str(req.failure or "failed"),
                    })

            def _on_console(msg):
                if msg.type == "error":
                    console_errors.append(msg.text[:300])

            page.on("request", _on_request)
            page.on("response", _on_response)
            page.on("requestfailed", _on_request_failed)
            page.on("console", _on_console)

            if ui_url:
                page.goto(ui_url, wait_until="domcontentloaded", timeout=timeout_ms)

            acciones_ok = 0
            for act in acciones_resueltas:
                atipo = act["tipo"]
                sel = act["selector"]
                val = act["valor"]
                delay = max(0, min(2000, int(act.get("delay_ms") or 0)))

                if atipo == "goto" and val:
                    page.goto(val, wait_until="domcontentloaded", timeout=timeout_ms)
                elif atipo == "fill" and sel:
                    page.locator(sel).first.fill(val)
                elif atipo == "type" and sel:
                    loc = page.locator(sel).first
                    loc.click()
                    loc.press_sequentially(val, delay=delay)
                elif atipo == "clear" and sel:
                    page.locator(sel).first.fill("")
                elif atipo == "click" and sel:
                    page.locator(sel).first.click()
                elif atipo == "press" and sel:
                    page.locator(sel).first.press(val or "Enter")
                elif atipo == "wait_ms":
                    ms_wait = max(50, min(15000, int(val or 500)))
                    page.wait_for_timeout(ms_wait)
                elif atipo == "wait_selector" and sel:
                    page.locator(sel).first.wait_for(state="visible", timeout=timeout_ms)
                elif atipo == "reset_network_counter":
                    network_records.clear()
                    req_timings.clear()
                elif atipo == "assert_text" and sel:
                    txt = page.locator(sel).first.inner_text()
                    if val and val.lower() not in txt.lower():
                        raise AssertionError(
                            f"Texto esperado '{val}' no encontrado en selector '{sel}'. Obtenido: '{txt[:200]}'"
                        )
                acciones_ok += 1

            page.wait_for_timeout(300)
            final_url = page.url
            page_title = page.title()
            try:
                dom_text = page.locator("body").inner_text()[:4000]
            except Exception:
                dom_text = ""

            if capturar_pantalla:
                try:
                    screenshot_bytes = page.screenshot(full_page=False)
                except Exception:
                    screenshot_bytes = None

            b_ctx.close()
            browser.close()

        latencies = sorted([r["ms"] for r in network_records if r.get("ms") is not None])
        net_errors = sum(1 for r in network_records if (r.get("status") or 0) == 0 or (r.get("status") or 0) >= 400)

        def _pct(vals: list[float], p: float) -> float:
            if not vals:
                return 0.0
            idx = max(0, min(len(vals) - 1, math.ceil((p / 100.0) * len(vals)) - 1))
            return round(vals[idx], 2)

        avg_ms = round(sum(latencies) / len(latencies), 2) if latencies else 0.0
        max_ms = round(latencies[-1], 2) if latencies else 0.0
        p95_ms = _pct(latencies, 95)

        return {
            "final_url": final_url,
            "page_title": page_title,
            "dom_text": dom_text,
            "screenshot_bytes": screenshot_bytes,
            "ui_metrics": {
                "acciones_ejecutadas": acciones_ok,
                "network_requests_count": len(network_records),
                "network_filter": network_filter or "(todas XHR/Fetch)",
                "network_avg_ms": avg_ms,
                "network_p95_ms": p95_ms,
                "network_max_ms": max_ms,
                "network_errors": net_errors,
                "console_errors": console_errors[:10],
                "requests_detalle": network_records[:30],
            },
        }

    try:
        with ThreadPoolExecutor(max_workers=1) as pool:
            pw_result = pool.submit(_run_playwright_sync).result()

        evidencia_url = None
        if pw_result.get("screenshot_bytes"):
            from services.evidence_storage import evidence_storage
            fname = f"playwright_ej{ejecucion.id}_p{paso.id}_{uuid.uuid4().hex[:8]}.png"
            relative_path, _unique_filename, tamano_bytes = evidence_storage.save_evidence(
                file_bytes=pw_result["screenshot_bytes"],
                ejecucion_id=ejecucion.id,
                original_filename=fname,
                mime_type="image/png",
            )
            evidencia_url = relative_path
            ev = EjecucionPasoEvidencia(
                ejecucion_paso_id=ejec_paso.id,
                archivo_path=relative_path,
                nombre_original=fname,
                mime_type="image/png",
                tamano_bytes=tamano_bytes,
                contenido_bytes=pw_result["screenshot_bytes"],
            )
            db.add(ev)

        ui_metrics = pw_result["ui_metrics"]
        dom_text = pw_result["dom_text"]
        ejec_paso.duracion_ms = round((datetime.now() - inicio).total_seconds() * 1000.0, 2)

        response_payload = {
            "status_code": 200,
            "final_url": pw_result["final_url"],
            "page_title": pw_result["page_title"],
            "ui_metrics": ui_metrics,
            "body": dom_text,
            "evidencia_archivo": evidencia_url,
        }
        ejec_paso.response_json = response_payload
        ejec_paso.valor_obtenido = (
            f"UI Playwright OK ({ui_metrics['network_requests_count']} reqs, "
            f"avg {ui_metrics['network_avg_ms']} ms, p95 {ui_metrics['network_p95_ms']} ms)"
        )
        ejec_paso.tipo_resultado = "ok"

        ctx["ui_network_requests"] = str(ui_metrics["network_requests_count"])
        ctx["ui_network_avg_ms"] = str(ui_metrics["network_avg_ms"])
        ctx["ui_network_p95_ms"] = str(ui_metrics["network_p95_ms"])
        ctx["ui_final_url"] = pw_result["final_url"]
        ctx["response_time_ms"] = str(ui_metrics["network_avg_ms"] or ejec_paso.duracion_ms)

        _evaluar_asserts(ejec_paso, paso, ctx, db=db)
    except AssertionError as a_ex:
        err_msg = f"Fallo de validación UI Playwright: {str(a_ex)}"
        ejec_paso.tipo_resultado = "fallo_assert"
        ejec_paso.valor_obtenido = err_msg
        err_list: List[str] = list(getattr(ejec_paso, "errores_json", None) or [])
        err_list.append(err_msg)
        ejec_paso.errores_json = err_list
        ejec_paso.response_json = {"status": "fail", "error": err_msg}
    except Exception as ex:
        err_msg = f"Error UI Playwright: {str(ex)}"
        ejec_paso.tipo_resultado = "error_tecnico"
        ejec_paso.valor_obtenido = err_msg
        err_list: List[str] = list(getattr(ejec_paso, "errores_json", None) or [])
        err_list.append(err_msg)
        ejec_paso.errores_json = err_list
        ejec_paso.response_json = {"status": "error", "error": err_msg}
        _notificar_error_tecnico_fallback(db, ejecucion, paso, err_msg)

    fin = datetime.now()
    if not ejec_paso.duracion_ms:
        ejec_paso.duracion_ms = round((fin - inicio).total_seconds() * 1000.0, 2)
    ejec_paso.fecha = fin
    db.commit()
    db.refresh(ejec_paso)

def _actualizar_estado_ejecucion(
    db: Session,
    ejecucion: Ejecucion
) -> None:
    pasos_ejecutados = ejecucion.pasos or []
    totales = len(pasos_ejecutados)
    exitosos = sum(
        1
        for ep in pasos_ejecutados
        if ep.tipo_resultado in ("ok", "simulado", "manual_ok")
    )
    hay_fallo = any(
        ep.tipo_resultado
        in ("error", "error_tecnico", "fallo_assert", "manual_error")
        for ep in pasos_ejecutados
    )
    hay_pendiente = any(
        ep.tipo_resultado in (None, "pendiente")
        for ep in pasos_ejecutados
    )

    porcentaje_real = (
        round((exitosos / totales) * 100.0, 2)
        if totales > 0
        else 0.0
    )
    ejecucion.porcentaje_aceptacion = porcentaje_real

    caso = (
        db.query(CasoPrueba)
        .filter(CasoPrueba.id == ejecucion.caso_id)
        .first()
    )
    porcentaje_requerido = (
        caso.porcentaje_aceptacion
        if caso is not None
        and caso.porcentaje_aceptacion is not None
        else 100.0
    )

    if hay_pendiente:
        ejecucion.estado = "en_progreso"
        ejecucion.resultado_global = "pendiente"
    else:
        ejecucion.estado = "finalizado"
        if not ejecucion.fecha_fin:
            ejecucion.fecha_fin = datetime.now()
        if hay_fallo or porcentaje_real < porcentaje_requerido:
            ejecucion.resultado_global = "error"
        else:
            ejecucion.resultado_global = "ok"

    dt_inicio = ejecucion.fecha_inicio
    dt_fin = ejecucion.fecha_fin
    if dt_inicio is not None and dt_fin is not None:
        ejecucion.duracion_ms = int(
            (dt_fin - dt_inicio).total_seconds() * 1000
        )

    db.commit()

def _get_ejecucion_or_404(
    db: Session,
    ejecucion_id: int
) -> Ejecucion:
    ejecucion: Optional[Ejecucion] = (
        db.query(Ejecucion)
        .filter(Ejecucion.id == ejecucion_id)
        .first()
    )
    if ejecucion is None:
        raise HTTPException(
            status_code=404,
            detail="Ejecución no encontrada"
        )
    return ejecucion

def registrar_paso_manual(
    db: Session,
    ejecucion_id: int,
    paso_id: int,
    estado: str,
    resultado_texto: str | None = None
) -> EjecucionPaso:
    ejecucion = _get_ejecucion_or_404(
        db,
        ejecucion_id
    )
    ejec_paso_resultado: Optional[EjecucionPaso] = (
        db.query(EjecucionPaso)
        .filter(
            EjecucionPaso.ejecucion_id == ejecucion_id,
            EjecucionPaso.paso_id == paso_id
        )
        .first()
    )

    if ejec_paso_resultado is None:
        raise HTTPException(
            status_code=404,
            detail="Paso no encontrado en esta ejecución"
        )

    ejec_paso: EjecucionPaso = ejec_paso_resultado

    estado_normalizado = (estado or "").lower().strip()

    if estado_normalizado in (
        "ok",
        "manual_ok",
        "exitoso",
        "success",
        "true"
    ):
        ejec_paso.tipo_resultado = "manual_ok"
    elif estado_normalizado in (
        "error",
        "manual_error",
        "fallo",
        "failed",
        "false"
    ):
        ejec_paso.tipo_resultado = "manual_error"
    else:
        ejec_paso.tipo_resultado = "error_tecnico"

    ejec_paso.valor_obtenido = (
        resultado_texto
        or f"Resultado manual: {estado_normalizado}"
    )
    ejec_paso.fecha = datetime.now()
    db.commit()
    db.refresh(ejec_paso)
    db.refresh(ejecucion)

    # Recalcular porcentaje y estado global de la ejecución.
    _actualizar_estado_ejecucion(
        db,
        ejecucion
    )
    db.refresh(ejec_paso)
    return ejec_paso

def _get_siguiente_paso_pendiente(
    db: Session,
    ejecucion: Ejecucion
) -> Optional[Tuple[EjecucionPaso, Paso]]:
    pasos_db: List[Paso] = (
        db.query(Paso)
        .filter(Paso.caso_id == ejecucion.caso_id)
        .order_by(Paso.orden.asc())
        .all()
    )

    for paso in pasos_db:
        ejec_paso_resultado: Optional[EjecucionPaso] = (
            db.query(EjecucionPaso)
            .filter(
                EjecucionPaso.ejecucion_id == ejecucion.id,
                EjecucionPaso.paso_id == paso.id
            )
            .first()
        )

        if ejec_paso_resultado is None:
            ejec_paso = EjecucionPaso(
                ejecucion_id=ejecucion.id,
                paso_id=paso.id,
                tipo_resultado="pendiente"
            )
            db.add(ejec_paso)
            db.commit()
            db.refresh(ejec_paso)
        else:
            ejec_paso = ejec_paso_resultado

        if ejec_paso.tipo_resultado in (None, "pendiente"):
            return ejec_paso, paso

    return None

def ejecutar_ejecucion(
    db: Session,
    ejecucion_id: int
) -> Ejecucion:
    ejecucion = _get_ejecucion_or_404(
        db,
        ejecucion_id
    )
    ejecucion.estado = "en_progreso"
    if not ejecucion.fecha_inicio:
        ejecucion.fecha_inicio = datetime.now()
    db.commit()

    contexto = dict(ejecucion.contexto or {})

    # Etapa 3: Capturar muestra inicial de telemetría (CPU / RAM / PostgreSQL)
    from services.telemetria_service import (
        capturar_muestra_sistema,
        consolidar_telemetria,
        calcular_resumen_rendimiento_ejecucion,
    )
    muestra_tel_inicio = capturar_muestra_sistema(db)

    pasos_db: List[Paso] = (
        db.query(Paso)
        .filter(Paso.caso_id == ejecucion.caso_id)
        .order_by(Paso.orden.asc())
        .all()
    )

    # Asegurar que todos los pasos tengan su EjecucionPaso.
    for paso in pasos_db:
        ejec_paso_existente: Optional[EjecucionPaso] = (
            db.query(EjecucionPaso)
            .filter(
                EjecucionPaso.ejecucion_id == ejecucion.id,
                EjecucionPaso.paso_id == paso.id
            )
            .first()
        )

        if ejec_paso_existente is None:
            nuevo_ejec_paso = EjecucionPaso(
                ejecucion_id=ejecucion.id,
                paso_id=paso.id,
                tipo_resultado="pendiente"
            )
            db.add(nuevo_ejec_paso)
            db.commit()

    # Recorrer los pasos secuencialmente.
    for paso in pasos_db:
        ejec_paso_resultado: Optional[EjecucionPaso] = (
            db.query(EjecucionPaso)
            .filter(
                EjecucionPaso.ejecucion_id == ejecucion.id,
                EjecucionPaso.paso_id == paso.id
            )
            .first()
        )

        if ejec_paso_resultado is None:
            logger.error(
                "No se encontró EjecucionPaso para ejecución %s y paso %s",
                ejecucion.id,
                paso.id
            )
            raise HTTPException(
                status_code=500,
                detail=(
                    "No se pudo obtener el registro de ejecución "
                    f"para el paso {paso.id}"
                )
            )

        ejec_paso: EjecucionPaso = ejec_paso_resultado

        if ejec_paso.tipo_resultado not in (None, "pendiente"):
            if ejec_paso.tipo_resultado in (
                "error",
                "error_tecnico",
                "fallo_assert",
                "manual_error"
            ):
                break
            continue

        naturaleza = (
            paso.tipo or "automatico"
        ).lower().strip()

        if naturaleza in ("automatico", "api", "mixto"):
            _ejecutar_paso_automatico_real(
                db,
                ejecucion,
                ejec_paso,
                paso,
                contexto
            )
        elif naturaleza == "simulado":
            _ejecutar_paso_automatico_simulado(
                db,
                ejecucion,
                ejec_paso,
                paso,
                contexto
            )
        elif naturaleza == "sql":
            _ejecutar_paso_sql(
                db,
                ejecucion,
                ejec_paso,
                paso,
                contexto
            )
        elif naturaleza == "script":
            _ejecutar_paso_script(
                db,
                ejecucion,
                ejec_paso,
                paso,
                contexto
            )
        elif naturaleza == "ui_playwright":
            _ejecutar_paso_ui_playwright(
                db,
                ejecucion,
                ejec_paso,
                paso,
                contexto
            )
        elif naturaleza == "manual":
            # El paso manual queda pendiente.
            break
        else:
            logger.warning(
                "Tipo de paso desconocido '%s' para el paso %s",
                naturaleza,
                paso.id
            )
            break

        if ejec_paso.tipo_resultado in (
            "error",
            "error_tecnico",
            "fallo_assert",
            "manual_error"
        ):
            break

    # Etapa 3: Consolidar telemetría final y resumen de rendimiento multi-escenario
    muestra_tel_fin = capturar_muestra_sistema(db)
    contexto["telemetria"] = consolidar_telemetria(muestra_tel_inicio, muestra_tel_fin)
    pasos_ej_actuales = (
        db.query(EjecucionPaso)
        .filter(EjecucionPaso.ejecucion_id == ejecucion.id)
        .all()
    )
    contexto["resumen_rendimiento"] = calcular_resumen_rendimiento_ejecucion(
        ejecucion,
        pasos_ej_actuales,
        contexto=contexto,
    )

    ejecucion.contexto = dict(contexto)
    flag_modified(ejecucion, "contexto")
    _actualizar_estado_ejecucion(
        db,
        ejecucion
    )
    db.commit()
    db.refresh(ejecucion)
    return ejecucion

def ejecutar_siguiente_paso(
    db: Session,
    ejecucion_id: int
) -> Ejecucion:
    ejecucion = _get_ejecucion_or_404(
        db,
        ejecucion_id
    )
    if ejecucion.estado == "finalizado":
        return ejecucion

    if ejecucion.estado == "pendiente":
        ejecucion.estado = "en_progreso"
        if not ejecucion.fecha_inicio:
            ejecucion.fecha_inicio = datetime.now()
        db.commit()

    contexto = dict(ejecucion.contexto or {})

    # Etapa 3: Capturar muestra inicial de telemetría (CPU / RAM / PostgreSQL)
    from services.telemetria_service import (
        capturar_muestra_sistema,
        consolidar_telemetria,
        calcular_resumen_rendimiento_ejecucion,
    )
    muestra_tel_inicio = capturar_muestra_sistema(db)

    siguiente_paso = _get_siguiente_paso_pendiente(
        db,
        ejecucion
    )

    if siguiente_paso is None:
        _actualizar_estado_ejecucion(
            db,
            ejecucion
        )
        db.commit()
        db.refresh(ejecucion)
        return ejecucion

    ejec_paso, paso = siguiente_paso

    naturaleza = (
        paso.tipo or "automatico"
    ).lower().strip()

    if naturaleza in ("automatico", "api", "mixto"):
        _ejecutar_paso_automatico_real(
            db,
            ejecucion,
            ejec_paso,
            paso,
            contexto
        )
    elif naturaleza == "simulado":
        _ejecutar_paso_automatico_simulado(
            db,
            ejecucion,
            ejec_paso,
            paso,
            contexto
        )
    elif naturaleza == "sql":
        _ejecutar_paso_sql(
            db,
            ejecucion,
            ejec_paso,
            paso,
            contexto
        )
    elif naturaleza == "script":
        _ejecutar_paso_script(
            db,
            ejecucion,
            ejec_paso,
            paso,
            contexto
        )
    elif naturaleza == "ui_playwright":
        _ejecutar_paso_ui_playwright(
            db,
            ejecucion,
            ejec_paso,
            paso,
            contexto
        )
    elif naturaleza == "manual":
        pass
    else:
        logger.warning(
            "Tipo de paso desconocido '%s' para el paso %s",
            naturaleza,
            paso.id
        )

    # Etapa 3: Consolidar telemetría final y resumen de rendimiento multi-escenario
    muestra_tel_fin = capturar_muestra_sistema(db)
    contexto["telemetria"] = consolidar_telemetria(muestra_tel_inicio, muestra_tel_fin)
    pasos_ej_actuales = (
        db.query(EjecucionPaso)
        .filter(EjecucionPaso.ejecucion_id == ejecucion.id)
        .all()
    )
    contexto["resumen_rendimiento"] = calcular_resumen_rendimiento_ejecucion(
        ejecucion,
        pasos_ej_actuales,
        contexto=contexto,
    )

    ejecucion.contexto = dict(contexto)
    flag_modified(ejecucion, "contexto")
    _actualizar_estado_ejecucion(
        db,
        ejecucion
    )
    db.commit()
    db.refresh(ejecucion)
    return ejecucion
