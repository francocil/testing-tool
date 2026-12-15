"""
Servicio de Telemetría de Infraestructura y Resumen de Rendimiento (Etapa 3).
Recolecta métricas de CPU, RAM y conexiones activas de PostgreSQL antes y después
de cada ejecución, y consolida métricas comparables (Promedio, P95, Máx, HTTP, SQL, Seq Scan)
para el Comparador Multi-Escenario (Línea Base vs Optimizado).
"""
from __future__ import annotations

import logging
from datetime import datetime
from typing import Any, Dict, List, Optional
from sqlalchemy import text
from sqlalchemy.orm import Session

logger = logging.getLogger("telemetria_service")


def capturar_muestra_sistema(db: Optional[Session] = None) -> Dict[str, Any]:
    cpu_pct: Optional[float] = None
    ram_pct: Optional[float] = None
    ram_usada_mb: Optional[float] = None
    ram_total_mb: Optional[float] = None

    try:
        import psutil
        cpu_pct = round(float(psutil.cpu_percent(interval=0.08)), 1)
        mem = psutil.virtual_memory()
        ram_pct = round(float(mem.percent), 1)
        ram_usada_mb = round(float(mem.used) / (1024 * 1024), 1)
        ram_total_mb = round(float(mem.total) / (1024 * 1024), 1)
    except Exception as ex:
        logger.debug(f"[TELEMETRIA] psutil no disponible: {ex}")

    pg_total: Optional[int] = None
    pg_activas: Optional[int] = None
    pg_idle: Optional[int] = None

    if db is not None:
        try:
            row = db.execute(
                text(
                    "SELECT "
                    "COUNT(*) AS total, "
                    "COUNT(*) FILTER (WHERE state = 'active') AS activas, "
                    "COUNT(*) FILTER (WHERE state = 'idle') AS idle "
                    "FROM pg_stat_activity"
                )
            ).mappings().first()
            if row:
                pg_total = int(row.get("total") or 0)
                pg_activas = int(row.get("activas") or 0)
                pg_idle = int(row.get("idle") or 0)
        except Exception as ex:
            logger.debug(f"[TELEMETRIA] No se pudo consultar pg_stat_activity: {ex}")

    return {
        "timestamp": datetime.now().isoformat(),
        "cpu_pct": cpu_pct,
        "ram_pct": ram_pct,
        "ram_usada_mb": ram_usada_mb,
        "ram_total_mb": ram_total_mb,
        "pg_conexiones_total": pg_total,
        "pg_conexiones_activas": pg_activas,
        "pg_conexiones_idle": pg_idle,
    }


def consolidar_telemetria(
    muestra_inicio: Optional[Dict[str, Any]],
    muestra_fin: Optional[Dict[str, Any]],
) -> Dict[str, Any]:
    muestras = [m for m in (muestra_inicio, muestra_fin) if isinstance(m, dict)]

    def _max_num(key: str) -> Optional[float]:
        vals = [m[key] for m in muestras if m.get(key) is not None]
        return max(vals) if vals else None

    return {
        "inicio": muestra_inicio,
        "fin": muestra_fin,
        "cpu_max_pct": _max_num("cpu_pct"),
        "ram_max_pct": _max_num("ram_pct"),
        "ram_usada_max_mb": _max_num("ram_usada_mb"),
        "ram_total_mb": _max_num("ram_total_mb"),
        "pg_conexiones_total_max": _max_num("pg_conexiones_total"),
        "pg_conexiones_activas_max": _max_num("pg_conexiones_activas"),
    }


def calcular_resumen_rendimiento_ejecucion(
    ejecucion: Any,
    pasos_ejecutados: List[Any],
    contexto: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    ctx = contexto if isinstance(contexto, dict) else (getattr(ejecucion, "contexto", None) or {})
    telemetria = ctx.get("telemetria") if isinstance(ctx.get("telemetria"), dict) else {}

    duraciones_pasos: List[float] = []
    bench_avgs: List[float] = []
    bench_p95s: List[float] = []
    bench_maxs: List[float] = []
    total_http_reqs = 0
    sql_exec_ms: Optional[float] = None
    has_seq_scan: Optional[bool] = None
    seq_scan_tables: List[str] = []

    for ep in pasos_ejecutados or []:
        dur = getattr(ep, "duracion_ms", None)
        if dur is not None:
            try:
                duraciones_pasos.append(float(dur))
            except Exception:
                pass

        res = getattr(ep, "response_json", None)
        if not isinstance(res, dict):
            continue

        bench = res.get("benchmark")
        if isinstance(bench, dict):
            if bench.get("avg_ms") is not None:
                bench_avgs.append(float(bench["avg_ms"]))
            if bench.get("p95_ms") is not None:
                bench_p95s.append(float(bench["p95_ms"]))
            if bench.get("max_ms") is not None:
                bench_maxs.append(float(bench["max_ms"]))
            total_http_reqs += int(bench.get("iteraciones") or 0)
        elif isinstance(res.get("ui_metrics"), dict):
            uim = res["ui_metrics"]
            if uim.get("network_avg_ms"):
                bench_avgs.append(float(uim["network_avg_ms"]))
            if uim.get("network_p95_ms"):
                bench_p95s.append(float(uim["network_p95_ms"]))
            if uim.get("network_max_ms"):
                bench_maxs.append(float(uim["network_max_ms"]))
            total_http_reqs += int(uim.get("network_requests_count") or 0)
        elif res.get("status_code") is not None:
            total_http_reqs += 1

        exp = res.get("explain_analyze")
        if isinstance(exp, dict) and not exp.get("error"):
            if exp.get("execution_time_ms") is not None:
                sql_exec_ms = round(float(exp["execution_time_ms"]), 3)
            if "has_seq_scan" in exp:
                has_seq_scan = bool(exp["has_seq_scan"]) or bool(has_seq_scan)
            for t in exp.get("seq_scan_tables") or []:
                if t not in seq_scan_tables:
                    seq_scan_tables.append(t)

    duracion_total_ms = round(sum(duraciones_pasos), 2) if duraciones_pasos else 0.0
    avg_ms = (
        round(sum(bench_avgs) / len(bench_avgs), 2)
        if bench_avgs
        else (round(sum(duraciones_pasos) / len(duraciones_pasos), 2) if duraciones_pasos else 0.0)
    )
    p95_ms = round(max(bench_p95s), 2) if bench_p95s else (round(max(duraciones_pasos), 2) if duraciones_pasos else 0.0)
    max_ms = round(max(bench_maxs), 2) if bench_maxs else (round(max(duraciones_pasos), 2) if duraciones_pasos else 0.0)

    escenario = (
        ctx.get("escenario")
        or ctx.get("volumen_registros")
        or ctx.get("entorno_nombre")
        or "Estándar"
    )

    return {
        "escenario": str(escenario),
        "duracion_total_ms": duracion_total_ms,
        "avg_ms": avg_ms,
        "p95_ms": p95_ms,
        "max_ms": max_ms,
        "http_requests": total_http_reqs,
        "sql_execution_time_ms": sql_exec_ms,
        "has_seq_scan": has_seq_scan,
        "seq_scan_tables": seq_scan_tables,
        "cpu_max_pct": telemetria.get("cpu_max_pct"),
        "ram_max_pct": telemetria.get("ram_max_pct"),
        "pg_conexiones_activas_max": telemetria.get("pg_conexiones_activas_max"),
        "pg_conexiones_total_max": telemetria.get("pg_conexiones_total_max"),
    }
