from __future__ import annotations
from datetime import datetime
from typing import TYPE_CHECKING
from sqlalchemy import DateTime, ForeignKey, Integer, LargeBinary, String, Text, func
from sqlalchemy.orm import Mapped, deferred, mapped_column, relationship
from db.base import Base


if TYPE_CHECKING:
    from models.ejecucion_paso import EjecucionPaso
    from models.usuario import Usuario

class EjecucionPasoEvidencia(Base):
    """
    Referencia y metadatos de una evidencia física asociada
    a un paso de ejecución.

    El archivo físico no se almacena en PostgreSQL.
    La columna archivo_path conserva únicamente la clave o
    ruta relativa administrada por EvidenceStorage.
    """

    __tablename__ = "ejecucion_paso_evidencia"
    __mapper_args__ = {"eager_defaults": True}

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True
    )

    ejecucion_paso_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey(
            "ejecucion_paso.id",
            ondelete="CASCADE"
        ),
        nullable=False,
        index=True
    )

    archivo_path: Mapped[str] = mapped_column(
        Text,
        nullable=False
    )

    nombre_original: Mapped[str | None] = mapped_column(
        String(255),
        nullable=True
    )

    mime_type: Mapped[str | None] = mapped_column(
        String(100),
        nullable=True
    )

    tamano_bytes: Mapped[int | None] = mapped_column(
        Integer,
        nullable=True
    )

    contenido_bytes: Mapped[bytes | None] = deferred(
        mapped_column(
            LargeBinary,
            nullable=True
        )
    )

    fecha_creacion: Mapped[datetime] = mapped_column(
        DateTime,
        server_default=func.now(),
        nullable=False
    )

    usuario_id: Mapped[int | None] = mapped_column(
        Integer,
        ForeignKey(
            "usuario.id",
            ondelete="SET NULL"
        ),
        nullable=True,
        index=True
    )

    # ============================================================
    # RELACIONES
    # ============================================================

    ejecucion_paso: Mapped["EjecucionPaso"] = relationship(
        "EjecucionPaso",
        back_populates="evidencias",
        lazy="selectin"
    )

    usuario: Mapped["Usuario | None"] = relationship(
        "Usuario",
        foreign_keys=[usuario_id],
        lazy="selectin"
    )

    def __repr__(self) -> str:
        return (
            "<EjecucionPasoEvidencia "
            f"id={self.id} "
            f"ejecucion_paso_id={self.ejecucion_paso_id} "
            f"archivo_path={self.archivo_path!r}>"
        )
