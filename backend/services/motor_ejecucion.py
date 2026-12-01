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

def reemplazar_variables(texto: str | None, contexto: dict) -> str | None:
    if not texto:
        return texto
    if not isinstance(texto, str):
        return texto

    def _sub(match: re.Match[str]) -> str:
        var_name = match.group(1).strip()
        val = contexto.get(var_name)
        return str(val) if val is not None else ""

    return re.sub(r"\{\{\s*([\w\.-]+)\s*\}\}", _sub, texto)

def _evaluar_asserts(ejec_paso: EjecucionPaso, paso: Paso, contexto: dict, db: Session) -> bool:
    asserts_lista = getattr(paso, "asserts", []) or []
    if not asserts_lista:
        return True
    res_json = ejec_paso.response_json or {}
    if not isinstance(res_json, dict):
        res_json = {}
    status_code = res_json.get("status_code")
    body_text = str(ejec_paso.valor_obtenido or res_json.get("body") or "")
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
                    pass_assert = val_cmp == esp_str
                elif op == "not_equals":
                    pass_assert = val_cmp != esp_str
                elif op == "contains":
                    pass_assert = esp_str in val_cmp
                elif op == "not_contains":
                    pass_assert = esp_str not in val_cmp
                elif op in ("gt", "greater_than"):
                    pass_assert = float(val_cmp) > float(esp_str)
                elif op in ("lt", "less_than"):
                    pass_assert = float(val_cmp) < float(esp_str)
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
                    pass_assert = val_cmp == esp_str
                elif op == "not_equals":
                    pass_assert = val_cmp != esp_str
                elif op == "contains":
                    pass_assert = esp_str in val_cmp
                elif op == "not_contains":
                    pass_assert = esp_str not in val_cmp
                elif op in ("gt", "greater_than"):
                    pass_assert = float(val_cmp) > float(esp_str)
                elif op in ("lt", "less_than"):
                    pass_assert = float(val_cmp) < float(esp_str)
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
                        response_info=valor_obtenido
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

        with httpx.Client(
            verify=verify_ssl,
            follow_redirects=follow_redirects
        ) as client:
            response = client.request(
                metodo,
                url,
                **request_kwargs
            )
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
    ejec_paso.duracion_ms = (fin - inicio).total_seconds() * 1000.0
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
    ejec_paso.duracion_ms = (fin - inicio).total_seconds() * 1000.0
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
        db_url = (
            f"postgresql+psycopg2://{user}:{password}@{host}:{port}/{dbname}"
            if user and dbname
            else f"postgresql+psycopg2://postgres:P$assword@127.0.0.1:5432/testing_tool"
        )
        engine = create_engine(db_url)
        with engine.connect() as conn:
            resultado = conn.execute(text(query))
            if resultado.returns_rows:
                rows = resultado.fetchall()
                keys = resultado.keys()
                rows_list = [dict(zip(keys, row)) for row in rows]
                response_data = {
                    "rows": rows_list,
                    "count": len(rows_list)
                }
            else:
                response_data = {
                    "rowcount": resultado.rowcount
                }

        ejec_paso.request_json = {
            "sql": query,
            "host": host,
            "db": dbname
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
    ejec_paso.duracion_ms = (fin - inicio).total_seconds() * 1000.0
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

        resumen_salida = (
            stdout_text.strip()
            or (json.dumps(res_val, ensure_ascii=False) if res_val is not None else "")
            or "Script Python ejecutado exitosamente."
        )
        ejec_paso.valor_obtenido = resumen_salida
        ejec_paso.response_json = {
            "status_code": 200,
            "status": "ok",
            "stdout": stdout_text,
            "resultado": res_val,
            "body": res_val if res_val is not None else stdout_text,
        }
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
    ejec_paso.duracion_ms = (fin - inicio).total_seconds() * 1000.0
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
    elif naturaleza == "manual":
        pass
    else:
        logger.warning(
            "Tipo de paso desconocido '%s' para el paso %s",
            naturaleza,
            paso.id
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
