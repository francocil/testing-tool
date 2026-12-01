#cod: backend\alembic\versions\2026_08_25_add_scope_to_api.py
"""add scope columns to api table

Revision ID: 2026_08_25_add_scope_to_api
Revises: 2026_08_06_expand_assert_expression
Create Date: 2026-08-25 12:00:00.000000

"""
from alembic import op
import sqlalchemy as sa

# Identificadores de revisión
revision = '2026_08_25_add_scope_to_api'
down_revision = '2026_08_06_expand_assert_expression'
branch_labels = None
depends_on = None

def upgrade() -> None:
    # 1. Agregar columnas de relación institucional con valor por defecto NULL (nullable=True)
    op.add_column('api', sa.Column('proyecto_id', sa.Integer(), nullable=True))
    op.add_column('api', sa.Column('modulo_id', sa.Integer(), nullable=True))
    op.add_column('api', sa.Column('caso_id', sa.Integer(), nullable=True))

    # 2. Crear las restricciones de clave foránea (Foreign Keys)
    op.create_foreign_key(
        'fk_api_proyecto',
        'api', 'proyecto',
        ['proyecto_id'], ['id'],
        ondelete='SET NULL'
    )
    op.create_foreign_key(
        'fk_api_modulo',
        'api', 'modulo',
        ['modulo_id'], ['id'],
        ondelete='SET NULL'
    )
    op.create_foreign_key(
        'fk_api_caso_prueba',
        'api', 'caso_prueba',
        ['caso_id'], ['id'],
        ondelete='SET NULL'
    )

def downgrade() -> None:
    # Remover claves foráneas
    op.drop_constraint('fk_api_caso_prueba', 'api', type_='foreignkey')
    op.drop_constraint('fk_api_modulo', 'api', type_='foreignkey')
    op.drop_constraint('fk_api_proyecto', 'api', type_='foreignkey')

    # Remover columnas
    op.drop_column('api', 'caso_id')
    op.drop_column('api', 'modulo_id')
    op.drop_column('api', 'proyecto_id')
