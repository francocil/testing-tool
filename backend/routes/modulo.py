from fastapi import APIRouter, Depends, Response, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import asc, desc

from db.session import get_db

from services.modulo import (
    get_modulo,
    list_modulos,
    create_modulo,
    update_modulo,
    delete_modulo,
)

from schemas.modulo import ModuloResponse, ModuloCreate, ModuloUpdate
from core.permissions import require_permission
from core.auth import get_current_user
from models.modulo import Modulo
from models.usuario import Usuario

router = APIRouter(prefix="/modulos", tags=["Módulos"])


# ===================================================
#  LISTAR MÓDULOS DE UN PROYECTO
# ===================================================
@router.get(
    "/",
    response_model=list[ModuloResponse],
    response_model_exclude_none=True,
    dependencies=[Depends(require_permission("modulo_ver"))]
)
def listar_modulos(
    proyecto_id: int,
    nombre: str | None = None,
    tipo_interfaz: str | None = None,
    tipo_gui: str | None = None,
    estado: list[str] | None = None,
    limit: int = 20,
    offset: int = 0,
    sort: str | None = None,
    db: Session = Depends(get_db)
):
    return list_modulos(
        db=db,
        proyecto_id=proyecto_id,
        nombre=nombre,
        tipo_interfaz=tipo_interfaz,
        tipo_gui=tipo_gui,
        estado=estado,
        limit=limit,
        offset=offset,
        sort=sort
    )


# ==========================
#  OBTENER MÓDULO POR ID
# ==========================
@router.get(
    "/{modulo_id}",
    response_model=ModuloResponse,
    response_model_exclude_none=True,
    dependencies=[Depends(require_permission("modulo_ver"))]
)
def obtener_modulo(modulo_id: int, db: Session = Depends(get_db)):
    return get_modulo(db, modulo_id)


# ==========================
#  CREAR MÓDULO
# ==========================
@router.post(
    "/",
    response_model=ModuloResponse,
    status_code=201,
    response_model_exclude_none=True,
    dependencies=[Depends(require_permission("modulo_crear"))]
)
def crear_modulo(
    data: ModuloCreate,
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(get_current_user)
):
    return create_modulo(db, data, current_user)


# ==========================
#  ACTUALIZAR MÓDULO
# ==========================
@router.put(
    "/{modulo_id}",
    response_model=ModuloResponse,
    response_model_exclude_none=True,
    dependencies=[Depends(require_permission("modulo_editar"))]
)
def actualizar_modulo(modulo_id: int, data: ModuloUpdate, db: Session = Depends(get_db)):
    return update_modulo(db, modulo_id, data)


# ==========================
#  ELIMINAR MÓDULO
# ==========================
@router.delete(
    "/{modulo_id}",
    status_code=204,
    dependencies=[Depends(require_permission("modulo_eliminar"))]
)
def eliminar_modulo(modulo_id: int, db: Session = Depends(get_db)):
    delete_modulo(db, modulo_id)
    return Response(status_code=204)

# ===================================================
#  LISTAR MÓDULOS POR PROYECTO (RUTA REAL)
# ===================================================
@router.get(
    "/proyecto/{proyecto_id}",
    response_model=list[ModuloResponse],
    response_model_exclude_none=True,
    dependencies=[Depends(require_permission("modulo_ver"))]
)
def listar_modulos_por_proyecto(proyecto_id: int, db: Session = Depends(get_db)):
    """
    Devuelve todos los módulos pertenecientes a un proyecto.
    """
    return db.query(Modulo).filter(Modulo.proyecto_id == proyecto_id).all()


# ===================================================
#  TOGGLE "WORKING ON" EN UN MÓDULO
# ===================================================
@router.post(
    "/{modulo_id}/working-on",
    response_model=ModuloResponse,
    response_model_exclude_none=True,
    dependencies=[Depends(require_permission("modulo_ver"))]
)
def toggle_modulo_working_on(
    modulo_id: int,
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(get_current_user),
):
    modulo = db.query(Modulo).filter(Modulo.id == modulo_id).first()
    if not modulo:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Módulo no encontrado.",
        )

    roles_usuario = [r.nombre.upper() for r in (current_user.roles or [])]
    es_admin = "ADMINISTRADOR" in roles_usuario

    es_asignado = (
        modulo.responsable_id == current_user.id
        or any(um.usuario_id == current_user.id for um in (modulo.usuarios_relacion or []))
    )

    if modulo.is_working_on:
        # Solo quien lo activó primero o un Administrador puede liberarlo
        if modulo.working_on_user_id != current_user.id and not es_admin:
            nombre_actual = modulo.working_on_user_nombre or "otro usuario"
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Solo {nombre_actual} o un Administrador puede cambiar el estado 'Working On' de este módulo.",
            )
        modulo.is_working_on = False
        modulo.working_on_user_id = None
    else:
        # Para activarlo, el usuario debe estar previamente asignado al módulo
        if not es_asignado:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Debés estar asignado a este módulo previamente para marcarlo como 'Working On'.",
            )
        modulo.is_working_on = True
        modulo.working_on_user_id = current_user.id

    db.commit()
    db.refresh(modulo)
    return modulo


# ===================================================
#  TOGGLE "FINISHED" EN UN MÓDULO
# ===================================================
@router.post(
    "/{modulo_id}/finished",
    response_model=ModuloResponse,
    response_model_exclude_none=True,
    dependencies=[Depends(require_permission("modulo_ver"))]
)
def toggle_modulo_finished(
    modulo_id: int,
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(get_current_user),
):
    modulo = db.query(Modulo).filter(Modulo.id == modulo_id).first()
    if not modulo:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Módulo no encontrado.",
        )

    roles_usuario = [r.nombre.upper() for r in (current_user.roles or [])]
    es_admin = "ADMINISTRADOR" in roles_usuario

    es_asignado = (
        modulo.responsable_id == current_user.id
        or any(um.usuario_id == current_user.id for um in (modulo.usuarios_relacion or []))
    )

    if modulo.is_finished:
        if modulo.finished_user_id != current_user.id and not es_admin:
            nombre_actual = modulo.finished_user_nombre or "otro usuario"
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Solo {nombre_actual} o un Administrador puede cambiar el estado 'Finished' de este módulo.",
            )
        modulo.is_finished = False
        modulo.finished_user_id = None
    else:
        if not es_asignado:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Debés estar asignado a este módulo previamente para marcarlo como 'Finished'.",
            )
        modulo.is_finished = True
        modulo.finished_user_id = current_user.id

    db.commit()
    db.refresh(modulo)
    return modulo
