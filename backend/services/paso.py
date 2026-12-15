from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from sqlalchemy.exc import IntegrityError
from models.paso import Paso
from models.paso_assert import PasoAssert
from models.caso_prueba import CasoPrueba
from models.my_api import Api
from schemas.paso import PasoCreate, PasoUpdate
from services.caso_prueba import incrementar_version_caso

TIPOS_VALIDOS = {"manual", "automatico", "mixto", "simulado", "sql", "script", "ui_playwright", "api"}

from sqlalchemy import text as sa_text

_COLUMN_ENSURED = False

def _ensure_detalle_adicional_column(db: Session):
    global _COLUMN_ENSURED
    if _COLUMN_ENSURED:
        return
    try:
        db.execute(sa_text("ALTER TABLE paso ADD COLUMN IF NOT EXISTS url VARCHAR(500);"))
        db.execute(sa_text("ALTER TABLE paso ADD COLUMN IF NOT EXISTS detalle_adicional TEXT;"))
        db.commit()
        _COLUMN_ENSURED = True
    except Exception:
        db.rollback()


def _validar_tipo(tipo: str | None):
    if tipo is None:
        return
    if tipo not in TIPOS_VALIDOS:
        raise HTTPException(
            status_code=400,
            detail=f"Tipo de paso inválido: {tipo}. Valores permitidos: {', '.join(TIPOS_VALIDOS)}"
        )

def _validar_caso(db: Session, caso_id: int):
    if not db.query(CasoPrueba).filter(CasoPrueba.id == caso_id).first():
        raise HTTPException(status_code=400, detail="El caso indicado no existe")

def _validar_api(db: Session, api_id: int | None):
    if api_id is None:
        return
    if not db.query(Api).filter(Api.id == api_id).first():
        raise HTTPException(status_code=400, detail="La API indicada no existe")

def _validar_orden(orden: int):
    if orden is None or orden < 1:
        raise HTTPException(status_code=400, detail="El orden debe ser un entero >= 1")

def _validar_json(valor, nombre: str):
    if valor is None:
        return
    if not isinstance(valor, (dict, list)):
        raise HTTPException(status_code=400, detail=f"{nombre} debe ser JSON válido")

def _validar_coherencia_tipo_api(tipo: str | None, api_id: int | None):
    if tipo == "automatico" and api_id is None:
        pass

def _guardar_asserts_memoria(db: Session, paso_id: int, asserts_lista: list):
    if asserts_lista is None:
        return
    
    db.query(PasoAssert).filter(PasoAssert.paso_id == paso_id).delete()
    
    for idx, a_data in enumerate(asserts_lista, 1):
        if not isinstance(a_data, dict):
            continue
        
        tel = a_data.get("responsable_telefono")
        tel_clean = str(tel).strip() if tel and str(tel).strip() else None
        
        nom = a_data.get("responsable_nombre")
        nom_clean = str(nom).strip() if nom and str(nom).strip() else None
        
        val_esp = a_data.get("valor_esperado")
        val_esp_str = str(val_esp) if val_esp is not None else None

        nuevo_assert = PasoAssert(
            paso_id=paso_id,
            tipo=a_data.get("tipo", "status_code"),
            expresion=a_data.get("expresion"),
            operador=a_data.get("operador", "equals"),
            valor_esperado=val_esp_str,
            mensaje_error=a_data.get("mensaje_error"),
            responsable_nombre=nom_clean,
            responsable_telefono=tel_clean,
            orden=a_data.get("orden", idx)
        )
        db.add(nuevo_assert)
    
    db.commit()

def get_paso(db: Session, paso_id: int) -> Paso:
    _ensure_detalle_adicional_column(db)
    paso = db.query(Paso).filter(Paso.id == paso_id).first()
    if not paso:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Paso no encontrado"
        )
    return paso

def get_pasos_por_caso(db: Session, caso_id: int):
    _ensure_detalle_adicional_column(db)
    return (
        db.query(Paso)
        .filter(Paso.caso_id == caso_id)
        .order_by(Paso.orden.asc())
        .all()
    )

def create_paso(db: Session, data: PasoCreate) -> Paso:
    _ensure_detalle_adicional_column(db)
    _validar_caso(db, data.caso_id)
    _validar_tipo(data.tipo)
    _validar_api(db, data.api_id)
    _validar_orden(data.orden)
    _validar_json(data.parametros_json, "parametros_json")
    _validar_json(data.extraccion_contexto, "extraccion_contexto")
    _validar_coherencia_tipo_api(data.tipo, data.api_id)

    existente = (
        db.query(Paso)
        .filter(
            Paso.caso_id == data.caso_id,
            Paso.orden == data.orden
        )
        .first()
    )
    if existente:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Ya existe un paso con orden {data.orden} en este caso."
        )

    paso = Paso(
        caso_id=data.caso_id,
        nombre=data.nombre.strip(),
        tipo=data.tipo,
        descripcion=data.descripcion,
        url=data.url,
        detalle_adicional=data.detalle_adicional,
        orden=data.orden,
        api_id=data.api_id,
        parametros_json=data.parametros_json,
        extraccion_contexto=data.extraccion_contexto,
        codigo_fuente=data.codigo_fuente,
    )
    db.add(paso)
    db.commit()
    db.refresh(paso)

    if getattr(data, "asserts_memoria", None):
        _guardar_asserts_memoria(db, paso.id, data.asserts_memoria)

    incrementar_version_caso(db, paso.caso_id)
    return paso

def update_paso(db: Session, paso_id: int, data: PasoUpdate) -> Paso:
    paso = get_paso(db, paso_id)
    if data.tipo is not None:
        _validar_tipo(data.tipo)
    if data.api_id is not None:
        _validar_api(db, data.api_id)
    if data.orden is not None:
        _validar_orden(data.orden)
    if data.parametros_json is not None:
        _validar_json(data.parametros_json, "parametros_json")
    if data.extraccion_contexto is not None:
        _validar_json(data.extraccion_contexto, "extraccion_contexto")

    tipo_final = data.tipo if data.tipo is not None else paso.tipo
    api_final = data.api_id if data.api_id is not None else paso.api_id
    _validar_coherencia_tipo_api(tipo_final, api_final)

    if data.orden is not None and data.orden != paso.orden:
        existente = (
            db.query(Paso)
            .filter(
                Paso.caso_id == paso.caso_id,
                Paso.orden == data.orden,
                Paso.id != paso.id
            )
            .first()
        )
        if existente:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Ya existe un paso con orden {data.orden} en este caso."
            )

    update_dict = data.dict(exclude_unset=True)
    asserts_mem = update_dict.pop("asserts_memoria", None)

    for campo, valor in update_dict.items():
        setattr(paso, campo, valor)

    db.commit()
    db.refresh(paso)

    if asserts_mem is not None:
        _guardar_asserts_memoria(db, paso.id, asserts_mem)

    incrementar_version_caso(db, paso.caso_id)
    return paso

def delete_paso(db: Session, paso_id: int):
    paso = get_paso(db, paso_id)
    caso_id = paso.caso_id
    try:
        db.delete(paso)
        db.commit()
        incrementar_version_caso(db, caso_id)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=400,
            detail="No se puede eliminar el paso porque tiene elementos asociados"
        )
    return True
