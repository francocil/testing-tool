from __future__ import annotations
from typing import TYPE_CHECKING, Any
from datetime import datetime
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import Integer, Text, ForeignKey, Float, DateTime, JSON, func
from db.base import Base

if TYPE_CHECKING:
    from .caso_prueba import CasoPrueba

class CasoPruebaVersion(Base):
    __tablename__ = "caso_prueba_version"
    __mapper_args__ = {"eager_defaults": True}
    compare_on_load = True

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    caso_id: Mapped[int] = mapped_column(
        ForeignKey("caso_prueba.id"),
        nullable=False,
        index=True
    )
    nro_version: Mapped[int] = mapped_column(Integer, nullable=False)
    objetivo: Mapped[str | None] = mapped_column(Text)
    porcentaje_aceptacion: Mapped[float | None] = mapped_column(Float)
    fecha: Mapped[datetime] = mapped_column(
        DateTime,
        server_default=func.now(),
        nullable=False
    )
    pasos_snapshot: Mapped[list[dict[str, Any]] | None] = mapped_column(JSON, nullable=True)

    caso_prueba: Mapped["CasoPrueba"] = relationship(
        "CasoPrueba",
        back_populates="versiones",
        lazy="selectin"
    )
