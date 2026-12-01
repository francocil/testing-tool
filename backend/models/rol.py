from __future__ import annotations
from typing import TYPE_CHECKING

from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import Integer, String, Boolean
from db.base import Base

if TYPE_CHECKING:
    from .usuario_rol import UsuarioRol
    from .rol_permiso import RolPermiso


class Rol(Base):
    __tablename__ = "rol"
    __mapper_args__ = {"eager_defaults": True}
    compare_on_load = True

    # Identificador único del rol
    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)

    # Nombre del rol
    nombre: Mapped[str] = mapped_column(String(50), nullable=False, unique=True)

    # ============================================================
    # ACTIVO (FALTABA Y ROMPÍA EL SEED)
    # ============================================================
    activo: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    # ============================================================
    # RELACIÓN: USUARIOS
    # ============================================================
    usuarios_relacion: Mapped[list["UsuarioRol"]] = relationship(
        "UsuarioRol",
        back_populates="rol",
        cascade="all, delete-orphan"
    )

    # ============================================================
    # RELACIÓN: PERMISOS
    # ============================================================
    permisos_relacion: Mapped[list["RolPermiso"]] = relationship(
        "RolPermiso",
        back_populates="rol",
        cascade="all, delete-orphan"
    )

    def __repr__(self):
        return f"<Rol id={self.id} nombre={self.nombre} activo={self.activo}>"