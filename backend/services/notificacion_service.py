import html
import logging
import httpx
import json
from typing import Any, Optional
from datetime import datetime
from sqlalchemy.orm import Session
from db.session import SessionLocal
from models.parametro import Parametro
from models.caso_prueba import CasoPrueba
from models.usuario import Usuario
from models.paso import Paso
from models.paso_assert import PasoAssert

logger = logging.getLogger("notificacion_service")
logger.setLevel(logging.INFO)

DEFAULT_TELEGRAM_BOT_URL = "https://api.telegram.org/bot8746634721:AAFcZ-PE51Xc-ePrzXOjpxuyk2zPu7ScV28/sendMessage"

def _get_val(obj: Any, attr: str, default: Any = None) -> Any:
    if obj is None:
        return default
    if isinstance(obj, dict):
        return obj.get(attr, default)
    return getattr(obj, attr, default)

def _obtener_parametro_global(db: Session, clave: str, default: Any = None) -> Any:
    p = db.query(Parametro).filter(Parametro.clave == clave).first()
    if p and p.valor:
        return p.valor
    return default

def resolver_destinatario_telegram(
    db: Session,
    assert_item: Optional[Any] = None,
    caso_id: Optional[int] = None
) -> tuple[Optional[str], Optional[str]]:
    resp_nombre = None
    resp_chat_id = None

    # 1. Chequeo en Assert específico (si se envía directamente)
    if assert_item:
        tel_assert = _get_val(assert_item, "responsable_telefono")
        nom_assert = _get_val(assert_item, "responsable_nombre")
        if tel_assert and str(tel_assert).strip():
            resp_chat_id = str(tel_assert).strip()
            resp_nombre = nom_assert or "Responsable del Assert"
            return resp_chat_id, resp_nombre

    # 2. Chequeo en Caso de Prueba / Pasos / Asserts / Usuario Asignado
    if caso_id:
        # 2a. Inspeccionar si algún Assert de los pasos de este caso tiene un Chat ID
        paso_asserts = (
            db.query(PasoAssert)
            .join(Paso, Paso.id == PasoAssert.paso_id)
            .filter(Paso.caso_id == caso_id)
            .filter(PasoAssert.responsable_telefono.isnot(None))
            .all()
        )
        for pa in paso_asserts:
            if pa.responsable_telefono and str(pa.responsable_telefono).strip():
                resp_chat_id = str(pa.responsable_telefono).strip()
                resp_nombre = pa.responsable_nombre or "Responsable del Assert"
                return resp_chat_id, resp_nombre

        # 2b. Inspeccionar el Usuario asignado al Caso de Prueba
        caso = db.query(CasoPrueba).filter(CasoPrueba.id == caso_id).first()
        if caso and getattr(caso, "asignado_a_usuario_id", None):
            usr = db.query(Usuario).filter(Usuario.id == caso.asignado_a_usuario_id).first()
            if usr:
                resp_nombre = getattr(usr, "nombre", "Responsable del Caso")
                if getattr(usr, "telegram_chat_id", None) and str(usr.telegram_chat_id).strip():
                    resp_chat_id = str(usr.telegram_chat_id).strip()
                    return resp_chat_id, resp_nombre

    # 3. Fallback a Parámetro Global
    param_global = _obtener_parametro_global(db, "SUPPORT_TELEGRAM_CHAT_ID", None)
    if param_global and str(param_global).strip():
        resp_chat_id = str(param_global).strip()
        if not resp_nombre:
            resp_nombre = "Guardia / Soporte General"
        return resp_chat_id, resp_nombre

    return None, resp_nombre or "Responsable QA"

def _telegram_habilitado(db: Session) -> bool:
    val = _obtener_parametro_global(db, "TELEGRAM_NOTIFICATIONS_ENABLED", "true")
    return str(val).strip().lower() in ("true", "1", "yes", "si", "on")


