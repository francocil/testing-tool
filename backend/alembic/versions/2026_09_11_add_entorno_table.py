"""add entorno table

Revision ID: 2026_09_11_add_entorno_table
Revises: 2026_09_09_add_snippet_table
Create Date: 2026-09-11 12:00:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = '2026_09_11_add_entorno_table'
down_revision: Union[str, Sequence[str], None] = '2026_09_09_add_snippet_table'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

def upgrade() -> None:
    op.create_table(
        'entorno',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('nombre', sa.String(length=100), nullable=False),
        sa.Column('descripcion', sa.Text(), nullable=True),
        sa.Column('base_url', sa.String(length=255), nullable=True),
        sa.Column('variables_json', sa.JSON(), nullable=True),
        sa.Column('activo', sa.Boolean(), server_default=sa.text('true'), nullable=False),
        sa.Column('es_default', sa.Boolean(), server_default=sa.text('false'), nullable=False),
        sa.Column('fecha_creacion', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
        sa.Column('fecha_actualizacion', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('nombre')
    )
    op.create_index(op.f('ix_entorno_id'), 'entorno', ['id'], unique=False)
    op.create_index(op.f('ix_entorno_nombre'), 'entorno', ['nombre'], unique=True)

def downgrade() -> None:
    op.drop_index(op.f('ix_entorno_nombre'), table_name='entorno')
    op.drop_index(op.f('ix_entorno_id'), table_name='entorno')
    op.drop_table('entorno')
