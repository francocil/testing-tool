from __future__ import annotations
from typing import TYPE_CHECKING
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import Integer, String, Text, ForeignKey, DateTime, Boolean
from datetime import datetime
from db.base import Base

if TYPE_CHECKING:
    from .modulo_documento import ModuloDocumento
    from .caso_prueba import CasoPrueba
    from .proyecto import Proyecto
    from .usuario import Usuario
    from .usuario_modulo import UsuarioModulo

class Modulo(Base):
    __tablename__ = "modulo"
    __mapper_args__ = {"eager_defaults": True}
    compare_on_load = True

    # -----------------------------
    # Campos principales
    # -----------------------------
    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    proyecto_id: Mapped[int] = mapped_column(
        ForeignKey("proyecto.id"),
        nullable=False,
        index=True
    )
    nombre: Mapped[str] = mapped_column(String(200), nullable=False)
    tipo_interfaz: Mapped[str] = mapped_column(String(100), nullable=False)
    tipo_gui: Mapped[str] = mapped_column(String(100), nullable=False)
    descripcion: Mapped[str | None] = mapped_column(Text)
    estado: Mapped[str] = mapped_column(
        String(50),
        default="activo",
        nullable=False
    )
    responsable_id: Mapped[int | None] = mapped_column(
        ForeignKey("usuario.id"),
        nullable=True
    )
    is_working_on: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        nullable=False
    )
    working_on_user_id: Mapped[int | None] = mapped_column(
        ForeignKey("usuario.id", ondelete="SET NULL"),
        nullable=True,
        index=True
    )
    is_finished: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        nullable=False
    )
    finished_user_id: Mapped[int | None] = mapped_column(
        ForeignKey("usuario.id", ondelete="SET NULL"),
        nullable=True,
        index=True
    )
    version: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    fecha_creacion: Mapped[datetime] = mapped_column(
        DateTime,
        default=datetime.utcnow,
        nullable=False
    )
    fecha_actualizacion: Mapped[datetime] = mapped_column(
        DateTime,
        default=datetime.utcnow,
        onupdate=datetime.utcnow,
        nullable=False
    )

    # -----------------------------
    # Relaciones
    # -----------------------------
    proyecto: Mapped["Proyecto"] = relationship(
        "Proyecto",
        back_populates="modulos",
        lazy="selectin"
    )
    responsable: Mapped["Usuario"] = relationship(
        "Usuario",
        back_populates="modulos_responsables",
        lazy="selectin",
        foreign_keys=[responsable_id]
    )
    working_on_user: Mapped["Usuario | None"] = relationship(
        "Usuario",
        lazy="selectin",
        foreign_keys=[working_on_user_id]
    )

    @property
    def working_on_user_nombre(self) -> str | None:
        return self.working_on_user.nombre if self.working_on_user else None

    finished_user: Mapped["Usuario | None"] = relationship(
        "Usuario",
        lazy="selectin",
        foreign_keys=[finished_user_id]
    )

    @property
    def finished_user_nombre(self) -> str | None:
        return self.finished_user.nombre if self.finished_user else None

    # NUEVO: Múltiples usuarios asignados al módulo (Relación Many-to-Many)
    usuarios_relacion: Mapped[list["UsuarioModulo"]] = relationship(
        "UsuarioModulo",
        back_populates="modulo",
        cascade="all, delete-orphan",
        lazy="selectin"
    )

    documentos: Mapped[list["ModuloDocumento"]] = relationship(
        "ModuloDocumento",
        back_populates="modulo",
        cascade="all, delete-orphan",
        lazy="selectin"
    )
    casos_prueba: Mapped[list["CasoPrueba"]] = relationship(
        "CasoPrueba",
        back_populates="modulo",
        cascade="all, delete-orphan",
        lazy="selectin"
    )

    @property
    def casos_activos(self) -> int:
        if not self.casos_prueba:
            return 0
        return sum(1 for c in self.casos_prueba if (c.estado or "").lower() == "activo")

    @property
    def casos_inactivos(self) -> int:
        if not self.casos_prueba:
            return 0
        return sum(1 for c in self.casos_prueba if (c.estado or "").lower() == "inactivo")

    @property
    def total_casos(self) -> int:
        if not self.casos_prueba:
            return 0
        return len(self.casos_prueba)

    def __repr__(self):
        return f"<Modulo {self.id} {self.nombre}>"
