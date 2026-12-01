from sqlalchemy.orm import Session
from sqlalchemy import func, desc
from models.ejecucion import Ejecucion
from models.caso_prueba import CasoPrueba
from models.modulo import Modulo
from datetime import datetime, timedelta

def get_calidad_proyecto(db: Session, proyecto_id: int):
    """Calcula métricas de salud, tendencia y grilla de casos por módulo para un proyecto específico."""
    # 1. Índice de Salud (Promedio de aceptación)
    salud = db.query(func.avg(Ejecucion.porcentaje_aceptacion)).join(CasoPrueba).join(Modulo)\
        .filter(Modulo.proyecto_id == proyecto_id, Ejecucion.estado == "finalizado").scalar() or 0.0

    # 2. Tendencia (Time Series)
    fecha_limite = datetime.utcnow() - timedelta(days=30)
    tendencia_rows = db.query(
        func.date(Ejecucion.fecha).label("fecha"),
        func.avg(Ejecucion.porcentaje_aceptacion).label("indice")
    ).join(CasoPrueba).join(Modulo)\
        .filter(Modulo.proyecto_id == proyecto_id, Ejecucion.fecha >= fecha_limite)\
        .group_by(func.date(Ejecucion.fecha)).order_by(func.date(Ejecucion.fecha)).all()

    # 3. Grilla de módulos y casos de prueba con su última ejecución
    modulos = db.query(Modulo).filter(Modulo.proyecto_id == proyecto_id).order_by(Modulo.nombre).all()

    casos_calidad = []
    total_casos = 0
    casos_ok = 0
    casos_error = 0
    casos_sin_ejecutar = 0

    for mod in modulos:
        casos = db.query(CasoPrueba).filter(CasoPrueba.modulo_id == mod.id).order_by(CasoPrueba.nombre).all()
        for c in casos:
            total_casos += 1
            # Obtener última ejecución
            last_exec = db.query(Ejecucion).filter(Ejecucion.caso_id == c.id).order_by(desc(Ejecucion.id)).first()

            exec_data = None
            if last_exec:
                res = (last_exec.resultado_global or last_exec.estado or "").lower()
                if res in ["exitoso", "aprobado", "ok", "exito"]:
                    casos_ok += 1
                elif res in ["error", "fallido", "fallo"]:
                    casos_error += 1
                else:
                    casos_sin_ejecutar += 1

                exec_data = {
                    "id": last_exec.id,
                    "fecha": last_exec.fecha.isoformat() if last_exec.fecha else None,
                    "estado": last_exec.estado,
                    "resultado_global": last_exec.resultado_global,
                    "porcentaje_aceptacion": last_exec.porcentaje_aceptacion,
                    "modo": last_exec.modo,
                    "duracion_ms": last_exec.duracion_ms
                }
            else:
                casos_sin_ejecutar += 1

            total_execs = db.query(func.count(Ejecucion.id)).filter(Ejecucion.caso_id == c.id).scalar() or 0

            casos_calidad.append({
                "modulo_id": mod.id,
                "modulo_nombre": mod.nombre,
                "caso_id": c.id,
                "caso_nombre": c.nombre,
                "caso_estado": c.estado,
                "version_actual": c.version_actual,
                "porcentaje_aceptacion": c.porcentaje_aceptacion,
                "total_ejecuciones": total_execs,
                "ultima_ejecucion": exec_data
            })

    resumen = {
        "total_casos": total_casos,
        "casos_ok": casos_ok,
        "casos_error": casos_error,
        "casos_sin_ejecutar": casos_sin_ejecutar,
        "cobertura": round((((total_casos - casos_sin_ejecutar) / total_casos) * 100), 1) if total_casos > 0 else 0
    }

    return {
        "salud": round(float(salud), 2),
        "tendencia": [{"fecha": r.fecha.isoformat(), "indice": float(r.indice or 0)} for r in tendencia_rows],
        "casos_calidad": casos_calidad,
        "resumen": resumen
    }
