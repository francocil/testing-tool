from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from models.usuario_caso import UsuarioCaso
from models.usuario import Usuario
from models.caso_prueba import CasoPrueba
from schemas.usuario_caso import UsuarioCasoCreate

def get_usuario_casos_por_caso(db: Session, caso_id: int) -> list[UsuarioCaso]:
    return (
        db.query(UsuarioCaso)
        .filter(UsuarioCaso.caso_id == caso_id)
        .all()
    )

def create_usuario_caso(db: Session, data: UsuarioCasoCreate) -> UsuarioCaso:
    usuario = db.query(Usuario).filter(Usuario.id == data.usuario_id).first()
    if not usuario:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Usuario no encontrado"
        )

    caso = db.query(CasoPrueba).filter(CasoPrueba.id == data.caso_id).first()
    if not caso:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Caso de prueba no encontrado"
        )

    existente = (
        db.query(UsuarioCaso)
        .filter(
            UsuarioCaso.usuario_id == data.usuario_id,
            UsuarioCaso.caso_id == data.caso_id
        )
        .first()
    )
    if existente:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="El usuario ya está asignado a este caso de prueba"
        )

    nueva = UsuarioCaso(
        usuario_id=data.usuario_id,
        caso_id=data.caso_id
    )
    db.add(nueva)
    db.commit()
    db.refresh(nueva)
    return nueva

def delete_usuario_caso(db: Session, asignacion_id: int) -> None:
    asignacion = db.query(UsuarioCaso).filter(UsuarioCaso.id == asignacion_id).first()
    if not asignacion:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Asignación usuario-caso no encontrada"
        )
    db.delete(asignacion)
    db.commit()

