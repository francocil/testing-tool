"""add responsable fields to paso_assert

Revision ID: 2026_09_18_add_responsable_to_paso_assert
Revises: 2026_09_17_add_pasos_snapshot
Create Date: 2026-09-18 12:00:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = '2026_09_18_add_responsable_to_paso_assert'
down_revision: Union[str, Sequence[str], None] = '2026_09_17_add_pasos_snapshot'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

def upgrade() -> None:
    op.add_column('paso_assert', sa.Column('responsable_nombre', sa.String(length=200), nullable=True))
    op.add_column('paso_assert', sa.Column('responsable_telefono', sa.String(length=50), nullable=True))

def downgrade() -> None:
    op.drop_column('paso_assert', 'responsable_telefono')
    op.drop_column('paso_assert', 'responsable_nombre')
