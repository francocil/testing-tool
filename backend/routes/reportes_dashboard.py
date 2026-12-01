from fastapi import APIRouter, Depends, Query, Response
from typing import Optional
from sqlalchemy.orm import Session
from db.session import get_db

from services.reportes_dashboard import (
    get_dashboard_summary,
    get_admin_summary,
    get_quality_trend,
    get_execution_trend,
    get_last_executions,
    get_project_ranking,
    get_module_ranking,
    get_last_audits,
    get_failure_hotspots,
    get_flaky_tests,
    get_matriz_calidad_institucional,
    get_admin_user_activity,
)
from services.reporte_global_pdf import generar_pdf_calidad_global_bytes

router = APIRouter(
    prefix="/reportes/dashboard",
    tags=["Reportes Dashboard"]
)

@router.get("/", summary="Resumen global del sistema para Dashboard")
def dashboard_summary(
    days: Optional[int] = Query(None, description="Filtrar últimos N días"),
    fecha_desde: Optional[str] = Query(None, description="Fecha desde ISO o YYYY-MM-DD"),
    fecha_hasta: Optional[str] = Query(None, description="Fecha hasta ISO o YYYY-MM-DD"),
    db: Session = Depends(get_db)
):
    return get_dashboard_summary(db, days=days, fecha_desde=fecha_desde, fecha_hasta=fecha_hasta)


@router.get("/admin", summary="Resumen administrativo institucional")
def admin_summary(db: Session = Depends(get_db)):
    return get_admin_summary(db)


@router.get("/admin/actividad-usuarios", summary="Métricas de actividad, interacción y trazabilidad de usuarios")
def dashboard_admin_user_activity(
    days: Optional[int] = Query(30),
    usuario_id: Optional[int] = Query(None),
    db: Session = Depends(get_db)
):
    return get_admin_user_activity(db, days=days, usuario_id=usuario_id)


@router.get("/tendencia-calidad", summary="Tendencia de calidad global")
def dashboard_quality_trend(
    days: Optional[int] = Query(30),
    fecha_desde: Optional[str] = Query(None),
    fecha_hasta: Optional[str] = Query(None),
    proyecto_id: Optional[int] = Query(None),
    db: Session = Depends(get_db)
):
    return get_quality_trend(db, days=days, fecha_desde=fecha_desde, fecha_hasta=fecha_hasta, proyecto_id=proyecto_id)


@router.get("/tendencia-ejecuciones", summary="Tendencia de ejecuciones")
def dashboard_execution_trend(
    days: Optional[int] = Query(30),
    fecha_desde: Optional[str] = Query(None),
    fecha_hasta: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    return get_execution_trend(db, days=days, fecha_desde=fecha_desde, fecha_hasta=fecha_hasta)


@router.get("/ultimas-ejecuciones", summary="Últimas ejecuciones para Dashboard")
def dashboard_last_executions(db: Session = Depends(get_db), limit: int = 10):
    return get_last_executions(db, limit=limit)


@router.get("/ranking-proyectos", summary="Ranking de proyectos por actividad")
def dashboard_project_ranking(db: Session = Depends(get_db), limit: int = 10):
    return get_project_ranking(db, limit=limit)


@router.get("/ranking-modulos", summary="Ranking de módulos por actividad")
def dashboard_module_ranking(db: Session = Depends(get_db), limit: int = 10):
    return get_module_ranking(db, limit=limit)


@router.get("/ultimas-auditorias", summary="Últimas auditorías para Dashboard")
def dashboard_last_audits(db: Session = Depends(get_db), limit: int = 10):
    return get_last_audits(db, limit=limit)


@router.get("/fallos-recurrentes", summary="Top 10 de puntos críticos de error (Hotspots)")
def dashboard_failure_hotspots(
    db: Session = Depends(get_db),
    limit: int = 10,
    proyecto_id: Optional[int] = Query(None)
):
    return get_failure_hotspots(db, limit=limit, proyecto_id=proyecto_id)


@router.get("/flaky-tests", summary="Tasa de Intermitencia y Pruebas Inestables (Flakiness)")
def dashboard_flaky_tests(
    db: Session = Depends(get_db),
    limit: int = 10,
    days: Optional[int] = Query(30)
):
    return get_flaky_tests(db, limit=limit, days=days)


@router.get("/matriz-calidad", summary="Matriz de Calidad Institucional de Proyectos")
def dashboard_matriz_calidad(
    days: Optional[int] = Query(30),
    proyecto_id: Optional[int] = Query(None),
    db: Session = Depends(get_db)
):
    return get_matriz_calidad_institucional(db, days=days, proyecto_id=proyecto_id)


@router.get("/calidad-global-pdf", summary="Descargar Reporte PDF de Calidad Institucional")
def dashboard_calidad_global_pdf(
    days: Optional[int] = Query(30),
    proyecto_id: Optional[int] = Query(None),
    db: Session = Depends(get_db)
):
    pdf_bytes = generar_pdf_calidad_global_bytes(db, days=days or 30, proyecto_id=proyecto_id)
    filename = f"Reporte_Calidad_Institucional_{days}dias.pdf" if not proyecto_id else f"Reporte_Calidad_Proyecto_{proyecto_id}_{days}dias.pdf"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'}
    )
