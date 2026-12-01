from __future__ import annotations
from typing import TYPE_CHECKING
from datetime import datetime
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import Integer, String, Text, ForeignKey, Float, DateTime
from db.base import Base

if TYPE_CHECKING:
    from .caso_prueba_version import CasoPruebaVersion
    from .paso import Paso
    from .ejecucion import Ejecucion
    from .modulo import Modulo
    from .usuario import Usuario
    from .usuario_caso import UsuarioCaso

class CasoPrueba(Base):
    __tablename__ = "caso_prueba"
    __mapper_args__ = {"eager_defaults": True}
    compare_on_load = True

    # -----------------------------
    # Campos principales
    # -----------------------------
    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    modulo_id: Mapped[int] = mapped_column(
        ForeignKey("modulo.id"),
        nullable=False,
        index=True
    )
    nombre: Mapped[str] = mapped_column(String(200), nullable=False)
    objetivo: Mapped[str | None] = mapped_column(Text)
    descripcion: Mapped[str | None] = mapped_column(Text)
    precondiciones: Mapped[str | None] = mapped_column(Text)
    postcondiciones: Mapped[str | None] = mapped_column(Text)
    # Usuario y Perfil bajo el cual se ejecutan las pruebas (Informativo para QA y Developers)
    usuario_prueba: Mapped[str | None] = mapped_column(String(150), nullable=True)
    perfil_prueba: Mapped[str | None] = mapped_column(String(150), nullable=True)
    estado: Mapped[str] = mapped_column(
        String(50),
        default="activo",
        nullable=False
    )
    version_actual: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    porcentaje_aceptacion: Mapped[float | None] = mapped_column(Float)
    fecha_creacion: Mapped[datetime] = mapped_column(
        DateTime,
        default=datetime.utcnow,
        nullable=False
    )

    # NUEVO: Asignado a un único responsable (Tester/Developer)
    asignado_a_usuario_id: Mapped[int | None] = mapped_column(
        ForeignKey("usuario.id"),
        nullable=True,
        index=True
    )
    asignado_a: Mapped["Usuario | None"] = relationship(
        "Usuario",
        foreign_keys=[asignado_a_usuario_id],
        back_populates="casos_asignados",
        lazy="selectin"
    )

    # -----------------------------
    # Relaciones
    # -----------------------------
    versiones: Mapped[list["CasoPruebaVersion"]] = relationship(
        "CasoPruebaVersion",
        back_populates="caso_prueba",
        cascade="all, delete-orphan",
        lazy="selectin"
    )
    pasos: Mapped[list["Paso"]] = relationship(
        "Paso",
        back_populates="caso",
        cascade="all, delete-orphan",
        lazy="selectin",
        order_by="Paso.orden"
    )
    ejecuciones: Mapped[list["Ejecucion"]] = relationship(
        "Ejecucion",
        back_populates="caso",
        cascade="all, delete-orphan",
        lazy="selectin"
    )
    modulo: Mapped["Modulo"] = relationship(
        "Modulo",
        back_populates="casos_prueba",
        lazy="selectin"
    )
    usuarios_relacion: Mapped[list["UsuarioCaso"]] = relationship(
        "UsuarioCaso",
        back_populates="caso",
        cascade="all, delete-orphan",
        lazy="selectin"
    )

    @property
    def proyecto_id(self) -> int | None:
        return self.modulo.proyecto_id if self.modulo else None

    @property
    def cantidad_ejecuciones(self) -> int:
        return len(self.ejecuciones) if self.ejecuciones is not None else 0

    def __repr__(self):
        return f"<CasoPrueba {self.id} {self.nombre}>"
