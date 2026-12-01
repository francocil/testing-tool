"""add pasos_snapshot to caso_prueba_version

Revision ID: 2026_09_17_add_pasos_snapshot
Revises: 2026_09_11_add_entorno_table
Create Date: 2026-09-17 12:00:00.000000

"""

from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = '2026_09_17_add_pasos_snapshot'
down_revision: Union[str, Sequence[str], None] = '2026_09_11_add_entorno_table'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

def upgrade() -> None:
    # Agregar la columna pasos_snapshot a la tabla caso_prueba_version
    op.add_column('caso_prueba_version', sa.Column('pasos_snapshot', sa.JSON(), nullable=True))

def downgrade() -> None:
    # Eliminar la columna pasos_snapshot de la tabla caso_prueba_version
    op.drop_column('caso_prueba_version', 'pasos_snapshot')
