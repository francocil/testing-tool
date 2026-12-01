from sqlalchemy.orm import Session
from models.auditoria import Auditoria
from schemas.auditoria import AuditoriaCreate


# ============================================================
#  REGISTRAR EVENTO DE AUDITORÍA
# ------------------------------------------------------------
#  Usado por:
#   - Middleware (login/logout/refresh + CRUD)
#   - Eventos SQLAlchemy (after_insert/update/delete)
# ============================================================
def registrar_evento(db: Session, data: AuditoriaCreate):
    """
    Crea un registro de auditoría con todos los campos disponibles:
    - usuario_id
    - accion
    - entidad_tipo
    - entidad_id
    - detalles (JSON)
    - ip
    - user_agent
    """

    evento = Auditoria(**data.dict())
    db.add(evento)
    db.commit()
    db.refresh(evento)
    return evento


# ============================================================
#  LISTAR EVENTOS (FILTROS BÁSICOS)
# ------------------------------------------------------------
#  Este método se mantiene para compatibilidad,
#  pero las rutas aplican filtros más avanzados.
# ============================================================
def listar_eventos(
    db: Session,
    usuario_id: int | None = None,
    accion: str | None = None,
    entidad_tipo: str | None = None,
    entidad_id: int | None = None,
):
    query = db.query(Auditoria).order_by(Auditoria.fecha.desc())

    if usuario_id is not None:
        query = query.filter(Auditoria.usuario_id == usuario_id)

    if accion is not None:
        query = query.filter(Auditoria.accion == accion)

    if entidad_tipo is not None:
        query = query.filter(Auditoria.entidad_tipo == entidad_tipo)

    if entidad_id is not None:
        query = query.filter(Auditoria.entidad_id == entidad_id)

    return query.all()
