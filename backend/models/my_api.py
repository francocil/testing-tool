#cod: backend\models\my_api.py
from __future__ import annotations
from typing import TYPE_CHECKING
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import Integer, String, Text, DateTime, ForeignKey, Boolean, JSON
from datetime import datetime
from db.base import Base

if TYPE_CHECKING:
    from .objeto_parametro import ObjetoParametro
    from .usuario import Usuario
    from .api_version import ApiVersion
    from .paso import Paso
    from .proyecto import Proyecto
    from .modulo import Modulo
    from .caso_prueba import CasoPrueba

class Api(Base):
    __tablename__ = "api"
    __mapper_args__ = {"eager_defaults": True}
    compare_on_load = True

    # -----------------------------
    # Campos principales
    # -----------------------------
    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    nombre: Mapped[str] = mapped_column(String(100), unique=True, nullable=False)
    descripcion: Mapped[str | None] = mapped_column(Text)
    metodo: Mapped[str] = mapped_column(String(10), nullable=False)
    base_url: Mapped[str | None] = mapped_column(String(255))
    endpoint: Mapped[str] = mapped_column(Text, nullable=False)
    auth_tipo: Mapped[str] = mapped_column(String(20), default="none")
    auth_config: Mapped[str | None] = mapped_column(Text)
    headers_por_defecto: Mapped[str | None] = mapped_column(Text)
    body_ejemplo: Mapped[str | None] = mapped_column(Text)
    timeout_segundos: Mapped[int] = mapped_column(Integer, default=10)
    retries: Mapped[int] = mapped_column(Integer, default=0)
    version: Mapped[str] = mapped_column(String(20), default="v1")
    activo: Mapped[int] = mapped_column(Integer, default=1)
    follow_redirects: Mapped[bool] = mapped_column(Boolean, default=True)
    verify_ssl: Mapped[bool] = mapped_column(Boolean, default=True)
    tags: Mapped[list | None] = mapped_column(JSON, default=list)

    # Alcance de Caso de Prueba Específico (Task 101 / SDD-08)
    proyecto_id: Mapped[int | None] = mapped_column(Integer, ForeignKey("proyecto.id"), nullable=True)
    modulo_id: Mapped[int | None] = mapped_column(Integer, ForeignKey("modulo.id"), nullable=True)
    caso_id: Mapped[int | None] = mapped_column(Integer, ForeignKey("caso_prueba.id"), nullable=True)

    # -----------------------------
    # Auditoría
    # -----------------------------
    creado_por_usuario_id: Mapped[int | None] = mapped_column(Integer, ForeignKey("usuario.id"))
    modificado_por_usuario_id: Mapped[int | None] = mapped_column(Integer, ForeignKey("usuario.id"))
    fecha_creacion: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)
    fecha_modificacion: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    # -----------------------------
    # Relaciones
    # -----------------------------
    proyecto: Mapped[Proyecto | None] = relationship("Proyecto", lazy="selectin")
    modulo: Mapped[Modulo | None] = relationship("Modulo", lazy="selectin")
    caso: Mapped[CasoPrueba | None] = relationship("CasoPrueba", lazy="selectin")

    parametros: Mapped[list[ObjetoParametro]] = relationship("ObjetoParametro", back_populates="api", cascade="all, delete-orphan", lazy="selectin")
    versiones: Mapped[list[ApiVersion]] = relationship("ApiVersion", back_populates="api", cascade="all, delete-orphan", lazy="selectin")
    creado_por: Mapped[Usuario] = relationship("Usuario", foreign_keys=[creado_por_usuario_id], lazy="selectin")
    modificado_por: Mapped[Usuario] = relationship("Usuario", foreign_keys=[modificado_por_usuario_id], lazy="selectin")
    
    # 🌟 CRÍTICO: Se cambia lazy="selectin" por lazy="select" para evitar recursion infinita con Paso.api (lazy="selectin")
    pasos: Mapped[list[Paso]] = relationship("Paso", back_populates="api", lazy="select")

    # -----------------------------
    # Propiedades Calculadas (Fix tipado estático Pyright)
    # -----------------------------
    @property
    def proyecto_nombre(self) -> str | None:
        return self.proyecto.nombre if self.proyecto else None

    @property
    def modulo_nombre(self) -> str | None:
        return self.modulo.nombre if self.modulo else None

    @property
    def caso_nombre(self) -> str | None:
        return self.caso.nombre if self.caso else None

    def __repr__(self):
        return f"<Api {self.id} {self.nombre} v={self.version}>"
