from datetime import datetime
from fastapi import APIRouter, Depends, Response, HTTPException, Body, Header, Query, Request, status
from sqlalchemy.orm import Session, joinedload
from db.session import get_db

# Servicios de Ejecución
from services.ejecucion import (
    get_ejecucion,
    list_ejecuciones,
    create_ejecucion,
    update_ejecucion,
    delete_ejecucion,
)

# Motor de ejecución (real, siguiente paso, manual)
from services.motor_ejecucion import (
    ejecutar_ejecucion,
    ejecutar_siguiente_paso,
    registrar_paso_manual
)

# Schemas Pydantic
from schemas.ejecucion import EjecucionCreate, EjecucionUpdate, Ejecucion, EjecucionResolucionRequest
from schemas.ejecucion_paso import ManualResult   # ✔ Schema para pasos manuales

# Modelos SQLAlchemy
from models.ejecucion import Ejecucion as EjecucionModel
from models.ejecucion_paso import EjecucionPaso
from models.paso import Paso
from models.caso_prueba import CasoPrueba
from models.parametro import Parametro
from models.usuario import Usuario

# Permisos y autenticación
from core.auth import get_current_user
from core.permissions import require_permission

router = APIRouter(prefix="/ejecuciones", tags=["Ejecuciones"])

# ============================================================
# LISTAR EJECUCIONES
# ============================================================

@router.get(
    "/",
    response_model=list[Ejecucion],
    dependencies=[Depends(require_permission("ejecucion_ver_todos"))]
)
def listar_ejecuciones(db: Session = Depends(get_db)):
    return list_ejecuciones(db)

@router.get(
    "/by-caso/{caso_id}",
    response_model=list[Ejecucion],
    dependencies=[Depends(require_permission("ejecucion_ver_todos"))]
)
def listar_ejecuciones_por_caso(caso_id: int, db: Session = Depends(get_db)):
    return list_ejecuciones(db, caso_id)

# ============================================================
# OBTENER EJECUCIÓN POR ID
# ============================================================

@router.get(
    "/{ejecucion_id}",
    response_model=Ejecucion,
    dependencies=[Depends(require_permission("ejecucion_ver_todos"))]
)
def obtener_ejecucion(ejecucion_id: int, db: Session = Depends(get_db)):
    return get_ejecucion(db, ejecucion_id)

# ============================================================
# CREAR EJECUCIÓN
# ============================================================

@router.post(
    "/",
    response_model=Ejecucion,
    status_code=201,
    dependencies=[Depends(require_permission("ejecucion_crear"))]
)
def crear_ejecucion_endpoint(data: EjecucionCreate, db: Session = Depends(get_db)):
    return create_ejecucion(db, data)

# ============================================================
# ACTUALIZAR EJECUCIÓN
# ============================================================

@router.put(
    "/{ejecucion_id}",
    response_model=Ejecucion,
    dependencies=[Depends(require_permission("ejecucion_editar"))]
)
def actualizar_ejecucion_endpoint(ejecucion_id: int, data: EjecucionUpdate, db: Session = Depends(get_db)):
    return update_ejecucion(db, ejecucion_id, data)

# ============================================================
# ELIMINAR EJECUCIÓN
# ============================================================

@router.delete(
    "/{ejecucion_id}",
    status_code=204,
    dependencies=[Depends(require_permission("ejecucion_eliminar"))]
)
def eliminar_ejecucion_endpoint(ejecucion_id: int, db: Session = Depends(get_db)):
    delete_ejecucion(db, ejecucion_id)
    return Response(status_code=204)

# ============================================================
# MARCAR EJECUCIÓN FALLIDA COMO RESUELTA POR DESARROLLADOR
# ============================================================

