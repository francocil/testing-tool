#cod: backend\alembic\versions\2026_07_23_fix_alembic_version_length.py
"""Aumentar tamaño de version_num en alembic_version

Revision ID: 2026_07_23_fix_alembic_version_length
Revises: 2026_07_22_add_parametro_table
Create Date: 2026-07-23
"""

from alembic import op
import sqlalchemy as sa

# Identificadores de revisión
revision = '2026_07_23_fix_alembic_version_length'
down_revision = '2026_07_22_add_parametro_table'
branch_labels = None
depends_on = None

def upgrade() -> None:
    # 🔥 FIX CRÍTICO: ampliar el tamaño del campo version_num
    op.alter_column(
        'alembic_version',
        'version_num',
        type_=sa.String(64),
        existing_type=sa.String(32)
    )

def downgrade() -> None:
    # Revertir tamaño si fuera necesario
    op.alter_column(
        'alembic_version',
        'version_num',
        type_=sa.String(32),
        existing_type=sa.String(64)
    )
