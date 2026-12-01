from __future__ import annotations
from datetime import datetime, timedelta
from typing import TYPE_CHECKING

from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import Integer, String, DateTime, Boolean, ForeignKey

from db.base import Base

if TYPE_CHECKING:
    from .usuario import Usuario


class PasswordResetToken(Base):
    __tablename__ = "password_reset_token"
    __mapper_args__ = {"eager_defaults": True}
    compare_on_load = True

    # ---------------------------------------------------------
    # Campos principales
    # ---------------------------------------------------------
    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)

    user_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("usuario.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    token: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
        unique=True,
        index=True
    )

    fecha_expiracion: Mapped[datetime] = mapped_column(
        DateTime,
        nullable=False
    )

    utilizado: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        nullable=False
    )

    # ---------------------------------------------------------
    # Relaciones
    # ---------------------------------------------------------
    usuario: Mapped["Usuario"] = relationship(
        "Usuario",
        lazy="joined"
    )

    # ---------------------------------------------------------
    # Helpers
    # ---------------------------------------------------------
    def is_expired(self) -> bool:
        return datetime.utcnow() > self.fecha_expiracion
