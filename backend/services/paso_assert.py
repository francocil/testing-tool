import logging
from typing import Optional, List, Any
from sqlalchemy.orm import Session
from fastapi import HTTPException

from models.paso_assert import PasoAssert
from models.paso import Paso
from schemas.paso_assert import PasoAssertCreate, PasoAssertUpdate
from services.caso_prueba import incrementar_version_caso

logger = logging.getLogger("paso_assert_service")

# ============================================================
#  HELPERS DE VALIDACIÓN
# ============================================================

def _get_assert_or_404(db: Session, assert_id: int) -> PasoAssert:
    a = db.query(PasoAssert).filter(PasoAssert.id == assert_id).first()
    if not a:
        raise HTTPException(status_code=404, detail="Assert no encontrado")
    return a

def _validar_paso(db: Session, paso_id: int):
    if not db.query(Paso).filter(Paso.id == paso_id).first():
        raise HTTPException(status_code=400, detail="El paso indicado no existe")

# ============================================================
#  GETTERS
# ============================================================

def get_assert(db: Session, assert_id: int) -> PasoAssert:
    return _get_assert_or_404(db, assert_id)

def list_asserts_by_paso(db: Session, paso_id: int) -> List[PasoAssert]:
    _validar_paso(db, paso_id)
    return (
        db.query(PasoAssert)
        .filter(PasoAssert.paso_id == paso_id)
        .order_by(PasoAssert.orden.asc())
        .all()
    )

def get_asserts_por_paso(db: Session, paso_id: int) -> List[PasoAssert]:
    return list_asserts_by_paso(db, paso_id)

# ============================================================
#  CREAR
# ============================================================

def create_assert(db: Session, data: PasoAssertCreate) -> PasoAssert:
    _validar_paso(db, data.paso_id)
    paso = db.query(Paso).filter(Paso.id == data.paso_id).first()

    raw_orden = getattr(data, "orden", 1)
    final_orden: int = 1
    if isinstance(raw_orden, int):
        final_orden = raw_orden
    elif isinstance(raw_orden, str) and raw_orden.isdigit():
        final_orden = int(raw_orden)

    nuevo = PasoAssert(
        paso_id=data.paso_id,
        tipo=data.tipo,
        expresion=data.expresion,
        operador=data.operador,
        valor_esperado=data.valor_esperado,
        mensaje_error=data.mensaje_error,
        responsable_nombre=getattr(data, "responsable_nombre", None),
        responsable_telefono=getattr(data, "responsable_telefono", None),
        orden=final_orden,
    )

    db.add(nuevo)
    db.commit()
    db.refresh(nuevo)

    if paso and paso.caso_id:
        incrementar_version_caso(db, paso.caso_id)

    return nuevo

# ============================================================
#  ACTUALIZAR
# ============================================================

def update_assert(db: Session, assert_id: int, data: PasoAssertUpdate) -> PasoAssert:
    a = _get_assert_or_404(db, assert_id)
    paso = db.query(Paso).filter(Paso.id == a.paso_id).first()

    if data.tipo is not None:
        a.tipo = data.tipo
    if data.expresion is not None:
        a.expresion = data.expresion
    if data.operador is not None:
        a.operador = data.operador
    if data.valor_esperado is not None:
        a.valor_esperado = data.valor_esperado
    if data.mensaje_error is not None:
        a.mensaje_error = data.mensaje_error
    if data.responsable_nombre is not None:
        a.responsable_nombre = data.responsable_nombre
    if data.responsable_telefono is not None:
        a.responsable_telefono = data.responsable_telefono

    raw_orden = getattr(data, "orden", None)
    if raw_orden is not None:
        if isinstance(raw_orden, int):
            a.orden = raw_orden
        elif isinstance(raw_orden, str) and raw_orden.isdigit():
            a.orden = int(raw_orden)

    db.commit()
    db.refresh(a)

    if paso and paso.caso_id:
        incrementar_version_caso(db, paso.caso_id)

    return a

# ============================================================
#  ELIMINAR
# ============================================================

def delete_assert(db: Session, assert_id: int) -> dict:
    a = _get_assert_or_404(db, assert_id)
    paso = db.query(Paso).filter(Paso.id == a.paso_id).first()
    caso_id = paso.caso_id if paso else None

    db.delete(a)
    db.commit()

    if caso_id:
        incrementar_version_caso(db, caso_id)

    return {"detail": "Assert eliminado correctamente"}