@router.post(
    "/{ejecucion_id}/resolver",
    response_model=Ejecucion,
    dependencies=[Depends(require_permission("ejecucion_marcar_resuelto"))]
)
def resolver_ejecucion_endpoint(
    ejecucion_id: int,
    payload: EjecucionResolucionRequest,
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(get_current_user),
):
    ejec = get_ejecucion(db, ejecucion_id)
    if (ejec.estado or "").lower() != "finalizado":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Solo se puede marcar como resuelta una ejecución finalizada.",
        )

    estado_val = (payload.estado_resolucion or "resuelto_dev").strip().lower()
    if estado_val not in ("resuelto_dev", "pendiente"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="estado_resolucion inválido. Valores permitidos: resuelto_dev, pendiente.",
        )

    comentario_limpio = (payload.comentario or "").strip()
    if estado_val == "resuelto_dev" and len(comentario_limpio) < 3:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Debes ingresar un comentario explicando la resolución.",
        )

    ejec.estado_resolucion = estado_val
    ejec.comentario_resolucion = comentario_limpio if estado_val == "resuelto_dev" else None
    ejec.resuelto_por_usuario_id = current_user.id if estado_val == "resuelto_dev" else None
    ejec.fecha_resolucion = datetime.utcnow() if estado_val == "resuelto_dev" else None

    db.commit()
    db.refresh(ejec)
    return ejec

# ============================================================
# EJECUTAR EJECUCIÓN COMPLETA
# ============================================================

@router.post(
    "/{ejecucion_id}/ejecutar",
    response_model=Ejecucion,
    dependencies=[Depends(require_permission("ejecucion_ejecutar"))]
)
def ejecutar_ejecucion_endpoint(ejecucion_id: int, db: Session = Depends(get_db)):
    return ejecutar_ejecucion(db, ejecucion_id)

# ============================================================
# EJECUTAR SIGUIENTE PASO
# ============================================================

@router.post(
    "/{ejecucion_id}/siguiente-paso",
    response_model=Ejecucion,
    dependencies=[Depends(require_permission("ejecucion_ejecutar"))]
)
def ejecutar_siguiente_paso_endpoint(ejecucion_id: int, db: Session = Depends(get_db)):
    return ejecutar_siguiente_paso(db, ejecucion_id)

# ============================================================
# REGISTRAR PASO MANUAL
# ============================================================

@router.post(
    "/{ejecucion_id}/pasos/{paso_id}/manual",
    response_model=Ejecucion,
    dependencies=[Depends(require_permission("ejecucion_registrar_manual"))]
)
def registrar_paso_manual_endpoint(
    ejecucion_id: int,
    paso_id: int,
    data: ManualResult = Body(...),
    db: Session = Depends(get_db)
):
    registrar_paso_manual(db, ejecucion_id, paso_id, data.estado, data.resultado_texto)
    return get_ejecucion(db, ejecucion_id)

# ============================================================
# WEBHOOK TRIGGERS PARA CI/CD (Task 146)
# ============================================================

@router.post(
    "/trigger/{caso_id}",
    response_model=dict,
    summary="Webhook Trigger para CI/CD por Caso de Prueba"
)
def trigger_ejecucion_caso(
    caso_id: int,
    request: Request,
    api_key: str | None = Header(None, alias="X-API-Key"),
    key_param: str | None = Query(None, alias="api_key"),
    db: Session = Depends(get_db)
):
    """
    Ejecuta un caso de prueba de forma headless síncrona para integración con CI/CD (Jenkins, GitHub Actions, GitLab CI).
    Soporta autenticación mediante cabecera X-API-Key o query param api_key.
    """
    clave_ingresada = api_key or key_param
    clave_configurada = "testing_tool_cicd_key_2026"

    param_db = db.query(Parametro).filter(Parametro.clave == "WEBHOOK_API_KEY").first()
    if param_db and param_db.valor:
        clave_configurada = param_db.valor

    if clave_ingresada != clave_configurada:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Clave API de Webhook CI/CD inválida o ausente."
        )

    caso = db.query(CasoPrueba).filter(CasoPrueba.id == caso_id).first()
    if not caso:
        raise HTTPException(status_code=404, detail="Caso de prueba no encontrado.")

    nueva_ejec = create_ejecucion(
        db,
        EjecucionCreate(
            caso_id=caso_id,
            usuario_id=caso.asignado_a_usuario_id or 1,
            modo="automatico"
        )
    )

    ejec_final = ejecutar_ejecucion(db, nueva_ejec.id)

    pasos_detalle = []
    for ep in ejec_final.pasos:
        pasos_detalle.append({
            "paso_id": ep.paso_id,
            "orden": ep.paso_orden,
            "nombre": ep.paso_nombre,
            "tipo_resultado": ep.tipo_resultado,
            "duracion_ms": ep.duracion_ms,
            "errores": ep.errores_json or []
        })

    return {
        "ok": ejec_final.resultado_global == "ok",
        "status": "success",
        "resultado_global": ejec_final.resultado_global or "error",
        "porcentaje_aceptacion_real": ejec_final.porcentaje_aceptacion or 0.0,
        "porcentaje_aceptacion_requerido": caso.porcentaje_aceptacion or 0.0,
        "ejecucion_id": ejec_final.id,
        "caso_id": caso.id,
        "caso_nombre": caso.nombre,
        "duracion_ms": ejec_final.duracion_ms,
        "pasos_totales": len(ejec_final.pasos),
        "pasos_exitosos": sum(1 for ep in ejec_final.pasos if ep.tipo_resultado in ("ok", "simulado", "manual_ok")),
        "pasos_fallidos": sum(1 for ep in ejec_final.pasos if ep.tipo_resultado not in ("ok", "simulado", "manual_ok")),
        "pasos_detalle": pasos_detalle
    }


