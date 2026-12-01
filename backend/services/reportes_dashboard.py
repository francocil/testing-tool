from datetime import datetime, timedelta, time
from typing import Optional, List, Dict, Any
from sqlalchemy.orm import Session, joinedload, noload
from sqlalchemy import func, case

from models.proyecto import Proyecto
from models.modulo import Modulo
from models.caso_prueba import CasoPrueba
from models.ejecucion import Ejecucion
from models.auditoria import Auditoria
from models.ejecucion_paso import EjecucionPaso
from models.paso import Paso
from models.usuario import Usuario
from models.agente import Agente
from models.rol import Rol


def _parse_date_range(days: Optional[int] = None, fecha_desde: Optional[str] = None, fecha_hasta: Optional[str] = None):
    dt_desde = None
    dt_hasta = None

    if days:
        dt_desde = datetime.utcnow() - timedelta(days=days)

    if fecha_desde:
        try:
            d_obj = datetime.fromisoformat(fecha_desde.replace("Z", "+00:00"))
            dt_desde = datetime.combine(d_obj.date(), time.min)
        except Exception:
            pass

    if fecha_hasta:
        try:
            d_obj = datetime.fromisoformat(fecha_hasta.replace("Z", "+00:00"))
            dt_hasta = datetime.combine(d_obj.date(), time.max)
        except Exception:
            pass

    return dt_desde, dt_hasta


def get_dashboard_summary(
    db: Session,
    days: Optional[int] = None,
    fecha_desde: Optional[str] = None,
    fecha_hasta: Optional[str] = None
) -> dict:

    dt_desde, dt_hasta = _parse_date_range(days, fecha_desde, fecha_hasta)

    total_proyectos = db.query(func.count(Proyecto.id)).scalar() or 0
    total_modulos = db.query(func.count(Modulo.id)).scalar() or 0
    total_casos = db.query(func.count(CasoPrueba.id)).scalar() or 0

    query_ejec = db.query(Ejecucion)
    if dt_desde is not None:
        query_ejec = query_ejec.filter(Ejecucion.fecha >= dt_desde)
    if dt_hasta is not None:
        query_ejec = query_ejec.filter(Ejecucion.fecha <= dt_hasta)

    total_ejecuciones = query_ejec.with_entities(func.count(Ejecucion.id)).scalar() or 0

    # OKs
    q_ok = db.query(func.count(Ejecucion.id)).filter(
        func.lower(Ejecucion.resultado_global).in_(["ok", "success", "manual_ok"])
    )
    if dt_desde is not None: q_ok = q_ok.filter(Ejecucion.fecha >= dt_desde)
    if dt_hasta is not None: q_ok = q_ok.filter(Ejecucion.fecha <= dt_hasta)
    ejecuciones_ok = q_ok.scalar() or 0

    # FAILs
    q_fail = db.query(func.count(Ejecucion.id)).filter(
        func.lower(Ejecucion.resultado_global).in_(["fail", "error", "manual_error"])
    )
    if dt_desde is not None: q_fail = q_fail.filter(Ejecucion.fecha >= dt_desde)
    if dt_hasta is not None: q_fail = q_fail.filter(Ejecucion.fecha <= dt_hasta)
    ejecuciones_fail = q_fail.scalar() or 0

    # WARNINGs
    q_warn = db.query(func.count(Ejecucion.id)).filter(
        func.lower(Ejecucion.resultado_global).in_(["warning", "alerta"])
    )
    if dt_desde is not None: q_warn = q_warn.filter(Ejecucion.fecha >= dt_desde)
    if dt_hasta is not None: q_warn = q_warn.filter(Ejecucion.fecha <= dt_hasta)
    ejecuciones_warning = q_warn.scalar() or 0

    # PENDIENTES
    q_pend = db.query(func.count(Ejecucion.id)).filter(
        (Ejecucion.estado == "pendiente") | 
        (func.lower(Ejecucion.resultado_global).in_(["pendiente"])) |
        (Ejecucion.resultado_global.is_(None))
    )
    if dt_desde is not None: q_pend = q_pend.filter(Ejecucion.fecha >= dt_desde)
    if dt_hasta is not None: q_pend = q_pend.filter(Ejecucion.fecha <= dt_hasta)
    ejecuciones_pendientes = q_pend.scalar() or 0

    porcentaje_aceptacion_global = 0.0
    if total_ejecuciones > 0:
        porcentaje_aceptacion_global = (ejecuciones_ok / total_ejecuciones) * 100.0

    return {
        "total_proyectos": total_proyectos,
        "total_modulos": total_modulos,
        "total_casos": total_casos,
        "total_ejecuciones": total_ejecuciones,
        "ejecuciones_ok": ejecuciones_ok,
        "ejecuciones_fail": ejecuciones_fail,
        "ejecuciones_warning": ejecuciones_warning,
        "ejecuciones_pendientes": ejecuciones_pendientes,
        "porcentaje_aceptacion_global": round(porcentaje_aceptacion_global, 2),
    }


