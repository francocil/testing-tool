from __future__ import annotations
from typing import TYPE_CHECKING

from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import Integer, ForeignKey, DateTime
from datetime import datetime
from db.base import Base

if TYPE_CHECKING:
    from .usuario import Usuario
    from .proyecto import Proyecto


class UsuarioProyecto(Base):

    __tablename__ = "usuario_proyecto"
    __mapper_args__ = {"eager_defaults": True}
    compare_on_load = True

    # Identificador único de la relación usuario-proyecto
    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)

    # ID del usuario asignado al proyecto
    usuario_id: Mapped[int] = mapped_column(
        ForeignKey("usuario.id"),
        nullable=False,
        index=True
    )

    # ID del proyecto al que está asignado el usuario
    proyecto_id: Mapped[int] = mapped_column(
        ForeignKey("proyecto.id"),
        nullable=False,
        index=True
    )

    # Fecha en que se asignó el usuario al proyecto
    fecha_asignacion: Mapped[datetime] = mapped_column(
        DateTime,
        default=datetime.utcnow,
        nullable=False
    )

    # Relación hacia Usuario (muchos-a-uno)
    usuario: Mapped["Usuario"] = relationship(
        "Usuario",
        back_populates="proyectos_relacion"
    )

    # Relación hacia Proyecto (muchos-a-uno)
    proyecto: Mapped["Proyecto"] = relationship(
        "Proyecto",
        back_populates="usuarios_relacion"
    )
