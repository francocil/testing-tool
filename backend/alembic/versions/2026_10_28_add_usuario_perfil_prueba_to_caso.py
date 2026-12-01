"""add usuario_prueba and perfil_prueba to caso_prueba

Revision ID: 2026_10_28_add_usuario_perfil_prueba
Revises: 2026_10_27_add_url_to_paso
Create Date: 2026-10-28 10:30:00.000000

"""

from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = '2026_10_28_add_usuario_perfil_prueba'
down_revision: Union[str, Sequence[str], None] = '2026_10_27_add_url_to_paso'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("ALTER TABLE caso_prueba ADD COLUMN IF NOT EXISTS usuario_prueba VARCHAR(150);")
    op.execute("ALTER TABLE caso_prueba ADD COLUMN IF NOT EXISTS perfil_prueba VARCHAR(150);")


def downgrade() -> None:
    op.drop_column('caso_prueba', 'perfil_prueba')
    op.drop_column('caso_prueba', 'usuario_prueba')

