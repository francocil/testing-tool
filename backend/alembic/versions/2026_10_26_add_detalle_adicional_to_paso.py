"""add detalle_adicional to paso

Revision ID: 2026_10_26_add_detalle_adicional_to_paso
Revises: 2026_10_22_add_ejecucion_paso_evidencia
Create Date: 2026-10-26 10:55:00.000000

"""

from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = '2026_10_26_add_detalle_adicional_to_paso'
down_revision: Union[str, Sequence[str], None] = '2026_10_22_add_ejecucion_paso_evidencia'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("ALTER TABLE paso ADD COLUMN IF NOT EXISTS detalle_adicional TEXT;")


def downgrade() -> None:
    op.drop_column('paso', 'detalle_adicional')

