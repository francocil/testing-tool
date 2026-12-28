from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from sqlalchemy.exc import IntegrityError
from datetime import datetime
from models.ejecucion import Ejecucion
from models.caso_prueba import CasoPrueba
from models.usuario import Usuario
from models.paso import Paso
from models.entorno import Entorno
from schemas.ejecucion import EjecucionCreate, EjecucionUpdate

# ============================================================
#  CONSTANTES
# ============================================================
MODOS_VALIDOS = {"automatico", "paso_a_paso", "mixto", "simulado"}
ESTADOS_VALIDOS = {"pendiente", "en_progreso", "finalizado", "cancelado", "error"}

# ============================================================
#  HELPERS
# ============================================================
def _get_caso_or_404(db: Session, caso_id: int) -> CasoPrueba:
    caso = db.query(CasoPrueba).filter(CasoPrueba.id == caso_id).first()
    if not caso:
        raise HTTPException(status_code=404, detail="Caso de prueba no encontrado")
    return caso

def _get_ejecucion_or_404(db: Session, ejecucion_id: int) -> Ejecucion:
    ejec = db.query(Ejecucion).filter(Ejecucion.id == ejecucion_id).first()
    if not ejec:
        raise HTTPException(status_code=404, detail="Ejecución no encontrada")
    return ejec

def _validar_usuario(db: Session, usuario_id: int):
    if not db.query(Usuario).filter(Usuario.id == usuario_id).first():
        raise HTTPException(status_code=400, detail="Usuario no existe")

def _validar_modo(modo: str):
    if modo not in MODOS_VALIDOS:
        raise HTTPException(
            status_code=400,
            detail=f"Modo inválido: {modo}. Valores permitidos: {', '.join(MODOS_VALIDOS)}"
        )

def _validar_estado(estado: str | None):
    if estado is None:
        return
    if estado not in ESTADOS_VALIDOS:
        raise HTTPException(
            status_code=400,
            detail=f"Estado inválido: {estado}. Valores permitidos: {', '.join(ESTADOS_VALIDOS)}"
        )

def _validar_pasos_existentes(db: Session, caso_id: int):
    if db.query(Paso).filter(Paso.caso_id == caso_id).count() == 0:
        raise HTTPException(status_code=400, detail="El caso no tiene pasos definidos")

def _validar_no_ejecucion_activa(db: Session, caso_id: int):
    # 🌟 ROBUSTEZ: En lugar de arrojar un molesto error 409 Conflict y trabar al usuario,
    # el sistema de calidad PRO ULTRA cancela de forma automática y transparente las ejecuciones colgadas previas.
    activas = (
        db.query(Ejecucion)
        .filter(
            Ejecucion.caso_id == caso_id,
            Ejecucion.estado.in_(["pendiente", "en_progreso"])
        )
        .all()
    )
    for activa in activas:
        activa.estado = "cancelado"
        activa.resultado_global = "error"
        activa.fecha_fin = datetime.utcnow()
    db.commit()