def get_admin_summary(db: Session) -> dict:
    return {
        "total_usuarios": db.query(func.count(Usuario.id)).scalar() or 0,
        "usuarios_activos": db.query(func.count(Usuario.id)).filter(Usuario.activo == True).scalar() or 0,
        "total_agentes": db.query(func.count(Agente.id)).scalar() or 0,
        "agentes_activos": db.query(func.count(Agente.id)).filter(Agente.activo == True).scalar() or 0,
        "total_roles": db.query(func.count(Rol.id)).scalar() or 0,
        "eventos_auditoria_hoy": db.query(func.count(Auditoria.id)).filter(func.date(Auditoria.fecha) == datetime.utcnow().date()).scalar() or 0
    }


def get_quality_trend(
    db: Session,
    days: Optional[int] = 30,
    fecha_desde: Optional[str] = None,
    fecha_hasta: Optional[str] = None,
    proyecto_id: Optional[int] = None
) -> list[dict]:
    dt_desde, dt_hasta = _parse_date_range(days, fecha_desde, fecha_hasta)
    if not dt_desde:
        dt_desde = datetime.utcnow() - timedelta(days=30)

    query = db.query(
        func.date(Ejecucion.fecha).label("fecha"),
        func.count(Ejecucion.id).label("total"),
        func.sum(
            case(
                (func.lower(Ejecucion.resultado_global).in_(["ok", "success", "manual_ok"]), 1),
                else_=0
            )
        ).label("ok"),
        func.sum(
            case(
                (func.lower(Ejecucion.resultado_global).in_(["fail", "error", "manual_error"]), 1),
                else_=0
            )
        ).label("error")
    ).filter(Ejecucion.fecha >= dt_desde)

    if proyecto_id:
        query = query.join(CasoPrueba, CasoPrueba.id == Ejecucion.caso_id)\
                     .join(Modulo, Modulo.id == CasoPrueba.modulo_id)\
                     .filter(Modulo.proyecto_id == proyecto_id)

    if dt_hasta is not None:
        query = query.filter(Ejecucion.fecha <= dt_hasta)

    rows = query.group_by(func.date(Ejecucion.fecha)).order_by(func.date(Ejecucion.fecha)).all()

    resultado = []
    for r in rows:
        total = int(r.total or 0)
        ok = int(r.ok or 0)
        err = int(r.error or 0)
        porcentaje = round((ok / total * 100.0), 2) if total > 0 else 0.0
        
        fecha_str = None
        if r.fecha is not None:
            if hasattr(r.fecha, "isoformat"):
                fecha_str = r.fecha.isoformat()
            else:
                fecha_str = str(r.fecha)

        resultado.append({
            "fecha": fecha_str,
            "total": total,
            "ok": ok,
            "error": err,
            "indice": porcentaje
        })

    return resultado


def get_execution_trend(
    db: Session,
    days: Optional[int] = 30,
    fecha_desde: Optional[str] = None,
    fecha_hasta: Optional[str] = None
) -> list[dict]:
    return get_quality_trend(db, days=days, fecha_desde=fecha_desde, fecha_hasta=fecha_hasta)