@router.post(
    "/trigger/modulo/{modulo_id}",
    response_model=dict,
    summary="Webhook Trigger para CI/CD por Módulo Completo"
)
def trigger_ejecucion_modulo(
    modulo_id: int,
    request: Request,
    api_key: str | None = Header(None, alias="X-API-Key"),
    key_param: str | None = Query(None, alias="api_key"),
    db: Session = Depends(get_db)
):
    """
    Ejecuta secuencialmente todos los casos de prueba activos de un módulo para CI/CD.
    """
    clave_ingresada = api_key or key_param
    clave_configurada = "testing_tool_cicd_key_2026"

    param_db = db.query(Parametro).filter(Parametro.clave == "WEBHOOK_API_KEY").first()
    if param_db and param_db.valor:
        clave_configurada = param_db.valor

    if clave_ingresada != clave_configurada:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Clave API de Webhook CI/CD inválida o ausente."
        )

    casos = db.query(CasoPrueba).filter(CasoPrueba.modulo_id == modulo_id, CasoPrueba.estado == "activo").all()
    if not casos:
        raise HTTPException(status_code=404, detail="No se encontraron casos de prueba activos en el módulo.")

    resultados_casos = []
    totales_ejecutados = 0
    totales_exitosos = 0

    for c in casos:
        try:
            nueva_ejec = create_ejecucion(
                db,
                EjecucionCreate(
                    caso_id=c.id,
                    usuario_id=c.asignado_a_usuario_id or 1,
                    modo="automatico"
                )
            )
            ejec_final = ejecutar_ejecucion(db, nueva_ejec.id)
            is_ok = ejec_final.resultado_global == "ok"
            totales_ejecutados += 1
            if is_ok:
                totales_exitosos += 1

            resultados_casos.append({
                "caso_id": c.id,
                "caso_nombre": c.nombre,
                "ejecucion_id": ejec_final.id,
                "resultado_global": ejec_final.resultado_global,
                "porcentaje_aceptacion": ejec_final.porcentaje_aceptacion
            })
        except Exception as ex:
            resultados_casos.append({
                "caso_id": c.id,
                "caso_nombre": c.nombre,
                "error": str(ex)
            })

    return {
        "ok": totales_exitosos == totales_ejecutados and totales_ejecutados > 0,
        "status": "success",
        "modulo_id": modulo_id,
        "casos_totales": len(casos),
        "casos_ejecutados": totales_ejecutados,
        "casos_exitosos": totales_exitosos,
        "casos_fallidos": totales_ejecutados - totales_exitosos,
        "resultados": resultados_casos
    }


# ============================================================
# Exportación Técnica de Ejecución (Task 35)
# ============================================================