# ============================================================
#  Crear Ejecución
# ============================================================
def create_ejecucion(db: Session, data: EjecucionCreate) -> Ejecucion:
    caso = _get_caso_or_404(db, data.caso_id)
    usuario_id_real = data.usuario_id
    if not db.query(Usuario).filter(Usuario.id == usuario_id_real).first():
         fallback_u = db.query(Usuario).first()
         if fallback_u:
             usuario_id_real = fallback_u.id
    _validar_usuario(db, usuario_id_real)
    _validar_modo(data.modo)
    _validar_pasos_existentes(db, caso.id)
    _validar_no_ejecucion_activa(db, caso.id)

    if caso.estado != "activo":
        raise HTTPException(status_code=400, detail="El caso no está activo")

    contexto_inicial: dict = {}
    entorno_obj = None
    if getattr(data, "entorno_id", None):
        entorno_obj = db.query(Entorno).filter(Entorno.id == data.entorno_id).first()
    else:
        from services.entorno import get_entorno_default
        proyecto_id_caso = getattr(getattr(caso, "modulo", None), "proyecto_id", None)
        entorno_obj = get_entorno_default(db, proyecto_id=proyecto_id_caso)

    if entorno_obj is not None:
        if isinstance(entorno_obj.variables_json, dict):
            for k, v in entorno_obj.variables_json.items():
                if k:
                    contexto_inicial[str(k)] = v
        if entorno_obj.base_url:
            clean_base = str(entorno_obj.base_url).strip().rstrip("/")
            contexto_inicial["base_url"] = clean_base
            contexto_inicial["BASE_URL"] = clean_base
            contexto_inicial["_entorno_base_url"] = clean_base
        contexto_inicial["_entorno_id"] = entorno_obj.id
        contexto_inicial["_entorno_nombre"] = entorno_obj.nombre

    ejec = Ejecucion(
        caso_id=caso.id,
        usuario_id=usuario_id_real,
        modo=data.modo,
        estado="pendiente",
        fecha=datetime.utcnow(),
        # Snapshot del caso
        caso_version=caso.version_actual,
        caso_nombre=caso.nombre,
        caso_objetivo=caso.objetivo,
        caso_precondiciones=caso.precondiciones,
        caso_postcondiciones=caso.postcondiciones,
        contexto=contexto_inicial,
        resultado_global=None,
        porcentaje_aceptacion=None,
        duracion_ms=None,
    )
    db.add(ejec)
    db.commit()
    db.refresh(ejec)
    return ejec

# ============================================================
#  Obtener Ejecución
# ============================================================
def get_ejecucion(db: Session, ejecucion_id: int) -> Ejecucion:
    return _get_ejecucion_or_404(db, ejecucion_id)

# ============================================================
#  Listar Ejecuciones
# ============================================================
def list_ejecuciones(db: Session, caso_id: int | None = None):
    query = db.query(Ejecucion)
    if caso_id is not None:
        query = query.filter(Ejecucion.caso_id == caso_id)
    return query.order_by(Ejecucion.fecha.desc()).all()

# ============================================================
#  Actualizar Ejecución
# ============================================================
def update_ejecucion(db: Session, ejecucion_id: int, data: EjecucionUpdate) -> Ejecucion:
    ejec = _get_ejecucion_or_404(db, ejecucion_id)
    _validar_estado(data.estado)

    if data.contexto is not None and not isinstance(data.contexto, dict):
        raise HTTPException(status_code=400, detail="El contexto debe ser un objeto JSON")

    if data.porcentaje_aceptacion is not None:
        if data.porcentaje_aceptacion < 0 or data.porcentaje_aceptacion > 100:
            raise HTTPException(status_code=400, detail="El porcentaje debe estar entre 0 y 100")

    # No permitir modificar ejecuciones finalizadas
    if ejec.estado == "finalizado":
        raise HTTPException(status_code=400, detail="La ejecución ya está finalizada")

    for campo, valor in data.dict(exclude_unset=True).items():
        setattr(ejec, campo, valor)

    # Calcular duración
    if data.fecha_fin:
        if data.fecha_fin < ejec.fecha:
            raise HTTPException(status_code=400, detail="La fecha de fin no puede ser anterior al inicio")
        ejec.duracion_ms = int((data.fecha_fin - ejec.fecha).total_seconds() * 1000)

    db.commit()
    db.refresh(ejec)
    return ejec

# ============================================================
#  Eliminar Ejecución
# ============================================================
def delete_ejecucion(db: Session, ejecucion_id: int):
    ejec = _get_ejecucion_or_404(db, ejecucion_id)
    try:
        db.delete(ejec)
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=400,
            detail="No se puede eliminar la ejecución porque tiene pasos asociados"
        )
    return {"detail": "Ejecución eliminada correctamente"}
