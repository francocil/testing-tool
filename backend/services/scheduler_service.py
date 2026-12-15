import sys
import logging
import asyncio
from typing import Dict, Any, Optional
from datetime import datetime, timedelta
from fastapi import HTTPException, status
from sqlalchemy import or_
from sqlalchemy.orm import Session
from db.session import SessionLocal
from models.scheduler_job import SchedulerJob
from models.caso_prueba import CasoPrueba
from models.parametro import Parametro
from services.notificacion_service import resolver_destinatario_telegram

logger = logging.getLogger("scheduler_service")
logger.setLevel(logging.INFO)

JOBS_STORE: Dict[str, Dict[str, Any]] = {}
_scheduler_task: Optional[asyncio.Task] = None

def _format_datetime(dt: Any) -> Optional[str]:
    if isinstance(dt, datetime):
        return dt.isoformat()
    if dt is not None and hasattr(dt, "isoformat"):
        return str(dt.isoformat())
    return None

def _calcular_delta(val: int, unidad: str) -> timedelta:
    v = max(1, int(val or 1))
    u = (unidad or "minutos").lower().strip()
    if u == "horas":
        return timedelta(hours=v)
    if u == "dias":
        return timedelta(days=v)
    if u == "meses":
        return timedelta(days=v * 30)
    return timedelta(minutes=v)

def get_job_by_caso(caso_id: int, db: Optional[Session] = None) -> Optional[Dict[str, Any]]:
    should_close = False
    if db is None:
        db = SessionLocal()
        should_close = True
    try:
        job = db.query(SchedulerJob).filter(SchedulerJob.caso_id == caso_id).first()
        if not job:
            return None

        # Si está activo pero no tenía próxima_ejecucion calculada, repararla automáticamente
        if job.activo and job.proxima_ejecucion is None:
            base_time = job.ultima_ejecucion or datetime.now()
            job.proxima_ejecucion = base_time + _calcular_delta(job.intervalo_valor, job.intervalo_unidad)
            db.commit()
            db.refresh(job)

        chat_id, _ = resolver_destinatario_telegram(db, caso_id=caso_id)
        tg_ok = bool(chat_id and str(chat_id).strip())
        cached = JOBS_STORE.get(f"job_caso_{job.caso_id}", {})
        res = {
            "id": job.id,
            "job_id": f"job_caso_{job.caso_id}",
            "caso_id": job.caso_id,
            "intervalo_valor": job.intervalo_valor,
            "intervalo_unidad": job.intervalo_unidad,
            "activo": job.activo,
            "ultima_ejecucion": _format_datetime(getattr(job, "ultima_ejecucion", None)),
            "proxima_ejecucion": _format_datetime(getattr(job, "proxima_ejecucion", None)),
            "entorno_id": cached.get("entorno_id"),
            "telegram_configurado": tg_ok,
            "aviso_telegram": None if tg_ok else "Sin Chat ID de Telegram configurado: las corridas se registrarán en el historial local sin enviar alertas por chat."
        }
        JOBS_STORE[f"job_caso_{job.caso_id}"] = res
        return res
    except Exception as ex:
        logger.error(f"[SCHEDULER DB ERROR] Error al consultar job para caso {caso_id}: {ex}")
        return JOBS_STORE.get(f"job_caso_{caso_id}")
    finally:
        if should_close and db:
            db.close()

