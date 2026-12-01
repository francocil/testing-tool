"""add assignments and usuario_modulo

Revision ID: 2026_08_31_add_assignments_and_usuario_modulo
Revises: 2026_08_28_add_codigo_fuente_to_paso
Create Date: 2026-08-31 12:00:00.000000
"""

from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = '2026_08_31_add_assignments_and_usuario_modulo'
down_revision: Union[str, Sequence[str], None] = '2026_08_28_add_codigo_fuente_to_paso'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. Crear tabla usuario_modulo (Relación Many-to-Many entre Usuarios y Módulos)
    op.create_table(
        'usuario_modulo',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('usuario_id', sa.Integer(), nullable=False),
        sa.Column('modulo_id', sa.Integer(), nullable=False),
        sa.Column('fecha_asignacion', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['modulo_id'], ['modulo.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['usuario_id'], ['usuario.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_usuario_modulo_id'), 'usuario_modulo', ['id'], unique=False)
    op.create_index(op.f('ix_usuario_modulo_usuario_id'), 'usuario_modulo', ['usuario_id'], unique=False)
    op.create_index(op.f('ix_usuario_modulo_modulo_id'), 'usuario_modulo', ['modulo_id'], unique=False)

    # 2. Agregar columna asignado_a_usuario_id a la tabla caso_prueba (Asignación Responsable Único)
    op.add_column('caso_prueba', sa.Column('asignado_a_usuario_id', sa.Integer(), nullable=True))
    op.create_foreign_key(
        'fk_caso_prueba_asignado_usuario',
        'caso_prueba', 'usuario',
        ['asignado_a_usuario_id'], ['id'],
        ondelete='SET NULL'
    )
    op.create_index(op.f('ix_caso_prueba_asignado_a_usuario_id'), 'caso_prueba', ['asignado_a_usuario_id'], unique=False)


def downgrade() -> None:
    # Remover columna asignado_a_usuario_id de caso_prueba
    op.drop_index(op.f('ix_caso_prueba_asignado_a_usuario_id'), table_name='caso_prueba')
    op.drop_constraint('fk_caso_prueba_asignado_usuario', 'caso_prueba', type_='foreignkey')
    op.drop_column('caso_prueba', 'asignado_a_usuario_id')

    # Eliminar tabla usuario_modulo
    op.drop_index(op.f('ix_usuario_modulo_modulo_id'), table_name='usuario_modulo')
    op.drop_index(op.f('ix_usuario_modulo_usuario_id'), table_name='usuario_modulo')
    op.drop_index(op.f('ix_usuario_modulo_id'), table_name='usuario_modulo')
    op.drop_table('usuario_modulo')