@router.get(
    "/{ejecucion_id}/export-tecnico",
    response_model=dict
)
def export_tecnico_ejecucion(ejecucion_id: int, db: Session = Depends(get_db)):
    ejecucion = (
        db.query(EjecucionModel)
        .options(
            joinedload(EjecucionModel.pasos)
            .joinedload(EjecucionPaso.paso)
            .joinedload(Paso.parametros),
        )
        .filter(EjecucionModel.id == ejecucion_id)
        .first()
    )

    if not ejecucion:
        raise HTTPException(status_code=404, detail="Ejecución no encontrada")

    pasos_export = []
    for ep in ejecucion.pasos:
        pasos_export.append({
            "id": ep.id,
            "paso_id": ep.paso_id,
            "tipo_resultado": ep.tipo_resultado,
            "request_json": ep.request_json,
            "response_json": ep.response_json,
            "asserts_snapshot": ep.asserts_snapshot,
            "parametros_snapshot": ep.parametros_snapshot,
            "auditoria_json": ep.auditoria_json,
            "errores_json": ep.errores_json,
            "valor_obtenido": ep.valor_obtenido,
            "duracion_ms": ep.duracion_ms,
            "fecha": ep.fecha.isoformat() if ep.fecha else None,
        })

    return {
        "ejecucion": {
            "id": ejecucion.id,
            "caso_id": ejecucion.caso_id,
            "estado": ejecucion.estado,
            "modo": ejecucion.modo,
            "fecha_inicio": ejecucion.fecha_inicio.isoformat() if ejecucion.fecha_inicio else None,
            "fecha_fin": ejecucion.fecha_fin.isoformat() if ejecucion.fecha_fin else None,
            "resultado_global": ejecucion.resultado_global,
            "porcentaje_aceptacion": ejecucion.porcentaje_aceptacion,
        },
        "pasos": pasos_export,
        "contexto_final": ejecucion.contexto or {},
    }


# ============================================================
# Exportación Funcional de Ejecución (Task 36)
# ============================================================

@router.get(
    "/{ejecucion_id}/export-funcional",
    response_model=dict
)
def export_funcional_ejecucion(ejecucion_id: int, db: Session = Depends(get_db)):
    ejecucion = (
        db.query(EjecucionModel)
        .options(
            joinedload(EjecucionModel.pasos)
            .joinedload(EjecucionPaso.paso)
            .joinedload(Paso.parametros)
        )
        .filter(EjecucionModel.id == ejecucion_id)
        .first()
    )

    if not ejecucion:
        raise HTTPException(status_code=404, detail="Ejecución no encontrada")

    pasos_funcionales = []
    for ep in ejecucion.pasos:
        paso = ep.paso
        if ep.tipo_resultado in ("ok", "simulado", "manual_ok"):
            mensaje = "Paso ejecutado correctamente"
        elif ep.tipo_resultado == "fallo_assert":
            mensaje = "Validación funcional fallida"
        elif ep.tipo_resultado == "error":
            mensaje = "Error funcional en la ejecución del paso"
        elif ep.tipo_resultado == "error_tecnico":
            mensaje = "Error técnico en la ejecución del paso"
        else:
            mensaje = "Paso pendiente o sin ejecutar"

        pasos_funcionales.append({
            "paso_id": ep.paso_id,
            "orden": paso.orden if paso else 0,
            "nombre": paso.nombre if paso else "",
            "estado": ep.tipo_resultado,
            "mensaje": mensaje,
            "duracion_ms": ep.duracion_ms,
        })

    return {
        "ejecucion_id": ejecucion.id,
        "caso_id": ejecucion.caso_id,
        "caso_nombre": ejecucion.caso_nombre,
        "estado": ejecucion.estado,
        "resultado_global": ejecucion.resultado_global,
        "porcentaje_aceptacion": ejecucion.porcentaje_aceptacion,
        "fecha_inicio": ejecucion.fecha_inicio.isoformat() if ejecucion.fecha_inicio else None,
        "fecha_fin": ejecucion.fecha_fin.isoformat() if ejecucion.fecha_fin else None,
        "contexto_final": ejecucion.contexto or {},
        "pasos": pasos_funcionales,
    }


# ============================================================
# Comparador de Rendimiento Multi-Escenario (Etapa 3)
# ============================================================

