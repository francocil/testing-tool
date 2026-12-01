"""add telegram_chat_id to usuario
Revision ID: 2026_10_08_add_telegram_chat_id
Revises: 2026_09_23_create_scheduler_job
Create Date: 2026-10-08 10:00:00.000000
"""

from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = '2026_10_08_add_telegram_chat_id'
down_revision: Union[str, Sequence[str], None] = '2026_09_23_create_scheduler_job'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

def upgrade() -> None:
    op.add_column('usuario', sa.Column('telegram_chat_id', sa.String(length=50), nullable=True))

def downgrade() -> None:
    op.drop_column('usuario', 'telegram_chat_id')