def despachar_incidencia_assert(
    db: Session,
    caso_nom: str,
    paso_nom: str,
    assert_item: Any,
    response_info: Any = None,
    caso_id: Optional[int] = None
) -> dict:
    if not _telegram_habilitado(db):
        logger.info("[NOTIF] TELEGRAM_NOTIFICATIONS_ENABLED=false. Envío de alerta omitido.")
        return {"despachado": False, "motivo": "Notificaciones de Telegram desactivadas por parámetro global"}

    # Opt-in estricto por Assert: si el assert no tiene destinatario cargado, NO se envía notificación
    raw_tel = _get_val(assert_item, "responsable_telefono")
    if not raw_tel or not str(raw_tel).strip():
        logger.info("[NOTIF] Assert sin destinatario de Telegram configurado. Se omite envío.")
        return {"despachado": False, "motivo": "Assert sin destinatario configurado"}

    chat_ids = []
    for part in str(raw_tel).replace(";", ",").split(","):
        cid = part.strip()
        if cid and cid not in chat_ids:
            chat_ids.append(cid)
    if not chat_ids:
        return {"despachado": False, "motivo": "Assert sin destinatario válido"}

    resp_nombre = _get_val(assert_item, "responsable_nombre") or "Responsable del Assert"

    gateway_url = _obtener_parametro_global(db, "SMS_GATEWAY_URL", DEFAULT_TELEGRAM_BOT_URL)
    if not gateway_url or "sms.local" in gateway_url or "gateway.sms" in gateway_url:
        gateway_url = DEFAULT_TELEGRAM_BOT_URL

    if "api.telegram.org" in gateway_url and not gateway_url.endswith("/sendMessage"):
        gateway_url = gateway_url.rstrip("/") + "/sendMessage"

    fecha_fmt = datetime.now().strftime("%d-%m-%Y %H:%M:%S")
    esperado_val = _get_val(assert_item, "valor_esperado", "N/A")
    obtenido_val = (
        response_info
        if response_info is not None and str(response_info) != ""
        else _get_val(assert_item, "obtenido", "N/A")
    )
    msg_err = _get_val(assert_item, "mensaje_error") or "Fallo en validación de aserción"

    texto_notif = (
        f"🚨 <b>ALERTA DE PRUEBA FALLIDA</b>\n\n"
        f"📋 <b>Caso:</b> {html.escape(str(caso_nom))}\n"
        f"🔹 <b>Paso:</b> {html.escape(str(paso_nom))}\n"
        f"👤 <b>Responsable:</b> {html.escape(str(resp_nombre))}\n"
        f"⚠️ <b>Mensaje:</b> {html.escape(str(msg_err))}\n\n"
        f"🔍 <b>Esperado:</b> <code>{html.escape(str(esperado_val))}</code>\n"
        f"❌ <b>Obtenido:</b> <code>{html.escape(str(obtenido_val)[:300])}</code>\n"
        f"📅 <b>Fecha:</b> {fecha_fmt}"
    )

    enviados = 0
    errores = []
    try:
        with httpx.Client(timeout=10.0) as client:
            for cid in chat_ids:
                payload = {
                    "chat_id": cid,
                    "text": texto_notif,
                    "parse_mode": "HTML"
                }
                res = client.post(gateway_url, json=payload)
                if res.is_success:
                    enviados += 1
                    logger.info(f"[NOTIF SUCCESS] Alerta enviada a {cid} ({resp_nombre})")
                else:
                    errores.append(f"{cid}: {res.status_code} {res.text}")
                    logger.error(f"[NOTIF ERROR] Telegram respondió {res.status_code} para {cid}: {res.text}")
        if enviados > 0:
            return {"despachado": True, "status": "ok", "enviados": enviados, "errores": errores}
        return {"despachado": False, "error": "; ".join(errores)}
    except Exception as ex:
        logger.error(f"[NOTIF EXCEPTION] Falló el envío de la notificación: {ex}")
        return {"despachado": False, "error": str(ex)}

def despachar_incidencia_error_tecnico(
    db: Session,
    caso_id: int,
    paso_nom: str,
    error_msg: str
) -> dict:
    if not _telegram_habilitado(db):
        logger.info("[NOTIF TECHNICAL] TELEGRAM_NOTIFICATIONS_ENABLED=false. Envío omitido.")
        return {"despachado": False, "motivo": "Notificaciones de Telegram desactivadas por parámetro global"}

    caso = db.query(CasoPrueba).filter(CasoPrueba.id == caso_id).first() if caso_id else None
    caso_nom = getattr(caso, "nombre", f"Caso #{caso_id}") if caso else "Caso de Prueba"

    chat_id, resp_nombre = resolver_destinatario_telegram(db, caso_id=caso_id)
    if not chat_id:
        logger.info("[NOTIF TECHNICAL] Sin chat_id de responsable configurado en DB, Caso o Asserts. Se omite envío de Telegram.")
        return {"despachado": False, "motivo": "Sin teléfono/chat_id configurado para error técnico"}

    gateway_url = _obtener_parametro_global(db, "SMS_GATEWAY_URL", DEFAULT_TELEGRAM_BOT_URL)
    if not gateway_url or "sms.local" in gateway_url or "gateway.sms" in gateway_url:
        gateway_url = DEFAULT_TELEGRAM_BOT_URL

    if "api.telegram.org" in gateway_url and not gateway_url.endswith("/sendMessage"):
        gateway_url = gateway_url.rstrip("/") + "/sendMessage"

    fecha_fmt = datetime.now().strftime("%d-%m-%Y %H:%M:%S")

    texto_notif = (
        f"💥 <b>ALERTA DE ERROR TÉCNICO EN PRUEBA</b>\n\n"
        f"📋 <b>Caso:</b> {html.escape(str(caso_nom))}\n"
        f"🔹 <b>Paso:</b> {html.escape(str(paso_nom))}\n"
        f"👤 <b>Afectado/Responsable:</b> {html.escape(str(resp_nombre))}\n"
        f"❌ <b>Detalle de Error:</b> <code>{html.escape(str(error_msg)[:500])}</code>\n"
        f"📅 <b>Fecha:</b> {fecha_fmt}"
    )

    payload = {
        "chat_id": chat_id,
        "text": texto_notif,
        "parse_mode": "HTML"
    }

    try:
        with httpx.Client(timeout=10.0) as client:
            res = client.post(gateway_url, json=payload)
            if res.is_success:
                logger.info(f"[NOTIF SUCCESS] Alerta técnica enviada a {chat_id} ({resp_nombre})")
                return {"despachado": True, "status": "ok"}
            else:
                logger.error(f"[NOTIF ERROR] Telegram respondió {res.status_code}: {res.text}")
                return {"despachado": False, "error": res.text}
    except Exception as ex:
        logger.error(f"[NOTIF EXCEPTION] Falló el envío de la alerta técnica: {ex}")
        return {"despachado": False, "error": str(ex)}