@router.get(
    "/caso/{caso_id}/comparador-rendimiento",
    response_model=dict,
    dependencies=[Depends(require_permission("ejecucion_ver_todos"))],
)
def comparador_rendimiento_caso(
    caso_id: int,
    limit: int = 20,
    db: Session = Depends(get_db),
):
    from services.telemetria_service import calcular_resumen_rendimiento_ejecucion

    limit_safe = max(2, min(50, int(limit or 20)))
    ejecuciones = (
        db.query(EjecucionModel)
        .options(joinedload(EjecucionModel.pasos))
        .filter(EjecucionModel.caso_id == caso_id)
        .order_by(EjecucionModel.id.desc())
        .limit(limit_safe)
        .all()
    )

    items = []
    for ej in reversed(ejecuciones):
        ctx = ej.contexto if isinstance(ej.contexto, dict) else {}
        resumen = ctx.get("resumen_rendimiento")
        if not isinstance(resumen, dict):
            resumen = calcular_resumen_rendimiento_ejecucion(ej, ej.pasos or [], contexto=ctx)

        items.append({
            "ejecucion_id": ej.id,
            "fecha": ej.fecha_inicio.isoformat() if ej.fecha_inicio else None,
            "estado": ej.estado,
            "resultado_global": ej.resultado_global,
            "porcentaje_aceptacion": ej.porcentaje_aceptacion,
            "escenario": resumen.get("escenario") or "Estándar",
            "duracion_total_ms": resumen.get("duracion_total_ms", 0.0),
            "avg_ms": resumen.get("avg_ms", 0.0),
            "p95_ms": resumen.get("p95_ms", 0.0),
            "max_ms": resumen.get("max_ms", 0.0),
            "http_requests": resumen.get("http_requests", 0),
            "sql_execution_time_ms": resumen.get("sql_execution_time_ms"),
            "has_seq_scan": resumen.get("has_seq_scan"),
            "seq_scan_tables": resumen.get("seq_scan_tables") or [],
            "cpu_max_pct": resumen.get("cpu_max_pct"),
            "ram_max_pct": resumen.get("ram_max_pct"),
            "pg_conexiones_activas_max": resumen.get("pg_conexiones_activas_max"),
            "pg_conexiones_total_max": resumen.get("pg_conexiones_total_max"),
        })

    return {
        "caso_id": caso_id,
        "total_ejecuciones": len(items),
        "ejecuciones": items,
    }


# ============================================================
# Enjambre de Bots / Usuarios Virtuales (Fase 1)
# ============================================================

from typing import Optional
from pydantic import BaseModel, Field


class EnjambreBotsRequest(BaseModel):
    cantidad_bots: int = Field(default=3, ge=1, le=200)
    concurrencia_max: int = Field(default=3, ge=1, le=50)
    ramp_up_ms: int = Field(default=400, ge=0, le=60000)
    entorno_id: Optional[int] = None
    perfiles_red: list[str] = Field(default_factory=lambda: ["fibra", "4g", "3g"])
    ubicaciones: list[str] = Field(default_factory=lambda: ["tucuman_capital", "tafi_del_valle"])
    dispositivos: list[str] = Field(default_factory=lambda: ["desktop"])
    proxies: list[str] = Field(default_factory=list)
    pool_credenciales: list[dict[str, str]] = Field(default_factory=list)


class BotPerfilCreateRequest(BaseModel):
    tipo: str  # 'red' | 'ubicacion' | 'dispositivo'
    clave: Optional[str] = None
    etiqueta: str
    config_json: dict = Field(default_factory=dict)
    activo: bool = True
    orden: int = 100


class BotPerfilUpdateRequest(BaseModel):
    etiqueta: Optional[str] = None
    config_json: Optional[dict] = None
    activo: Optional[bool] = None
    orden: Optional[int] = None


class BotLimitesUpdateRequest(BaseModel):
    max_playwright: Optional[int] = Field(default=None, ge=1, le=50)
    max_concurrencia_playwright: Optional[int] = Field(default=None, ge=1, le=20)
    max_api: Optional[int] = Field(default=None, ge=1, le=200)
    max_concurrencia_api: Optional[int] = Field(default=None, ge=1, le=50)
    max_ramp_up_ms: Optional[int] = Field(default=None, ge=0, le=60000)


class BotEscenarioSaveRequest(BaseModel):
    escenario_id: Optional[int] = None
    nombre: str
    config_json: dict = Field(default_factory=dict)


@router.get(
    "/enjambre/presets",
    response_model=dict,
    dependencies=[Depends(require_permission("ejecucion_ver_todos"))],
)
def listar_presets_enjambre(db: Session = Depends(get_db)):
    from services.bot_swarm_service import obtener_presets_enjambre
    return obtener_presets_enjambre(db)


@router.get(
    "/enjambre/perfiles",
    response_model=list[dict],
    dependencies=[Depends(require_permission("ejecucion_ver_todos"))],
)
def api_listar_perfiles_bot(tipo: Optional[str] = None, db: Session = Depends(get_db)):
    from services.bot_swarm_service import listar_perfiles_bot
    return listar_perfiles_bot(db, tipo=tipo)