def get_last_executions(db: Session, limit: int = 10) -> list[dict]:
    rows = (
        db.query(Ejecucion)
        .options(
            joinedload(Ejecucion.caso).noload(CasoPrueba.versiones),
            joinedload(Ejecucion.caso).joinedload(CasoPrueba.modulo),
            joinedload(Ejecucion.usuario)
        )
        .order_by(Ejecucion.fecha.desc())
        .limit(limit)
        .all()
    )

    resultado = []
    for e in rows:
        caso_nombre = e.caso.nombre if e.caso else e.caso_nombre
        modulo_id = e.caso.modulo_id if e.caso else None
        proyecto_id = e.caso.modulo.proyecto_id if (e.caso and e.caso.modulo) else None
        usuario_nombre = e.usuario.nombre if e.usuario else "Sistema"

        fecha_str = None
        if e.fecha is not None:
            if hasattr(e.fecha, "isoformat"):
                fecha_str = e.fecha.isoformat()
            else:
                fecha_str = str(e.fecha)

        resultado.append({
            "id": e.id,
            "caso_id": e.caso_id,
            "caso_nombre": caso_nombre,
            "modulo_id": modulo_id,
            "proyecto_id": proyecto_id,
            "usuario_nombre": usuario_nombre,
            "fecha": fecha_str,
            "estado": e.estado,
            "resultado_global": e.resultado_global or "pendiente",
            "porcentaje_aceptacion": e.porcentaje_aceptacion or 0.0,
            "duracion_ms": e.duracion_ms or 0,
            "modo": e.modo
        })

    return resultado


def get_project_ranking(db: Session, limit: int = 10) -> list[dict]:
    rows = db.query(
        Proyecto.id.label("proyecto_id"),
        Proyecto.nombre.label("proyecto_nombre"),
        func.count(Ejecucion.id).label("total_ejecuciones")
    ).join(Modulo, Modulo.proyecto_id == Proyecto.id)     .join(CasoPrueba, CasoPrueba.modulo_id == Modulo.id)     .join(Ejecucion, Ejecucion.caso_id == CasoPrueba.id)     .group_by(Proyecto.id, Proyecto.nombre)     .order_by(func.count(Ejecucion.id).desc())     .limit(limit).all()

    return [{"proyecto_id": r.proyecto_id, "proyecto_nombre": r.proyecto_nombre, "total_ejecuciones": int(r.total_ejecuciones or 0)} for r in rows]


def get_module_ranking(db: Session, limit: int = 10) -> list[dict]:
    rows = db.query(
        Modulo.id.label("modulo_id"),
        Modulo.nombre.label("modulo_nombre"),
        func.count(Ejecucion.id).label("total_ejecuciones")
    ).join(CasoPrueba, CasoPrueba.modulo_id == Modulo.id)     .join(Ejecucion, Ejecucion.caso_id == CasoPrueba.id)     .group_by(Modulo.id, Modulo.nombre)     .order_by(func.count(Ejecucion.id).desc())     .limit(limit).all()

    return [{"modulo_id": r.modulo_id, "modulo_nombre": r.modulo_nombre, "total_ejecuciones": int(r.total_ejecuciones or 0)} for r in rows]


def get_last_audits(db: Session, limit: int = 10) -> list[dict]:
    rows = db.query(Auditoria).order_by(Auditoria.fecha.desc()).limit(limit).all()
    resultado = []
    for a in rows:
        fecha_str = None
        if a.fecha is not None:
            if hasattr(a.fecha, "isoformat"):
                fecha_str = a.fecha.isoformat()
            else:
                fecha_str = str(a.fecha)
        resultado.append({
            "id": a.id,
            "usuario_id": a.usuario_id,
            "accion": a.accion,
            "entidad_tipo": a.entidad_tipo,
            "entidad_id": a.entidad_id,
            "fecha": fecha_str
        })
    return resultado


