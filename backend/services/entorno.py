#cod: backend\services\entorno.py
from sqlalchemy import or_, case
from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from models.entorno import Entorno
from schemas.entorno import EntornoCreate, EntornoUpdate


def _scope_filter(query, proyecto_id: int | None):
    if proyecto_id is None:
        return query.filter(Entorno.proyecto_id.is_(None))
    return query.filter(Entorno.proyecto_id == proyecto_id)


def get_entornos(db: Session, proyecto_id: int | None = None) -> list[Entorno]:
    q = db.query(Entorno)
    if proyecto_id is not None:
        q = q.filter(or_(Entorno.proyecto_id == proyecto_id, Entorno.proyecto_id.is_(None)))
        return q.order_by(
            case((Entorno.proyecto_id == proyecto_id, 0), else_=1),
            Entorno.es_default.desc(),
            Entorno.nombre.asc(),
        ).all()
    return q.order_by(
        Entorno.proyecto_id.asc().nullsfirst(),
        Entorno.es_default.desc(),
        Entorno.nombre.asc(),
    ).all()


def get_entorno(db: Session, entorno_id: int) -> Entorno:
    entorno = db.query(Entorno).filter(Entorno.id == entorno_id).first()
    if not entorno:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Entorno de prueba no encontrado.")
    return entorno


def get_entorno_default(db: Session, proyecto_id: int | None = None) -> Entorno | None:
    if proyecto_id is not None:
        proj_def = (
            db.query(Entorno)
            .filter(Entorno.proyecto_id == proyecto_id, Entorno.es_default == True, Entorno.activo == True)
            .first()
        )
        if proj_def:
            return proj_def
        proj_any = (
            db.query(Entorno)
            .filter(Entorno.proyecto_id == proyecto_id, Entorno.activo == True)
            .order_by(Entorno.id.asc())
            .first()
        )
        if proj_any:
            return proj_any
    return (
        db.query(Entorno)
        .filter(Entorno.proyecto_id.is_(None), Entorno.es_default == True, Entorno.activo == True)
        .first()
    )


def create_entorno(db: Session, data: EntornoCreate) -> Entorno:
    existente = _scope_filter(
        db.query(Entorno).filter(Entorno.nombre.ilike(data.nombre)),
        data.proyecto_id,
    ).first()
    if existente:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Ya existe un entorno con ese nombre en el mismo ámbito (Proyecto/Global).",
        )

    if data.es_default:
        _scope_filter(db.query(Entorno), data.proyecto_id).update({"es_default": False}, synchronize_session=False)
        db.commit()

    nuevo = Entorno(**data.dict())
    db.add(nuevo)
    db.commit()
    db.refresh(nuevo)
    return nuevo


def update_entorno(db: Session, entorno_id: int, data: EntornoUpdate) -> Entorno:
    entorno = get_entorno(db, entorno_id)
    update_fields = data.dict(exclude_unset=True)
    target_proyecto_id = update_fields["proyecto_id"] if "proyecto_id" in update_fields else entorno.proyecto_id
    target_nombre = update_fields.get("nombre") or entorno.nombre

    existente = _scope_filter(
        db.query(Entorno).filter(Entorno.nombre.ilike(target_nombre), Entorno.id != entorno_id),
        target_proyecto_id,
    ).first()
    if existente:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Ya existe un entorno con ese nombre en el mismo ámbito (Proyecto/Global).",
        )

    if update_fields.get("es_default"):
        _scope_filter(
            db.query(Entorno).filter(Entorno.id != entorno_id),
            target_proyecto_id,
        ).update({"es_default": False}, synchronize_session=False)
        db.commit()

    for key, val in update_fields.items():
        setattr(entorno, key, val)

    db.commit()
    db.refresh(entorno)
    return entorno


def delete_entorno(db: Session, entorno_id: int) -> None:
    entorno = get_entorno(db, entorno_id)
    db.delete(entorno)
    db.commit()