@router.post(
    "/enjambre/perfiles",
    response_model=dict,
    dependencies=[Depends(require_permission("ejecucion_ejecutar"))],
)
def api_crear_perfil_bot(payload: BotPerfilCreateRequest, db: Session = Depends(get_db)):
    from services.bot_swarm_service import crear_perfil_bot
    return crear_perfil_bot(
        db=db,
        tipo=payload.tipo,
        etiqueta=payload.etiqueta,
        config_json=payload.config_json,
        clave=payload.clave,
        activo=payload.activo,
        orden=payload.orden,
    )


@router.put(
    "/enjambre/perfiles/{perfil_id}",
    response_model=dict,
    dependencies=[Depends(require_permission("ejecucion_ejecutar"))],
)
def api_actualizar_perfil_bot(
    perfil_id: int,
    payload: BotPerfilUpdateRequest,
    db: Session = Depends(get_db),
):
    from services.bot_swarm_service import actualizar_perfil_bot
    return actualizar_perfil_bot(
        db=db,
        perfil_id=perfil_id,
        etiqueta=payload.etiqueta,
        config_json=payload.config_json,
        activo=payload.activo,
        orden=payload.orden,
    )


@router.delete(
    "/enjambre/perfiles/{perfil_id}",
    response_model=dict,
    dependencies=[Depends(require_permission("ejecucion_ejecutar"))],
)
def api_eliminar_perfil_bot(perfil_id: int, db: Session = Depends(get_db)):
    from services.bot_swarm_service import eliminar_perfil_bot
    return eliminar_perfil_bot(db, perfil_id)


@router.put(
    "/enjambre/limites",
    response_model=dict,
    dependencies=[Depends(require_permission("ejecucion_ejecutar"))],
)
def api_actualizar_limites_bot(payload: BotLimitesUpdateRequest, db: Session = Depends(get_db)):
    from services.bot_swarm_service import actualizar_limites_bots
    return actualizar_limites_bots(db, payload.model_dump(exclude_none=True))


@router.get(
    "/caso/{caso_id}/enjambre/escenarios",
    response_model=list[dict],
    dependencies=[Depends(require_permission("ejecucion_ver_todos"))],
)
def api_listar_escenarios_bot(caso_id: int, db: Session = Depends(get_db)):
    from services.bot_swarm_service import listar_escenarios_bot
    return listar_escenarios_bot(db, caso_id)


@router.post(
    "/caso/{caso_id}/enjambre/escenarios",
    response_model=dict,
    dependencies=[Depends(require_permission("ejecucion_ejecutar"))],
)
def api_guardar_escenario_bot(
    caso_id: int,
    payload: BotEscenarioSaveRequest,
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(get_current_user),
):
    from services.bot_swarm_service import guardar_escenario_bot
    return guardar_escenario_bot(
        db=db,
        caso_id=caso_id,
        nombre=payload.nombre,
        config_json=payload.config_json,
        usuario_id=current_user.id,
        escenario_id=payload.escenario_id,
    )


@router.delete(
    "/enjambre/escenarios/{escenario_id}",
    response_model=dict,
    dependencies=[Depends(require_permission("ejecucion_ejecutar"))],
)
def api_eliminar_escenario_bot(escenario_id: int, db: Session = Depends(get_db)):
    from services.bot_swarm_service import eliminar_escenario_bot
    return eliminar_escenario_bot(db, escenario_id)


@router.post(
    "/caso/{caso_id}/enjambre",
    response_model=dict,
    dependencies=[Depends(require_permission("ejecucion_ejecutar"))],
)
def lanzar_enjambre_bots(
    caso_id: int,
    payload: EnjambreBotsRequest,
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(get_current_user),
):
    from services.bot_swarm_service import ejecutar_enjambre_bots

    return ejecutar_enjambre_bots(
        db=db,
        caso_id=caso_id,
        usuario_id=current_user.id,
        cantidad_bots=payload.cantidad_bots,
        concurrencia_max=payload.concurrencia_max,
        ramp_up_ms=payload.ramp_up_ms,
        entorno_id=payload.entorno_id,
        perfiles_red=payload.perfiles_red,
        ubicaciones=payload.ubicaciones,
        dispositivos=payload.dispositivos,
        proxies=payload.proxies,
        pool_credenciales=payload.pool_credenciales,
    )
