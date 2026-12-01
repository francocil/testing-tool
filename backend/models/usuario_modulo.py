from __future__ import annotations
from typing import TYPE_CHECKING
from datetime import datetime
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import Integer, ForeignKey, DateTime, func
from db.base import Base

if TYPE_CHECKING:
    from .usuario import Usuario
    from .modulo import Modulo

class UsuarioModulo(Base):
    __tablename__ = "usuario_modulo"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    usuario_id: Mapped[int] = mapped_column(ForeignKey("usuario.id", ondelete="CASCADE"), nullable=False, index=True)
    modulo_id: Mapped[int] = mapped_column(ForeignKey("modulo.id", ondelete="CASCADE"), nullable=False, index=True)
    fecha_asignacion: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), nullable=False)

    # Relaciones
    usuario: Mapped["Usuario"] = relationship("Usuario", back_populates="modulos_relacion", lazy="selectin")
    modulo: Mapped["Modulo"] = relationship("Modulo", back_populates="usuarios_relacion", lazy="selectin")
