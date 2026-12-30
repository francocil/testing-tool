from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from models.usuario import Usuario
from models.agente import Agente
from schemas.usuario import UsuarioCreate, UsuarioUpdate
from core.security import hash_password

def get_usuarios(db: Session) -> list[Usuario]:
    return db.query(Usuario).all()

def get_usuario(db: Session, usuario_id: int) -> Usuario:
    usuario = db.query(Usuario).filter(Usuario.id == usuario_id).first()
    if not usuario:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Usuario no encontrado"
        )
    return usuario

def create_usuario(db: Session, data: UsuarioCreate) -> Usuario:
    if not data.agente_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Todo nuevo usuario debe estar vinculado a una persona física (Agente) existente."
        )

    agente = db.query(Agente).filter(Agente.id == data.agente_id).first()
    if not agente:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="El agente seleccionado no existe."
        )

    usuario_agente = db.query(Usuario).filter(Usuario.agente_id == agente.id).first()
    if usuario_agente:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="El agente seleccionado ya posee una cuenta de usuario vinculada."
        )

    email_final = (agente.email or "").strip() or (data.email or "").strip()
    if not email_final:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="El agente seleccionado no tiene correo electrónico cargado."
        )

    nombre_final = (agente.apellido_nombre or "").strip() or (data.nombre or "").strip()

    existente = db.query(Usuario).filter(Usuario.email == email_final).first()
    if existente:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Ya existe un usuario con ese email"
        )

    chat_id_clean = str(data.telegram_chat_id).strip() if data.telegram_chat_id else None
    nuevo = Usuario(
        nombre=nombre_final,
        email=email_final,
        password_hash=hash_password(data.password),
        activo=True,
        agente_id=agente.id,
        telegram_chat_id=chat_id_clean
    )
    db.add(nuevo)
    db.commit()
    db.refresh(nuevo)
    return nuevo

def update_usuario(db: Session, usuario_id: int, data: UsuarioUpdate) -> Usuario:
    usuario = get_usuario(db, usuario_id)
    if data.email is not None and data.email != usuario.email:
        existente = db.query(Usuario).filter(Usuario.email == data.email).first()
        if existente:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Ya existe otro usuario con ese email"
            )
        usuario.email = data.email

    if data.nombre is not None:
        usuario.nombre = data.nombre

    if data.password is not None:
        usuario.password_hash = hash_password(data.password)

    if data.activo is not None:
        usuario.activo = data.activo

    if data.agente_id is not None:
        usuario.agente_id = data.agente_id

    if data.telegram_chat_id is not None:
        usuario.telegram_chat_id = str(data.telegram_chat_id).strip() if data.telegram_chat_id else None

    db.commit()
    db.refresh(usuario)
    return usuario

def delete_usuario(db: Session, usuario_id: int) -> None:
    usuario = get_usuario(db, usuario_id)
    db.delete(usuario)
    db.commit()