def get_failure_hotspots(db: Session, limit: int = 10, proyecto_id: Optional[int] = None) -> list[dict]:
    query = db.query(
        Paso.id.label("paso_id"),
        Paso.nombre.label("paso_nombre"),
        func.count(EjecucionPaso.id).label("total_fallos")
    ).join(EjecucionPaso, Paso.id == EjecucionPaso.paso_id)\
     .filter(EjecucionPaso.tipo_resultado.in_(["fallo_assert", "error_tecnico", "manual_error"]))

    if proyecto_id:
        query = query.join(CasoPrueba, CasoPrueba.id == Paso.caso_id)\
                     .join(Modulo, Modulo.id == CasoPrueba.modulo_id)\
                     .filter(Modulo.proyecto_id == proyecto_id)

    rows = query.group_by(Paso.id, Paso.nombre)\
                .order_by(func.count(EjecucionPaso.id).desc())\
                .limit(limit).all()

    return [{"paso_id": row.paso_id, "paso_nombre": row.paso_nombre, "total_fallos": int(row.total_fallos or 0), "criticidad": "ALTA" if row.total_fallos > 5 else "MEDIA"} for row in rows]


def get_flaky_tests(db: Session, days: Optional[int] = 30, limit: int = 10) -> list[dict]:
    dt_desde = datetime.utcnow() - timedelta(days=days or 30)

    query = (
        db.query(
            CasoPrueba.id.label("caso_id"),
            CasoPrueba.nombre.label("caso_nombre"),
            CasoPrueba.modulo_id.label("modulo_id"),
            Modulo.proyecto_id.label("proyecto_id"),
            func.count(Ejecucion.id).label("total_ejecuciones"),
            func.sum(
                case(
                    (func.lower(Ejecucion.resultado_global).in_(["ok", "success", "manual_ok"]), 1),
                    else_=0
                )
            ).label("oks"),
            func.sum(
                case(
                    (func.lower(Ejecucion.resultado_global).in_(["fail", "error", "manual_error", "fallo_assert", "error_tecnico"]), 1),
                    else_=0
                )
            ).label("fails")
        )
        .join(Ejecucion, Ejecucion.caso_id == CasoPrueba.id)
        .join(Modulo, Modulo.id == CasoPrueba.modulo_id)
        .filter(Ejecucion.fecha >= dt_desde)
        .group_by(CasoPrueba.id, CasoPrueba.nombre, CasoPrueba.modulo_id, Modulo.proyecto_id)
        .having(func.count(Ejecucion.id) >= 2)
        .all()
    )

    result = []
    for r in query:
        oks = int(r.oks or 0)
        fails = int(r.fails or 0)
        total = int(r.total_ejecuciones or 0)

        if total > 0 and oks > 0 and fails > 0:
            flaky_score = round((min(oks, fails) * 2.0 / total) * 100, 1)
            if flaky_score >= 50:
                inestabilidad = "ALTA"
            elif flaky_score >= 20:
                inestabilidad = "MEDIA"
            else:
                inestabilidad = "BAJA"

            result.append({
                "caso_id": r.caso_id,
                "caso_nombre": r.caso_nombre,
                "modulo_id": r.modulo_id,
                "proyecto_id": r.proyecto_id,
                "total_runs": total,
                "ok_runs": oks,
                "fail_runs": fails,
                "flakiness_score": flaky_score,
                "inestabilidad": inestabilidad
            })

    result.sort(key=lambda x: x["flakiness_score"], reverse=True)
    return result[:limit]


