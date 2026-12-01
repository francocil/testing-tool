"""add audit timestamps to paso_assert

Revision ID: 2026_07_29_fix_paso_assert_audit
Revises: 2026_07_27_fix_comentario_enum
Create Date: 2026-07-29
"""
from alembic import op
import sqlalchemy as sa

revision = '2026_07_29_fix_paso_assert_audit'
down_revision = '2026_07_27_fix_comentario_enum'

def upgrade() -> None:
    op.add_column('paso_assert', sa.Column('fecha_creacion', sa.DateTime(), server_default=sa.text('now()'), nullable=False))
    op.add_column('paso_assert', sa.Column('fecha_actualizacion', sa.DateTime(), server_default=sa.text('now()'), nullable=False))

def downgrade() -> None:
    op.drop_column('paso_assert', 'fecha_actualizacion')
    op.drop_column('paso_assert', 'fecha_creacion')