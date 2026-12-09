"""add is_working_on and working_on_user_id to modulo

Revision ID: 2026_12_09_add_working_on_modulo
Revises: 2026_12_03_add_resolucion_dev
Create Date: 2026-12-09 09:10:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = "2026_12_09_add_working_on_modulo"
down_revision: Union[str, Sequence[str], None] = "2026_12_03_add_resolucion_dev"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "modulo",
        sa.Column("is_working_on", sa.Boolean(), nullable=False, server_default=sa.text("false")),
    )
    op.add_column(
        "modulo",
        sa.Column("working_on_user_id", sa.Integer(), nullable=True),
    )
    op.create_index(
        op.f("ix_modulo_working_on_user_id"),
        "modulo",
        ["working_on_user_id"],
        unique=False,
    )
    op.create_foreign_key(
        "fk_modulo_working_on_user",
        "modulo",
        "usuario",
        ["working_on_user_id"],
        ["id"],
        ondelete="SET NULL",
    )


def downgrade() -> None:
    op.drop_constraint("fk_modulo_working_on_user", "modulo", type_="foreignkey")
    op.drop_index(op.f("ix_modulo_working_on_user_id"), table_name="modulo")
    op.drop_column("modulo", "working_on_user_id")
    op.drop_column("modulo", "is_working_on")
