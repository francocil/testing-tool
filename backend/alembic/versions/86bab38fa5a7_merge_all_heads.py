"""merge_all_heads

Revision ID: 86bab38fa5a7
Revises: 7faa31873b79
Create Date: 2026-06-08 09:20:42.594547

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '86bab38fa5a7'
down_revision: Union[str, Sequence[str], None] = '7faa31873b79'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    pass


def downgrade() -> None:
    """Downgrade schema."""
    pass
