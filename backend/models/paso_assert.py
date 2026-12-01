from __future__ import annotations
from typing import TYPE_CHECKING
from datetime import datetime
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import Integer, String, Text, ForeignKey, DateTime, func, Index
from db.base import Base

if TYPE_CHECKING:
    from .paso import Paso

class PasoAssert(Base):
    __tablename__ = "paso_assert"
    __mapper_args__ = {"eager_defaults": True}
    compare_on_load = True

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    paso_id: Mapped[int] = mapped_column(
        ForeignKey("paso.id"),
        nullable=False,
        index=True
    )
    tipo: Mapped[str] = mapped_column(String(50), nullable=False)
    expresion: Mapped[str | None] = mapped_column(String(1024), nullable=True)
    operador: Mapped[str] = mapped_column(String(50), nullable=False)
    valor_esperado: Mapped[str | None] = mapped_column(Text, nullable=True)
    mensaje_error: Mapped[str | None] = mapped_column(Text, nullable=True)
    responsable_nombre: Mapped[str | None] = mapped_column(String(200), nullable=True)
    responsable_telefono: Mapped[str | None] = mapped_column(String(50), nullable=True)
    orden: Mapped[int] = mapped_column(Integer, default=1, nullable=False)

    fecha_creacion: Mapped[datetime] = mapped_column(
        DateTime,
        server_default=func.now(),
        nullable=False
    )
    fecha_actualizacion: Mapped[datetime] = mapped_column(
        DateTime,
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False
    )

    paso: Mapped["Paso"] = relationship(
        "Paso",
        back_populates="asserts",
        lazy="selectin"
    )

    __table_args__ = (
        Index("idx_paso_assert_paso_orden", "paso_id", "orden"),
    )

    def __repr__(self):
        return (
            f"<PasoAssert id={self.id} paso={self.paso_id} "
            f"tipo={self.tipo} operador={self.operador} orden={self.orden}>"
        )
