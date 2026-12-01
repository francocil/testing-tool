from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from models.usuario_modulo import UsuarioModulo
from models.usuario import Usuario
from models.modulo import Modulo
from schemas.usuario_modulo import UsuarioModuloCreate

def get_usuario_modulos_por_modulo(db: Session, modulo_id: int) -> list[UsuarioModulo]:
    return (
        db.query(UsuarioModulo)
        .filter(UsuarioModulo.modulo_id == modulo_id)
        .all()
    )

def create_usuario_modulo(db: Session, data: UsuarioModuloCreate) -> UsuarioModulo:
    # Validar existencia de usuario
    usuario = db.query(Usuario).filter(Usuario.id == data.usuario_id).first()
    if not usuario:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Usuario no encontrado"
        )

    # Validar existencia de modulo
    modulo = db.query(Modulo).filter(Modulo.id == data.modulo_id).first()
    if not modulo:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Módulo no encontrado"
        )

    # Validar duplicado usuario-modulo
    existente = (
        db.query(UsuarioModulo)
        .filter(
            UsuarioModulo.usuario_id == data.usuario_id,
            UsuarioModulo.modulo_id == data.modulo_id
        )
        .first()
    )
    if existente:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="El usuario ya está asignado a este módulo"
        )

    nueva = UsuarioModulo(
        usuario_id=data.usuario_id,
        modulo_id=data.modulo_id
    )
    db.add(nueva)
    db.commit()
    db.refresh(nueva)
    return nueva

def delete_usuario_modulo(db: Session, asignacion_id: int) -> None:
    asignacion = db.query(UsuarioModulo).filter(UsuarioModulo.id == asignacion_id).first()
    if not asignacion:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Asignación usuario-módulo no encontrada"
        )
    db.delete(asignacion)
    db.commit()
