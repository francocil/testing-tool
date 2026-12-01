"""merge_1

Revision ID: 7301e3057b6a
Revises: 2026_06_04_extend_auditoria
Create Date: 2026-06-08 07:43:27.049741

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '7301e3057b6a'
down_revision: Union[str, Sequence[str], None] = '2026_06_04_extend_auditoria'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    pass


def downgrade() -> None:
    """Downgrade schema."""
    pass
