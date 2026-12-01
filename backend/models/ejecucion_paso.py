from __future__ import annotations
from typing import TYPE_CHECKING
from datetime import datetime

from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import (
    Integer,
    ForeignKey,
    Text,
    TIMESTAMP,
    Float,
    JSON,
    func
)

from db.base import Base

if TYPE_CHECKING:
    from .ejecucion import Ejecucion
    from .paso import Paso
    from .ejecucion_paso_evidencia import EjecucionPasoEvidencia

class EjecucionPaso(Base):
    __tablename__ = "ejecucion_paso"
    __mapper_args__ = {"eager_defaults": True}
    compare_on_load = True

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True
    )

    ejecucion_id: Mapped[int] = mapped_column(
        ForeignKey("ejecucion.id"),
        nullable=False,
        index=True
    )

    paso_id: Mapped[int] = mapped_column(
        ForeignKey("paso.id"),
        nullable=False,
        index=True
    )

    tipo_resultado: Mapped[str | None] = mapped_column(
        Text
    )

    request_json: Mapped[dict | None] = mapped_column(
        JSON,
        nullable=True
    )

    response_json: Mapped[dict | None] = mapped_column(
        JSON,
        nullable=True
    )

    asserts_json: Mapped[list[dict] | None] = mapped_column(
        JSON,
        nullable=True
    )

    errores_json: Mapped[list[str] | None] = mapped_column(
        JSON,
        nullable=True
    )

    valor_obtenido: Mapped[str | None] = mapped_column(
        Text
    )

    duracion_ms: Mapped[float | None] = mapped_column(
        Float
    )

    fecha: Mapped[datetime] = mapped_column(
        TIMESTAMP,
        server_default=func.now(),
        nullable=False
    )

    # ============================================================
    # RELACIONES
    # ============================================================

    ejecucion: Mapped["Ejecucion"] = relationship(
        "Ejecucion",
        back_populates="pasos",
        lazy="selectin"
    )

    paso: Mapped["Paso"] = relationship(
        "Paso",
        back_populates="ejecuciones",
        lazy="selectin"
    )

    # ============================================================
    # Una ejecución de paso puede tener N evidencias.
    # ============================================================

    evidencias: Mapped[list["EjecucionPasoEvidencia"]] = relationship(
        "EjecucionPasoEvidencia",
        back_populates="ejecucion_paso",
        cascade="all, delete-orphan",
        passive_deletes=True,
        lazy="selectin",
        order_by="EjecucionPasoEvidencia.id.asc()"
    )

    # ============================================================
    # SNAPSHOTS DEL PASO
    # ============================================================

    parametros_snapshot: Mapped[list[dict] | None] = mapped_column(
        JSON,
        nullable=True
    )

    asserts_snapshot: Mapped[list[dict] | None] = mapped_column(
        JSON,
        nullable=True
    )

    auditoria_json: Mapped[dict | None] = mapped_column(
        JSON,
        nullable=True
    )

    # ============================================================
    # PROPIEDADES CALCULADAS PARA EL FRONTEND
    # FIX TASK 76: evita Unknown Attribute
    # ============================================================

    @property
    def paso_nombre(self) -> str | None:
        return self.paso.nombre if self.paso else None

    @property
    def paso_orden(self) -> int | None:
        return self.paso.orden if self.paso else None

    @property
    def paso_tipo(self) -> str | None:
        return self.paso.tipo if self.paso else None

    @property
    def paso_descripcion(self) -> str | None:
        return self.paso.descripcion if self.paso else None

    @property
    def paso_url(self) -> str | None:
        return getattr(self.paso, 'url', None) if self.paso else None

    @property
    def paso_detalle_adicional(self) -> str | None:
        return getattr(self.paso, 'detalle_adicional', None) if self.paso else None

    def __repr__(self) -> str:
        return (
            "<EjecucionPaso "
            f"{self.id} "
            f"paso={self.paso_id} "
            f"resultado={self.tipo_resultado}>"
        )