def get_matriz_calidad_institucional(
    db: Session,
    days: Optional[int] = 30,
    proyecto_id: Optional[int] = None
) -> dict:
    dt_desde = datetime.utcnow() - timedelta(days=days or 30)

    query_proys = db.query(Proyecto).filter(Proyecto.estado == "activo")
    if proyecto_id:
        query_proys = query_proys.filter(Proyecto.id == proyecto_id)
    proyectos = query_proys.order_by(Proyecto.nombre).all()

    proyectos_matriz = []
    total_salud_acum = 0.0
    proyectos_con_datos = 0
    proyectos_saludables = 0
    proyectos_en_riesgo = 0
    proyectos_criticos = 0
    proyectos_sin_ejecutar = 0

    for p in proyectos:
        modulos_count = db.query(func.count(Modulo.id)).filter(Modulo.proyecto_id == p.id).scalar() or 0
        casos_count = db.query(func.count(CasoPrueba.id)).join(Modulo, Modulo.id == CasoPrueba.modulo_id).filter(Modulo.proyecto_id == p.id).scalar() or 0

        q_ejecs = db.query(Ejecucion).join(CasoPrueba, CasoPrueba.id == Ejecucion.caso_id)\
                                     .join(Modulo, Modulo.id == CasoPrueba.modulo_id)\
                                     .filter(Modulo.proyecto_id == p.id, Ejecucion.fecha >= dt_desde)

        total_ejecs = q_ejecs.with_entities(func.count(Ejecucion.id)).scalar() or 0
        ultima_fecha = q_ejecs.with_entities(func.max(Ejecucion.fecha)).scalar()

        if total_ejecs > 0:
            q_ok = q_ejecs.filter(func.lower(Ejecucion.resultado_global).in_(["ok", "success", "manual_ok"]))
            ejecs_ok = q_ok.with_entities(func.count(Ejecucion.id)).scalar() or 0
            ejecs_fail = total_ejecs - ejecs_ok
            salud = round((ejecs_ok / total_ejecs) * 100.0, 1)

            total_salud_acum += salud
            proyectos_con_datos += 1

            if salud >= 80.0:
                estado_salud = "saludable"
                proyectos_saludables += 1
            elif salud >= 50.0:
                estado_salud = "alerta"
                proyectos_en_riesgo += 1
            else:
                estado_salud = "critico"
                proyectos_criticos += 1
        else:
            ejecs_ok = 0
            ejecs_fail = 0
            salud = None
            estado_salud = "sin_ejecutar"
            proyectos_sin_ejecutar += 1

        proyectos_matriz.append({
            "proyecto_id": p.id,
            "proyecto_nombre": p.nombre,
            "total_modulos": modulos_count,
            "total_casos": casos_count,
            "total_ejecuciones": total_ejecs,
            "ejecuciones_ok": ejecs_ok,
            "ejecuciones_fail": ejecs_fail,
            "salud_porcentaje": salud,
            "estado_salud": estado_salud,
            "ultima_actividad": ultima_fecha.isoformat() if ultima_fecha else None
        })

    salud_global = round(total_salud_acum / proyectos_con_datos, 1) if proyectos_con_datos > 0 else 0.0

    return {
        "kpis": {
            "indice_salud_global": salud_global,
            "total_proyectos": len(proyectos),
            "proyectos_saludables": proyectos_saludables,
            "proyectos_en_riesgo": proyectos_en_riesgo,
            "proyectos_criticos": proyectos_criticos,
            "proyectos_sin_ejecutar": proyectos_sin_ejecutar,
        },
        "proyectos": proyectos_matriz
    }


def _categorizar_accion(accion: Optional[str]) -> str:
    if not accion:
        return "OTHER"
    act = str(accion).upper()
    if "LOGIN" in act:
        return "LOGIN"
    if "CREATE" in act or "INSERT" in act or "CREAR" in act or "ALTA" in act:
        return "CREATE"
    if "UPDATE" in act or "MODIFICAR" in act or "EDITAR" in act or "PATCH" in act or "CAMBIAR" in act:
        return "UPDATE"
    if "DELETE" in act or "ELIMINAR" in act or "BAJA" in act or "BORRAR" in act:
        return "DELETE"
    return "OTHER"


def _entidad_legible(entidad: Optional[str]) -> str:
    if not entidad:
        return "Sistema / General"
    ent = str(entidad).upper()
    if "CASO" in ent or "PRUEBA" in ent:
        return "Casos de Prueba"
    if "MODULO" in ent:
        return "Módulos"
    if "PROYECTO" in ent:
        return "Proyectos"
    if "PASO" in ent:
        return "Pasos de Prueba"
    if "API" in ent:
        return "Catálogo de APIs"
    if any(k in ent for k in ["USUARIO", "ROL", "AUTH", "PERMISO"]):
        return "Seguridad y Accesos"
    if "AGENTE" in ent:
        return "Agentes QA"
    if "PARAMETRO" in ent:
        return "Parámetros"
    return ent.capitalize()


