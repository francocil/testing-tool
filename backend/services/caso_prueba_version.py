from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from datetime import datetime

from models.caso_prueba_version import CasoPruebaVersion
from models.caso_prueba import CasoPrueba
from models.paso import Paso
from schemas.caso_prueba_version import (
    CasoPruebaVersionCreate,
    CasoPruebaVersionUpdate
)

def _generar_pasos_snapshot(db: Session, caso_id: int) -> list[dict]:
    pasos = db.query(Paso).filter(Paso.caso_id == caso_id).order_by(Paso.orden.asc()).all()
    snapshot = []
    for p in pasos:
        asserts_snap = []
        for a in (getattr(p, "asserts", []) or []):
            asserts_snap.append({
                "id": a.id,
                "tipo": a.tipo,
                "expresion": a.expresion,
                "operador": a.operador,
                "valor_esperado": a.valor_esperado,
                "mensaje_error": a.mensaje_error,
                "orden": a.orden
            })
        snapshot.append({
            "id": p.id,
            "orden": p.orden,
            "nombre": p.nombre,
            "tipo": p.tipo,
            "descripcion": p.descripcion,
            "api_id": p.api_id,
            "parametros_json": p.parametros_json,
            "codigo_fuente": p.codigo_fuente,
            "asserts": asserts_snap
        })
    return snapshot

def get_caso_prueba_versiones(db: Session, caso_id: int | None = None) -> list[CasoPruebaVersion]:
    query = db.query(CasoPruebaVersion)
    if caso_id:
        query = query.filter(CasoPruebaVersion.caso_id == caso_id)
    return query.order_by(CasoPruebaVersion.nro_version.desc()).all()

def get_caso_prueba_version(db: Session, version_id: int) -> CasoPruebaVersion:
    version = db.query(CasoPruebaVersion).filter(CasoPruebaVersion.id == version_id).first()
    if not version:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Versión de caso de prueba no encontrada"
        )
    return version

def create_caso_prueba_version(db: Session, data: CasoPruebaVersionCreate) -> CasoPruebaVersion:
    pasos_snap = data.pasos_snapshot or _generar_pasos_snapshot(db, data.caso_id)
    nueva = CasoPruebaVersion(
        caso_id=data.caso_id,
        nro_version=data.nro_version,
        objetivo=data.objetivo,
        porcentaje_aceptacion=data.porcentaje_aceptacion,
        pasos_snapshot=pasos_snap
    )
    db.add(nueva)
    db.commit()
    db.refresh(nueva)
    return nueva

def update_caso_prueba_version(db: Session, version_id: int, data: CasoPruebaVersionUpdate) -> CasoPruebaVersion:
    version = get_caso_prueba_version(db, version_id)
    if data.objetivo is not None:
        version.objetivo = data.objetivo
    if data.porcentaje_aceptacion is not None:
        version.porcentaje_aceptacion = data.porcentaje_aceptacion
    if data.pasos_snapshot is not None:
        version.pasos_snapshot = data.pasos_snapshot
    db.commit()
    db.refresh(version)
    return version

def delete_caso_prueba_version(db: Session, version_id: int) -> None:
    version = get_caso_prueba_version(db, version_id)
    db.delete(version)
    db.commit()

def rollback_caso_prueba(db: Session, version_id: int):
    v_historia = get_caso_prueba_version(db, version_id)
    caso = db.query(CasoPrueba).filter(CasoPrueba.id == v_historia.caso_id).first()
    if not caso:
        raise HTTPException(status_code=404, detail="El caso original ya no existe.")

    caso.objetivo = v_historia.objetivo
    caso.porcentaje_aceptacion = v_historia.porcentaje_aceptacion
    caso.version_actual += 1

    pasos_snap = v_historia.pasos_snapshot or _generar_pasos_snapshot(db, caso.id)

    nueva_v = CasoPruebaVersion(
        caso_id=caso.id,
        nro_version=caso.version_actual,
        objetivo=caso.objetivo,
        porcentaje_aceptacion=caso.porcentaje_aceptacion,
        fecha=datetime.utcnow(),
        pasos_snapshot=pasos_snap
    )
    db.add(nueva_v)
    db.commit()
    db.refresh(caso)

    return {
        "ok": True,
        "msg": f"Caso restaurado a la versión {v_historia.nro_version}.",
        "caso_id": caso.id,
        "nro_version_nueva": caso.version_actual
    }
