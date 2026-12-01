"""merge_branch_1

Revision ID: 7faa31873b79
Revises: a39795b8146e
Create Date: 2026-06-08 09:02:19.982713

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '7faa31873b79'
down_revision: Union[str, Sequence[str], None] = 'a39795b8146e'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    pass


def downgrade() -> None:
    """Downgrade schema."""
    pass
