"""expand paso_assert expression length

Revision ID: 2026_08_06_expand_assert_expression
Revises: 2026_07_29_fix_paso_assert_audit
Create Date: 2026-08-06

"""
from alembic import op
import sqlalchemy as sa

# Identificadores de revisión
revision = '2026_08_06_expand_assert_expression'
down_revision = '2026_07_29_fix_paso_assert_audit'

def upgrade() -> None:
    # 🔥 Ampliar de 255 a 1024 para soportar Regex y JSONPath complejos
    op.alter_column('paso_assert', 'expresion',
               existing_type=sa.String(length=255),
               type_=sa.String(length=1024),
               existing_nullable=True)

def downgrade() -> None:
    op.alter_column('paso_assert', 'expresion',
               existing_type=sa.String(length=1024),
               type_=sa.String(length=255),
               existing_nullable=True)