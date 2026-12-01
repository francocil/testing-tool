from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from models.parametro import Parametro
from schemas.parametro import ParametroCreate, ParametroUpdate

def get_parametros(db: Session):
    return db.query(Parametro).all()

def get_parametro_by_clave(db: Session, clave: str):
    return db.query(Parametro).filter(Parametro.clave == clave).first()

def create_parametro(db: Session, data: ParametroCreate):
    if get_parametro_by_clave(db, data.clave):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Ya existe un parámetro con la clave {data.clave}"
        )
    nuevo = Parametro(**data.dict())
    db.add(nuevo)
    db.commit()
    db.refresh(nuevo)  # 🔥 NECESARIO para snapshot completo en auditoría
    return nuevo

def update_parametro(db: Session, parametro_id: int, data: ParametroUpdate):
    param = db.query(Parametro).filter(Parametro.id == parametro_id).first()
    if not param:
        raise HTTPException(status_code=404, detail="Parámetro no encontrado")
    
    for field, value in data.dict(exclude_unset=True).items():
        setattr(param, field, value)
    
    db.commit()
    db.refresh(param)  # 🔥 NECESARIO para diffs reales en auditoría
    return param

def delete_parametro(db: Session, parametro_id: int):
    param = db.query(Parametro).filter(Parametro.id == parametro_id).first()
    if not param:
        raise HTTPException(status_code=404, detail="Parámetro no encontrado")

    # 🔥 IMPORTANTE: refrescar ANTES del delete para snapshot previo
    db.refresh(param)

    db.delete(param)
    db.commit()
    return True
