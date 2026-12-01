"""add ejecucion_paso_evidencia table

Revision ID: 2026_10_22_add_ejecucion_paso_evidencia
Revises: 2026_10_08_add_telegram_chat_id
Create Date: 2026-10-22 00:00:00.000000

"""

from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

# Identificadores de revisión de Alembic
revision: str = '2026_10_22_add_ejecucion_paso_evidencia'
down_revision: Union[str, Sequence[str], None] = '2026_10_08_add_telegram_chat_id'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'ejecucion_paso_evidencia',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('ejecucion_paso_id', sa.Integer(), nullable=False),
        sa.Column('archivo_path', sa.Text(), nullable=False),
        sa.Column('nombre_original', sa.String(length=255), nullable=True),
        sa.Column('mime_type', sa.String(length=100), nullable=True),
        sa.Column('tamano_bytes', sa.Integer(), nullable=True),
        sa.Column('fecha_creacion', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
        sa.Column('usuario_id', sa.Integer(), nullable=True),
        sa.ForeignKeyConstraint(['ejecucion_paso_id'], ['ejecucion_paso.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['usuario_id'], ['usuario.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(
        op.f('ix_ejecucion_paso_evidencia_id'),
        'ejecucion_paso_evidencia',
        ['id'],
        unique=False
    )
    op.create_index(
        op.f('ix_ejecucion_paso_evidencia_ejecucion_paso_id'),
        'ejecucion_paso_evidencia',
        ['ejecucion_paso_id'],
        unique=False
    )


def downgrade() -> None:
    op.drop_index(
        op.f('ix_ejecucion_paso_evidencia_ejecucion_paso_id'),
        table_name='ejecucion_paso_evidencia'
    )
    op.drop_index(
        op.f('ix_ejecucion_paso_evidencia_id'),
        table_name='ejecucion_paso_evidencia'
    )
    op.drop_table('ejecucion_paso_evidencia')
