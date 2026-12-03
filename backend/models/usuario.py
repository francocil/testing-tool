from __future__ import annotations
from typing import TYPE_CHECKING
from datetime import datetime
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import ForeignKey, String, Integer, DateTime, Boolean
from db.base import Base

if TYPE_CHECKING:
    from .usuario_proyecto import UsuarioProyecto
    from .proyecto import Proyecto
    from .ejecucion import Ejecucion
    from .comentario import Comentario
    from .usuario_rol import UsuarioRol
    from .agente import Agente
    from .modulo import Modulo
    from .usuario_modulo import UsuarioModulo
    from .caso_prueba import CasoPrueba
    from .usuario_caso import UsuarioCaso
    from .password_reset import PasswordResetToken
    from .auditoria import Auditoria

class Usuario(Base):

    __tablename__ = "usuario"
    __mapper_args__ = {"eager_defaults": True}
    compare_on_load = True
    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    nombre: Mapped[str] = mapped_column(String(120), nullable=False)
    email: Mapped[str] = mapped_column(String(255), nullable=False, unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    activo: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    telegram_chat_id: Mapped[str | None] = mapped_column(String(50), nullable=True)

    # FECHAS

    fecha_creacion: Mapped[datetime] = mapped_column(
        DateTime, default=datetime.utcnow, nullable=False
    )

    fecha_actualizacion: Mapped[datetime] = mapped_column(
        DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False
    )

    # Auditoría de accesos (SRS RF‑00.4)

    ultimo_login: Mapped[datetime | None] = mapped_column(
        DateTime, nullable=True
    )

    # AGENTE ASOCIADO

    agente_id: Mapped[int | None] = mapped_column(
        Integer,
        ForeignKey("agentes.id"),
        nullable=True
    )

    agente: Mapped["Agente"] = relationship(
        "Agente",
        back_populates="usuarios",
        lazy="joined",
        foreign_keys=[agente_id]
    )

    # RELACIÓN INVERSA: MÓDULOS DONDE ES RESPONSABLE (Legacy)

    modulos_responsables: Mapped[list["Modulo"]] = relationship(
        "Modulo",
        back_populates="responsable",
        cascade="all, delete-orphan",
        foreign_keys="Modulo.responsable_id"
    )

    # NUEVO: MÓDULOS ASIGNADOS (Múltiples usuarios por módulo)

    modulos_relacion: Mapped[list["UsuarioModulo"]] = relationship(
        "UsuarioModulo",
        back_populates="usuario",
        cascade="all, delete-orphan"
    )

    # NUEVO: CASOS DE PRUEBA ASIGNADOS (Unico responsable)

    casos_asignados: Mapped[list["CasoPrueba"]] = relationship(
        "CasoPrueba",
        back_populates="asignado_a",
        foreign_keys="CasoPrueba.asignado_a_usuario_id"
    )

    # NUEVO: CASOS DE PRUEBA ASIGNADOS (Múltiples colaboradores)

    casos_relacion: Mapped[list["UsuarioCaso"]] = relationship(
        "UsuarioCaso",
        back_populates="usuario",
        cascade="all, delete-orphan"
    )

    # ROLES

    roles_relacion: Mapped[list["UsuarioRol"]] = relationship(
        "UsuarioRol",
        back_populates="usuario",
        cascade="all, delete-orphan"
    )

    @property
    def roles(self):
        return [ur.rol for ur in self.roles_relacion]

    # PROYECTOS ASIGNADOS

    proyectos_relacion: Mapped[list["UsuarioProyecto"]] = relationship(
        "UsuarioProyecto",
        back_populates="usuario",
        cascade="all, delete-orphan"
    )

    # EJECUCIONES

    ejecuciones: Mapped[list["Ejecucion"]] = relationship(
        "Ejecucion",
        foreign_keys="Ejecucion.usuario_id",
        back_populates="usuario",
        cascade="all, delete-orphan"
    )

    # COMENTARIOS

    comentarios: Mapped[list["Comentario"]] = relationship(
        "Comentario",
        back_populates="usuario",
        cascade="all, delete-orphan"
    )

    # PASSWORD RESET TOKENS (SDD‑01)

    password_reset_tokens: Mapped[list["PasswordResetToken"]] = relationship(
        "PasswordResetToken",
        back_populates="usuario",
        cascade="all, delete-orphan"
    )

    # AUDITORÍA CRUD (SDD‑02)

    auditorias: Mapped[list["Auditoria"]] = relationship(
        "Auditoria",
        back_populates="usuario",
        cascade="all, delete-orphan"
    )