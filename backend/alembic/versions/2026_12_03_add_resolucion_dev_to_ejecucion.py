"""add resolucion dev fields to ejecucion

Revision ID: 2026_12_03_add_resolucion_dev
Revises: 2026_10_28_add_usuario_perfil_prueba
Create Date: 2026-12-03 11:38:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = "2026_12_03_add_resolucion_dev"
down_revision: Union[str, Sequence[str], None] = "2026_10_28_add_usuario_perfil_prueba"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("ejecucion", sa.Column("estado_resolucion", sa.String(length=30), nullable=True))
    op.add_column("ejecucion", sa.Column("comentario_resolucion", sa.Text(), nullable=True))
    op.add_column("ejecucion", sa.Column("resuelto_por_usuario_id", sa.Integer(), nullable=True))
    op.add_column("ejecucion", sa.Column("fecha_resolucion", sa.TIMESTAMP(), nullable=True))
    op.create_index(
        op.f("ix_ejecucion_resuelto_por_usuario_id"),
        "ejecucion",
        ["resuelto_por_usuario_id"],
        unique=False,
    )
    op.create_foreign_key(
        "fk_ejecucion_resuelto_por_usuario",
        "ejecucion",
        "usuario",
        ["resuelto_por_usuario_id"],
        ["id"],
        ondelete="SET NULL",
    )


def downgrade() -> None:
    op.drop_constraint("fk_ejecucion_resuelto_por_usuario", "ejecucion", type_="foreignkey")
    op.drop_index(op.f("ix_ejecucion_resuelto_por_usuario_id"), table_name="ejecucion")
    op.drop_column("ejecucion", "fecha_resolucion")
    op.drop_column("ejecucion", "resuelto_por_usuario_id")
    op.drop_column("ejecucion", "comentario_resolucion")
    op.drop_column("ejecucion", "estado_resolucion")