def create_or_update_job(
    caso_id: int,
    intervalo_valor: int,
    intervalo_unidad: str,
    activo: bool = True,
    entorno_id: Optional[int] = None,
    db: Optional[Session] = None
) -> Dict[str, Any]:
    should_close = False
    if db is None:
        db = SessionLocal()
        should_close = True
    try:
        chat_id, _ = resolver_destinatario_telegram(db, caso_id=caso_id)
        tg_ok = bool(chat_id and str(chat_id).strip())
        aviso_tg = None
        if activo and not tg_ok:
            aviso_tg = (
                "Programación activada en modo local: no se detectó un Chat ID de Telegram "
                "(las ejecuciones se guardarán en el historial sin enviar alertas por chat)."
            )
            logger.warning(f"[SCHEDULER] Caso #{caso_id}: {aviso_tg}")

        job = db.query(SchedulerJob).filter(SchedulerJob.caso_id == caso_id).first()
        now = datetime.now()
        delta = _calcular_delta(intervalo_valor, intervalo_unidad)
        prox = now + delta if activo else None

        if not job:
            job = SchedulerJob(
                caso_id=caso_id,
                intervalo_valor=intervalo_valor,
                intervalo_unidad=intervalo_unidad,
                activo=activo,
                proxima_ejecucion=prox
            )
            db.add(job)
        else:
            job.intervalo_valor = intervalo_valor
            job.intervalo_unidad = intervalo_unidad
            job.activo = activo
            if activo:
                job.proxima_ejecucion = prox
            else:
                job.proxima_ejecucion = None

        db.commit()
        db.refresh(job)

        res = {
            "id": job.id,
            "job_id": f"job_caso_{job.caso_id}",
            "caso_id": job.caso_id,
            "intervalo_valor": job.intervalo_valor,
            "intervalo_unidad": job.intervalo_unidad,
            "activo": job.activo,
            "ultima_ejecucion": _format_datetime(getattr(job, "ultima_ejecucion", None)),
            "proxima_ejecucion": _format_datetime(getattr(job, "proxima_ejecucion", None)),
            "entorno_id": entorno_id,
            "telegram_configurado": tg_ok,
            "aviso_telegram": aviso_tg
        }
        JOBS_STORE[f"job_caso_{job.caso_id}"] = res
        return res
    except HTTPException:
        if db:
            db.rollback()
        raise
    except Exception as ex:
        logger.error(f"[SCHEDULER DB ERROR] Error al guardar job para caso {caso_id}: {ex}")
        if db:
            db.rollback()
        raise HTTPException(status_code=500, detail=f"Error interno al guardar scheduler: {str(ex)}")
    finally:
        if should_close and db:
            db.close()

def delete_job(caso_id: int, db: Optional[Session] = None) -> bool:
    should_close = False
    if db is None:
        db = SessionLocal()
        should_close = True
    try:
        job = db.query(SchedulerJob).filter(SchedulerJob.caso_id == caso_id).first()
        if job:
            db.delete(job)
            db.commit()
        JOBS_STORE.pop(f"job_caso_{caso_id}", None)
        return True
    except Exception as ex:
        logger.error(f"[SCHEDULER DB ERROR] Error al eliminar job para caso {caso_id}: {ex}")
        if db:
            db.rollback()
        return False
    finally:
        if should_close and db:
            db.close()

