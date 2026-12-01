from __future__ import annotations

from datetime import datetime
from typing import TYPE_CHECKING, Optional

from sqlalchemy import Integer, String, Boolean, DateTime, ForeignKey, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from db.base import Base

if TYPE_CHECKING:
    from .caso_prueba import CasoPrueba

class SchedulerJob(Base):
    __tablename__ = "scheduler_job"
    __mapper_args__ = {"eager_defaults": True}
    compare_on_load = True

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    caso_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("caso_prueba.id", ondelete="CASCADE"),
        nullable=False,
        unique=True,
        index=True
    )
    intervalo_valor: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    intervalo_unidad: Mapped[str] = mapped_column(String(20), default="minutos", nullable=False)
    activo: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    
    ultima_ejecucion: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    proxima_ejecucion: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    
    fecha_creacion: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), nullable=False)
    fecha_actualizacion: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now(), nullable=False
    )

    caso: Mapped[Optional["CasoPrueba"]] = relationship("CasoPrueba", lazy="selectin")

    def __repr__(self):
        return f"<SchedulerJob caso_id={self.caso_id} val={self.intervalo_valor} unidad={self.intervalo_unidad} activo={self.activo}>"
