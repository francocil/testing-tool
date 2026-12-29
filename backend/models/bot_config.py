from __future__ import annotations

from datetime import datetime
from typing import Optional

from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    ForeignKey,
    Integer,
    JSON,
    String,
    UniqueConstraint,
)
from db.base import Base


class BotPerfil(Base):
    """
    Catálogo editable en BD para Perfiles de Red ('red'), Ubicaciones Geográficas ('ubicacion')
    y Dispositivos ('dispositivo') del Simulador de Bots.
    """

    __tablename__ = "bot_perfil"
    __table_args__ = (
        UniqueConstraint("tipo", "clave", name="uq_bot_perfil_tipo_clave"),
    )

    id = Column(Integer, primary_key=True, index=True)
    tipo = Column(String(30), nullable=False, index=True)  # 'red' | 'ubicacion' | 'dispositivo'
    clave = Column(String(80), nullable=False, index=True)
    etiqueta = Column(String(160), nullable=False)
    config_json = Column(JSON, nullable=False, default=dict)
    activo = Column(Boolean, nullable=False, default=True)
    orden = Column(Integer, nullable=False, default=0)
    fecha_creacion = Column(DateTime, default=datetime.utcnow)
    fecha_actualizacion = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class BotEscenario(Base):
    """
    Escenario guardado de simulación de enjambre asociado a un Caso de Prueba
    (permite reutilizar cantidad, concurrencia, redes, ubicaciones, credenciales y proxies).
    """

    __tablename__ = "bot_escenario"

    id = Column(Integer, primary_key=True, index=True)
    caso_id = Column(
        Integer,
        ForeignKey("caso_prueba.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    nombre = Column(String(150), nullable=False)
    config_json = Column(JSON, nullable=False, default=dict)
    creado_por = Column(Integer, ForeignKey("usuario.id", ondelete="SET NULL"), nullable=True)
    fecha_creacion = Column(DateTime, default=datetime.utcnow)
    fecha_actualizacion = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
