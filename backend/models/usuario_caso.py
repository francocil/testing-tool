from __future__ import annotations
from typing import TYPE_CHECKING
from datetime import datetime
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import Integer, ForeignKey, DateTime, func
from db.base import Base

if TYPE_CHECKING:
    from .usuario import Usuario
    from .caso_prueba import CasoPrueba

class UsuarioCaso(Base):
    __tablename__ = "usuario_caso"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    usuario_id: Mapped[int] = mapped_column(ForeignKey("usuario.id", ondelete="CASCADE"), nullable=False, index=True)
    caso_id: Mapped[int] = mapped_column(ForeignKey("caso_prueba.id", ondelete="CASCADE"), nullable=False, index=True)
    fecha_asignacion: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), nullable=False)

    # Relaciones
    usuario: Mapped["Usuario"] = relationship("Usuario", back_populates="casos_relacion", lazy="selectin")
    caso: Mapped["CasoPrueba"] = relationship("CasoPrueba", back_populates="usuarios_relacion", lazy="selectin")

