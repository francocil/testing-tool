from __future__ import annotations
from datetime import datetime
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy import Integer, String, Text, DateTime
from db.base import Base

class Parametro(Base):
    """
    Representa una configuración global del sistema (SRS-08).
    Permite almacenar claves-valor para comportamiento dinámico.
    """
    __tablename__ = "parametro"
    __mapper_args__ = {"eager_defaults": True}
    compare_on_load = True

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    
    # Clave única identificadora (ej: 'TOKEN_EXPIRE_MINUTES')
    clave: Mapped[str] = mapped_column(String(100), unique=True, index=True, nullable=False)
    
    # Valor de la configuración
    valor: Mapped[str] = mapped_column(Text, nullable=False)
    
    # Descripción para el administrador
    descripcion: Mapped[str | None] = mapped_column(Text)
    
    # Categoría para agrupar en la UI (ej: 'SEGURIDAD', 'SISTEMA')
    categoria: Mapped[str] = mapped_column(String(50), default="GENERAL")
    
    fecha_actualizacion: Mapped[datetime] = mapped_column(
        DateTime, 
        default=datetime.utcnow, 
        onupdate=datetime.utcnow
    )

    def __repr__(self):
        return f"<Parametro {self.clave}={self.valor}>"