def get_admin_user_activity(
    db: Session,
    days: Optional[int] = 30,
    usuario_id: Optional[int] = None
) -> dict:
    """
    Consolida analítica de auditoría y comportamiento de usuarios:
    - Tasa de accesos y operaciones en el tiempo (serie temporal)
    - Interacción con Casos de Prueba, Módulos y Proyectos
    - Distribución de operaciones CRUD y Logins
    - Quién (ranking de usuarios), Cuándo (horas pico y fechas) y Sobre Qué (entidades y feed forense)
    """
    dt_desde = None
    if days and days > 0:
        dt_desde = datetime.utcnow() - timedelta(days=days)

    query = db.query(Auditoria).options(joinedload(Auditoria.usuario))
    if dt_desde:
        query = query.filter(Auditoria.fecha >= dt_desde)
    if usuario_id:
        query = query.filter(Auditoria.usuario_id == usuario_id)

    audits = query.order_by(Auditoria.fecha.desc()).all()

    total_interacciones = len(audits)
    total_logins = 0
    total_creates = 0
    total_updates = 0
    total_deletes = 0
    total_otros = 0

    usuarios_activos = set()
    hoy_date = datetime.utcnow().date()
    interacciones_hoy = 0

    fechas_map = {}
    entidades_map = {
        "CASO_PRUEBA": {"nombre": "Casos de Prueba", "create": 0, "update": 0, "delete": 0, "total": 0},
        "MODULO": {"nombre": "Módulos", "create": 0, "update": 0, "delete": 0, "total": 0},
        "PROYECTO": {"nombre": "Proyectos", "create": 0, "update": 0, "delete": 0, "total": 0},
        "PASO": {"nombre": "Pasos", "create": 0, "update": 0, "delete": 0, "total": 0},
        "API": {"nombre": "APIs", "create": 0, "update": 0, "delete": 0, "total": 0},
        "SEGURIDAD": {"nombre": "Seguridad y Accesos", "create": 0, "update": 0, "delete": 0, "total": 0},
        "OTROS": {"nombre": "Otras Entidades", "create": 0, "update": 0, "delete": 0, "total": 0},
    }
    usuarios_map = {}
    horas_map = {h: 0 for h in range(24)}

    for a in audits:
        cat = _categorizar_accion(a.accion)
        if cat == "LOGIN":
            total_logins += 1
        elif cat == "CREATE":
            total_creates += 1
        elif cat == "UPDATE":
            total_updates += 1
        elif cat == "DELETE":
            total_deletes += 1
        else:
            total_otros += 1

        if a.usuario_id:
            usuarios_activos.add(a.usuario_id)

        f_dt = a.fecha if a.fecha else datetime.utcnow()
        if f_dt.date() == hoy_date:
            interacciones_hoy += 1

        # Agrupación temporal (YYYY-MM-DD)
        f_key = f_dt.strftime("%Y-%m-%d")
        if f_key not in fechas_map:
            fechas_map[f_key] = {
                "fecha": f_key,
                "total": 0,
                "login": 0,
                "create": 0,
                "update": 0,
                "delete": 0,
                "otros": 0,
            }
        fechas_map[f_key]["total"] += 1
        fechas_map[f_key][cat.lower() if cat in ["LOGIN", "CREATE", "UPDATE", "DELETE"] else "otros"] += 1

        # Horas del día (0-23)
        horas_map[f_dt.hour] = horas_map.get(f_dt.hour, 0) + 1

        # Entidades clave
        raw_ent = str(a.entidad_tipo or "").upper()
        if "CASO" in raw_ent:
            ent_key = "CASO_PRUEBA"
        elif "MODULO" in raw_ent:
            ent_key = "MODULO"
        elif "PROYECTO" in raw_ent:
            ent_key = "PROYECTO"
        elif "PASO" in raw_ent:
            ent_key = "PASO"
        elif "API" in raw_ent:
            ent_key = "API"
        elif any(k in raw_ent for k in ["USUARIO", "ROL", "AUTH", "PERMISO"]):
            ent_key = "SEGURIDAD"
        else:
            ent_key = "OTROS"

        entidades_map[ent_key]["total"] += 1
        if cat == "CREATE":
            entidades_map[ent_key]["create"] += 1
        elif cat == "UPDATE":
            entidades_map[ent_key]["update"] += 1
        elif cat == "DELETE":
            entidades_map[ent_key]["delete"] += 1

        # Quién: Usuario
        u_id = a.usuario_id or 0
        u_nombre = a.usuario.nombre if (a.usuario and a.usuario.nombre) else (f"Usuario #{u_id}" if u_id else "Sistema / Operador")
        u_email = a.usuario.email if (a.usuario and a.usuario.email) else ("sistema@qa.gob.ar" if not u_id else "")
        if u_id not in usuarios_map:
            usuarios_map[u_id] = {
                "usuario_id": u_id,
                "nombre": u_nombre,
                "email": u_email,
                "total": 0,
                "logins": 0,
                "creaciones": 0,
                "modificaciones": 0,
                "eliminaciones": 0,
                "ultima_actividad": f_dt.isoformat(),
            }
        usuarios_map[u_id]["total"] += 1
        if cat == "LOGIN":
            usuarios_map[u_id]["logins"] += 1
        elif cat == "CREATE":
            usuarios_map[u_id]["creaciones"] += 1
        elif cat == "UPDATE":
            usuarios_map[u_id]["modificaciones"] += 1
        elif cat == "DELETE":
            usuarios_map[u_id]["eliminaciones"] += 1

    tendencia_temporal = sorted(list(fechas_map.values()), key=lambda x: x["fecha"])

    # Entidades list (priorizando Proyectos, Módulos, Casos)
    entidades_list = [
        {
            "entidad_tipo": k,
            "nombre": v["nombre"],
            "total": v["total"],
            "create": v["create"],
            "update": v["update"],
            "delete": v["delete"],
        }
        for k, v in entidades_map.items()
    ]
    orden_prioridad = {"PROYECTO": 1, "MODULO": 2, "CASO_PRUEBA": 3, "PASO": 4, "API": 5, "SEGURIDAD": 6, "OTROS": 7}
    entidades_list.sort(key=lambda x: orden_prioridad.get(x["entidad_tipo"], 99))

    distribucion_operaciones = [
        {"name": "Modificaciones (UPDATE)", "value": total_updates, "color": "#0288D1"},
        {"name": "Inicios de Sesión (LOGIN)", "value": total_logins, "color": "#8E24AA"},
        {"name": "Creaciones (CREATE)", "value": total_creates, "color": "#2E7D32"},
        {"name": "Bajas (DELETE)", "value": total_deletes, "color": "#D32F2F"},
        {"name": "Otras Acciones", "value": total_otros, "color": "#546E7A"},
    ]

    ranking_usuarios = sorted(list(usuarios_map.values()), key=lambda x: x["total"], reverse=True)

    horas_distribucion = [
        {"hora": f"{h:02d}:00", "total": horas_map[h]}
        for h in range(24)
    ]

    eventos_recientes = []
    for a in audits[:200]:
        cat = _categorizar_accion(a.accion)
        u_id = a.usuario_id or 0
        u_nombre = a.usuario.nombre if (a.usuario and a.usuario.nombre) else (f"Usuario #{u_id}" if u_id else "Sistema / Operador")
        u_email = a.usuario.email if (a.usuario and a.usuario.email) else ""
        eventos_recientes.append({
            "id": a.id,
            "fecha": a.fecha.isoformat() if a.fecha else None,
            "usuario_id": u_id,
            "usuario_nombre": u_nombre,
            "usuario_email": u_email,
            "accion": a.accion,
            "accion_tipo": cat,
            "entidad_tipo": a.entidad_tipo or "GENERAL",
            "entidad_nombre_legible": _entidad_legible(a.entidad_tipo),
            "entidad_id": a.entidad_id,
            "ip": a.ip,
            "detalles": a.detalles,
        })

    return {
        "kpis": {
            "total_interacciones": total_interacciones,
            "total_logins": total_logins,
            "total_mutaciones": total_creates + total_updates + total_deletes,
            "total_creaciones": total_creates,
            "total_modificaciones": total_updates,
            "total_eliminaciones": total_deletes,
            "usuarios_activos_periodo": len(usuarios_activos),
            "interacciones_hoy": interacciones_hoy,
            "dias_analizados": days or 30,
        },
        "tendencia_temporal": tendencia_temporal,
        "interaccion_entidades": entidades_list,
        "distribucion_operaciones": distribucion_operaciones,
        "ranking_usuarios": ranking_usuarios,
        "horas_distribucion": horas_distribucion,
        "eventos_recientes": eventos_recientes,
    }
