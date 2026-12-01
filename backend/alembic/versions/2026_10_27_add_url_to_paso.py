"""add url to paso

Revision ID: 2026_10_27_add_url_to_paso
Revises: 2026_10_26_add_detalle_adicional_to_paso
Create Date: 2026-10-27 13:00:00.000000

"""

from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = '2026_10_27_add_url_to_paso'
down_revision: Union[str, Sequence[str], None] = '2026_10_26_add_detalle_adicional_to_paso'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("ALTER TABLE paso ADD COLUMN IF NOT EXISTS url VARCHAR(500);")


def downgrade() -> None:
    op.drop_column('paso', 'url')