def ejecutar_trabajo_programado(db: Session, caso_id: int) -> dict:
    from services.ejecucion import create_ejecucion
    from services.motor_ejecucion import ejecutar_ejecucion
    from schemas.ejecucion import EjecucionCreate

    caso = db.query(CasoPrueba).filter(CasoPrueba.id == caso_id).first()
    if not caso:
        return {"status": "error", "error": f"Caso #{caso_id} no existe."}

    user_id = getattr(caso, "asignado_a_usuario_id", None) or 1
    s_job = db.query(SchedulerJob).filter(SchedulerJob.caso_id == caso_id).first()
    cached_job = JOBS_STORE.get(f"job_caso_{caso_id}", {})
    entorno_id = cached_job.get("entorno_id")

    try:
        data_ejec = EjecucionCreate(
            caso_id=caso_id,
            usuario_id=user_id,
            modo="automatico",
            entorno_id=entorno_id
        )
        nueva_ejec = create_ejecucion(db, data_ejec)
        ejecucion_final = ejecutar_ejecucion(db, nueva_ejec.id)

        now = datetime.now()
        res_global = getattr(ejecucion_final, "resultado_global", "") or "finalizado"
        es_ok = res_global == "ok"

        if s_job:
            s_job.ultima_ejecucion = now
            if s_job.activo:
                delta = _calcular_delta(s_job.intervalo_valor, s_job.intervalo_unidad)
                s_job.proxima_ejecucion = now + delta
            db.commit()
            db.refresh(s_job)

            cached_job.update({
                "activo": s_job.activo,
                "ultima_ejecucion": _format_datetime(s_job.ultima_ejecucion),
                "proxima_ejecucion": _format_datetime(s_job.proxima_ejecucion),
            })
            JOBS_STORE[f"job_caso_{caso_id}"] = cached_job

        return {
            "status": "completado" if es_ok else "con_observaciones",
            "ejecucion_id": getattr(ejecucion_final, "id", None),
            "resultado_global": res_global,
            "job_pausado": False
        }
    except Exception as ex:
        logger.error(f"[SCHEDULER EXEC ERROR] Error ejecutando trabajo para caso {caso_id}: {ex}")
        if s_job and s_job.activo:
            try:
                now = datetime.now()
                s_job.ultima_ejecucion = now
                s_job.proxima_ejecucion = now + _calcular_delta(s_job.intervalo_valor, s_job.intervalo_unidad)
                db.commit()
            except Exception:
                db.rollback()
        return {"status": "error", "error": str(ex), "job_pausado": False}

def _get_scheduler_params(db: Session) -> tuple[bool, int]:
    enabled = True
    interval_sec = 30
    try:
        p_en = db.query(Parametro).filter(Parametro.clave == "SCHEDULER_ENABLED").first()
        if p_en and p_en.valor is not None:
            enabled = str(p_en.valor).strip().lower() in ("true", "1", "yes", "si", "on")
        p_int = db.query(Parametro).filter(Parametro.clave == "SCHEDULER_CHECK_INTERVAL_SEC").first()
        if p_int and p_int.valor and str(p_int.valor).strip().isdigit():
            interval_sec = max(5, int(str(p_int.valor).strip()))
    except Exception as ex:
        logger.warning(f"[SCHEDULER PARAMS] Error leyendo parámetros globales: {ex}")
    return enabled, interval_sec


async def _scheduler_loop():
    logger.info("[SCHEDULER WORKER] Bucle de segundo plano iniciado (intervalo dinámico por parámetro global).")
    while True:
        sleep_sec = 30
        try:
            db = SessionLocal()
            try:
                enabled, sleep_sec = _get_scheduler_params(db)
                if enabled:
                    now = datetime.now()
                    jobs_vencidos = db.query(SchedulerJob).filter(
                        SchedulerJob.activo == True,
                        or_(
                            SchedulerJob.proxima_ejecucion == None,
                            SchedulerJob.proxima_ejecucion <= now
                        )
                    ).all()

                    for job in jobs_vencidos:
                        logger.info(f"[SCHEDULER WORKER] Ejecutando trabajo programado para caso #{job.caso_id}")
                        ejecutar_trabajo_programado(db, job.caso_id)
            finally:
                db.close()
        except Exception as ex:
            logger.error(f"[SCHEDULER WORKER ERROR] {ex}")
        await asyncio.sleep(sleep_sec)

def start_scheduler_worker():
    global _scheduler_task
    if _scheduler_task is None or _scheduler_task.done():
        try:
            loop = asyncio.get_running_loop()
            _scheduler_task = loop.create_task(_scheduler_loop())
            logger.info("[SCHEDULER WORKER] Worker arrancado exitosamente.")
        except RuntimeError:
            logger.warning("[SCHEDULER WORKER] Sin event loop en ejecucion.")

def stop_scheduler_worker():
    global _scheduler_task
    if _scheduler_task and not _scheduler_task.done():
        _scheduler_task.cancel()
        logger.info("[SCHEDULER WORKER] Worker de fondo detenido.")
