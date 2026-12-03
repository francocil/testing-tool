from __future__ import annotations
from typing import TYPE_CHECKING
from datetime import datetime

from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import Integer, ForeignKey, Text, TIMESTAMP, Float, String, func, JSON
from db.base import Base

if TYPE_CHECKING:
    from .usuario import Usuario
    from .caso_prueba import CasoPrueba
    from .ejecucion_paso import EjecucionPaso
    from .comentario import Comentario


class Ejecucion(Base):

    __tablename__ = "ejecucion"
    __mapper_args__ = {"eager_defaults": True}
    compare_on_load = True

    # -----------------------------
    # Campos principales
    # -----------------------------
    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)

    caso_id: Mapped[int] = mapped_column(
        ForeignKey("caso_prueba.id"),
        nullable=False,
        index=True
    )

    usuario_id: Mapped[int] = mapped_column(
        ForeignKey("usuario.id"),
        nullable=False,
        index=True
    )

    # ✔ Fecha de creación de la ejecución
    fecha: Mapped[datetime] = mapped_column(
        TIMESTAMP,
        server_default=func.now(),
        nullable=False
    )

    # ✔ Fecha de inicio real de ejecución (Task 35/36)
    fecha_inicio: Mapped[datetime | None] = mapped_column(
        TIMESTAMP,
        nullable=True
    )

    # ✔ Fecha de finalización
    fecha_fin: Mapped[datetime | None] = mapped_column(
        TIMESTAMP,
        nullable=True
    )

    duracion_ms: Mapped[int | None] = mapped_column(Integer, nullable=True)

    modo: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        default="mixto"
    )

    estado: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        default="pendiente"
    )

    resultado_global: Mapped[str | None] = mapped_column(String(50))

    porcentaje_aceptacion: Mapped[float | None] = mapped_column(Float)

    contexto: Mapped[dict] = mapped_column(
        JSON,
        nullable=False,
        default=dict
    )

    # -----------------------------
    # Snapshot del caso ejecutado
    # -----------------------------
    caso_version: Mapped[int] = mapped_column(Integer, nullable=False)
    caso_nombre: Mapped[str] = mapped_column(String(200), nullable=False)
    caso_objetivo: Mapped[str | None] = mapped_column(Text)
    caso_precondiciones: Mapped[str | None] = mapped_column(Text)
    caso_postcondiciones: Mapped[str | None] = mapped_column(Text)

    # -----------------------------
    # Resolución por Desarrollador
    # -----------------------------
    estado_resolucion: Mapped[str | None] = mapped_column(String(30), nullable=True)
    comentario_resolucion: Mapped[str | None] = mapped_column(Text, nullable=True)
    resuelto_por_usuario_id: Mapped[int | None] = mapped_column(
        ForeignKey("usuario.id", ondelete="SET NULL"),
        nullable=True,
        index=True
    )
    fecha_resolucion: Mapped[datetime | None] = mapped_column(TIMESTAMP, nullable=True)

    # -----------------------------
    # Relaciones
    # -----------------------------
    caso: Mapped["CasoPrueba"] = relationship(
        "CasoPrueba",
        back_populates="ejecuciones",
        lazy="selectin"
    )

    usuario: Mapped["Usuario"] = relationship(
        "Usuario",
        foreign_keys=[usuario_id],
        back_populates="ejecuciones",
        lazy="selectin"
    )

    resuelto_por: Mapped["Usuario | None"] = relationship(
        "Usuario",
        foreign_keys=[resuelto_por_usuario_id],
        lazy="selectin"
    )

    @property
    def resuelto_por_nombre(self) -> str | None:
        return self.resuelto_por.nombre if self.resuelto_por else None

    pasos: Mapped[list["EjecucionPaso"]] = relationship(
        "EjecucionPaso",
        back_populates="ejecucion",
        cascade="all, delete-orphan",
        lazy="selectin"
    )

    comentarios: Mapped[list["Comentario"]] = relationship(
        "Comentario",
        back_populates="ejecucion",
        cascade="all, delete-orphan",
        lazy="selectin"
    )

    def __repr__(self):
        return f"<Ejecucion {self.id} caso={self.caso_id} modo={self.modo}>"
