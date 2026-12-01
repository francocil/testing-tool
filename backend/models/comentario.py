from __future__ import annotations
from typing import TYPE_CHECKING
from datetime import datetime
import enum
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import Integer, String, Text, ForeignKey, TIMESTAMP, Enum, func
from db.base import Base

if TYPE_CHECKING:
    from .usuario import Usuario
    from .ejecucion import Ejecucion

# -----------------------------
# ENUM institucional sincronizado (Task 41)
# -----------------------------
class EntidadTipo(enum.Enum):
    """
    Enum sincronizado con el sistema de auditoría integral.
    Valores en mayúsculas para consistencia técnica y trazabilidad forense.
    """
    PROYECTO = "PROYECTO"
    MODULO = "MODULO"
    CASO_PRUEBA = "CASO_PRUEBA"
    PASO = "PASO"
    EJECUCION = "EJECUCION"
    API = "API"
    AGENTE = "AGENTE"
    OBJETO_PARAMETRO = "OBJETO_PARAMETRO"

class Comentario(Base):
    """
    Representa un comentario realizado por un usuario sobre una entidad del sistema.
    Alineado a los requerimientos de trazabilidad del SRS (RF-14).
    """
    __tablename__ = "comentario"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    
    # Usuario que realizó el comentario
    usuario_id: Mapped[int] = mapped_column(
        ForeignKey("usuario.id"),
        nullable=False,
        index=True
    )
    
    # Ejecución asociada (opcional, para comentarios en caliente durante el test)
    ejecucion_id: Mapped[int | None] = mapped_column(
        ForeignKey("ejecucion.id"),
        nullable=True,
        index=True
    )
    
    # Tipo de entidad (Sincronizado Task 41)
    entidad_tipo: Mapped[EntidadTipo] = mapped_column(
        Enum(EntidadTipo, name="entidadtipo_enum"),
        nullable=False
    )
    
    entidad_id: Mapped[int] = mapped_column(Integer, nullable=False)
    comentario: Mapped[str] = mapped_column(Text, nullable=False)
    
    fecha: Mapped[datetime] = mapped_column(
        TIMESTAMP,
        server_default=func.now(),
        nullable=False
    )

    # Relaciones
    usuario: Mapped["Usuario"] = relationship(
        "Usuario",
        back_populates="comentarios"
    )
    
    ejecucion: Mapped["Ejecucion | None"] = relationship(
        "Ejecucion",
        back_populates="comentarios"
    )

    def __repr__(self):
        return f"<Comentario {self.id} entidad={self.entidad_tipo}:{self.entidad_id}>"