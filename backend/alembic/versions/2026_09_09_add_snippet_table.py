"""add snippet table

Revision ID: 2026_09_09_add_snippet_table
Revises: 2026_08_31_add_assignments_and_usuario_modulo
Create Date: 2026-09-09 10:00:00.000000

"""

from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = '2026_09_09_add_snippet_table'
down_revision: Union[str, Sequence[str], None] = '2026_08_31_add_assignments_and_usuario_modulo'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'snippet',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('nombre', sa.String(length=100), nullable=False),
        sa.Column('descripcion', sa.Text(), nullable=True),
        sa.Column('categoria', sa.String(length=50), server_default='GENERAL', nullable=False),
        sa.Column('tipo', sa.String(length=50), nullable=False),
        sa.Column('expresion', sa.String(length=1024), nullable=True),
        sa.Column('operador', sa.String(length=50), nullable=False),
        sa.Column('valor_esperado', sa.Text(), nullable=True),
        sa.Column('mensaje_error', sa.Text(), nullable=True),
        sa.Column('activo', sa.Boolean(), server_default=sa.text('true'), nullable=False),
        sa.Column('fecha_creacion', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('nombre')
    )
    op.create_index(op.f('ix_snippet_id'), 'snippet', ['id'], unique=False)
    op.create_index(op.f('ix_snippet_nombre'), 'snippet', ['nombre'], unique=True)


def downgrade() -> None:
    op.drop_index(op.f('ix_snippet_nombre'), table_name='snippet')
    op.drop_index(op.f('ix_snippet_id'), table_name='snippet')
    op.drop_table('snippet')
