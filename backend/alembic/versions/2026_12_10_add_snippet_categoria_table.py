"""add snippet_categoria table and expand snippet.categoria length

Revision ID: 2026_12_10_add_snippet_categoria
Revises: 2026_12_09_add_finished_modulo
Create Date: 2026-12-10 09:00:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = "2026_12_10_add_snippet_categoria"
down_revision: Union[str, Sequence[str], None] = "2026_12_09_add_finished_modulo"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "snippet_categoria",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("nombre", sa.String(length=100), nullable=False),
        sa.Column("descripcion", sa.Text(), nullable=True),
        sa.Column("activo", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        sa.Column("fecha_creacion", sa.DateTime(), nullable=False, server_default=sa.text("now()")),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("nombre", name="uq_snippet_categoria_nombre"),
    )
    op.create_index(op.f("ix_snippet_categoria_id"), "snippet_categoria", ["id"], unique=False)
    op.create_index(op.f("ix_snippet_categoria_nombre"), "snippet_categoria", ["nombre"], unique=True)

    op.alter_column(
        "snippet",
        "categoria",
        existing_type=sa.String(length=50),
        type_=sa.String(length=100),
        existing_nullable=False,
    )


def downgrade() -> None:
    op.alter_column(
        "snippet",
        "categoria",
        existing_type=sa.String(length=100),
        type_=sa.String(length=50),
        existing_nullable=False,
    )
    op.drop_index(op.f("ix_snippet_categoria_nombre"), table_name="snippet_categoria")
    op.drop_index(op.f("ix_snippet_categoria_id"), table_name="snippet_categoria")
    op.drop_table("snippet_categoria")
