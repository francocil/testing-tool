#cod: backend\services\entorno.py
from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from models.entorno import Entorno
from schemas.entorno import EntornoCreate, EntornoUpdate

def get_entornos(db: Session) -> list[Entorno]:
    return db.query(Entorno).order_by(Entorno.es_default.desc(), Entorno.nombre.asc()).all()

def get_entorno(db: Session, entorno_id: int) -> Entorno:
    entorno = db.query(Entorno).filter(Entorno.id == entorno_id).first()
    if not entorno:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Entorno de prueba no encontrado.")
    return entorno

def get_entorno_default(db: Session) -> Entorno | None:
    return db.query(Entorno).filter(Entorno.es_default == True, Entorno.activo == True).first()

def create_entorno(db: Session, data: EntornoCreate) -> Entorno:
    existente = db.query(Entorno).filter(Entorno.nombre.ilike(data.nombre)).first()
    if existente:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Ya existe un entorno con ese nombre.")
    
    if data.es_default:
        db.query(Entorno).update({"es_default": False})
        db.commit()

    nuevo = Entorno(**data.dict())
    db.add(nuevo)
    db.commit()
    db.refresh(nuevo)
    return nuevo

def update_entorno(db: Session, entorno_id: int, data: EntornoUpdate) -> Entorno:
    entorno = get_entorno(db, entorno_id)
    if data.nombre and data.nombre.lower() != entorno.nombre.lower():
        existente = db.query(Entorno).filter(Entorno.nombre.ilike(data.nombre), Entorno.id != entorno_id).first()
        if existente:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Ya existe un entorno con ese nombre.")

    if data.es_default:
        db.query(Entorno).filter(Entorno.id != entorno_id).update({"es_default": False})
        db.commit()

    for key, val in data.dict(exclude_unset=True).items():
        setattr(entorno, key, val)

    db.commit()
    db.refresh(entorno)
    return entorno

def delete_entorno(db: Session, entorno_id: int) -> None:
    entorno = get_entorno(db, entorno_id)
    db.delete(entorno)
    db.commit()
