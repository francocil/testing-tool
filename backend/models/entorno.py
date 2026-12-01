from __future__ import annotations
from datetime import datetime
from sqlalchemy import Integer, String, Text, DateTime, Boolean, JSON, func
from sqlalchemy.orm import Mapped, mapped_column
from db.base import Base

class Entorno(Base):
    """
    Representa un perfil de entorno de prueba (Dev, Homologación, Producción, etc.).
    Permite definir variables globales inyectables dinámicamente en ejecuciones.
    """
    __tablename__ = "entorno"
    __mapper_args__ = {"eager_defaults": True}
    compare_on_load = True

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    nombre: Mapped[str] = mapped_column(String(100), unique=True, nullable=False, index=True)
    descripcion: Mapped[str | None] = mapped_column(Text)
    base_url: Mapped[str | None] = mapped_column(String(255))
    variables_json: Mapped[dict | None] = mapped_column(JSON, default=dict)
    activo: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    es_default: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    fecha_creacion: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), nullable=False)
    fecha_actualizacion: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), onupdate=func.now(), nullable=False)

    def __repr__(self):
        return f"<Entorno id={self.id} nombre={self.nombre} default={self.es_default}>"
