"""create scheduler_job table

Revision ID: 2026_09_23_create_scheduler_job
Revises: 2026_09_18_add_responsable_to_paso_assert
Create Date: 2026-09-23 00:00:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = '2026_09_23_create_scheduler_job'
down_revision: Union[str, Sequence[str], None] = '2026_09_18_add_responsable_to_paso_assert'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'scheduler_job',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('caso_id', sa.Integer(), nullable=False),
        sa.Column('intervalo_valor', sa.Integer(), nullable=False, server_default='1'),
        sa.Column('intervalo_unidad', sa.String(length=20), nullable=False, server_default='minutos'),
        sa.Column('activo', sa.Boolean(), nullable=False, server_default=sa.text('true')),
        sa.Column('ultima_ejecucion', sa.DateTime(), nullable=True),
        sa.Column('proxima_ejecucion', sa.DateTime(), nullable=True),
        sa.Column('fecha_creacion', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
        sa.Column('fecha_actualizacion', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['caso_id'], ['caso_prueba.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('caso_id')
    )
    op.create_index(op.f('ix_scheduler_job_id'), 'scheduler_job', ['id'], unique=False)
    op.create_index(op.f('ix_scheduler_job_caso_id'), 'scheduler_job', ['caso_id'], unique=True)


def downgrade() -> None:
    op.drop_index(op.f('ix_scheduler_job_caso_id'), table_name='scheduler_job')
    op.drop_index(op.f('ix_scheduler_job_id'), table_name='scheduler_job')
    op.drop_table('scheduler_job')
