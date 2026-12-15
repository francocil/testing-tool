from __future__ import annotations
from datetime import datetime
from sqlalchemy import Integer, String, Text, DateTime, Boolean, func
from sqlalchemy.orm import Mapped, mapped_column
from db.base import Base

class Snippet(Base):
    """
    Representa una plantilla/snippet de validación (QA) para la automatización de pruebas.
    Permite almacenar reglas reutilizables por categoría (Datos, Auth, APIs, Seguridad, etc.).
    """
    __tablename__ = "snippet"
    __mapper_args__ = {"eager_defaults": True}
    compare_on_load = True

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    nombre: Mapped[str] = mapped_column(String(100), unique=True, nullable=False, index=True)
    descripcion: Mapped[str | None] = mapped_column(Text)
    categoria: Mapped[str] = mapped_column(String(100), default="GENERAL", nullable=False)
    tipo: Mapped[str] = mapped_column(String(50), nullable=False) # status_code, jsonpath, header, body_contains, regex, length
    expresion: Mapped[str | None] = mapped_column(String(1024))
    operador: Mapped[str] = mapped_column(String(50), nullable=False) # equals, contains, gt, matches_regex, etc.
    valor_esperado: Mapped[str | None] = mapped_column(Text)
    mensaje_error: Mapped[str | None] = mapped_column(Text)
    activo: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    fecha_creacion: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), nullable=False)

    def __repr__(self):
        return f"<Snippet id={self.id} nombre={self.nombre} categoria={self.categoria}>"
