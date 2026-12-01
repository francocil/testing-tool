#cod: backend\alembic\versions\2026_08_28_add_codigo_fuente_to_paso.py
"""add codigo_fuente to paso

Revision ID: 2026_08_28_add_codigo_fuente_to_paso
Revises: 2026_08_25_add_scope_to_api
Create Date: 2026-08-28 12:00:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = '2026_08_28_add_codigo_fuente_to_paso'
down_revision: Union[str, Sequence[str], None] = '2026_08_25_add_scope_to_api'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

def upgrade() -> None:
    # Agregar la columna codigo_fuente a la tabla paso
    op.add_column('paso', sa.Column('codigo_fuente', sa.Text(), nullable=True))

def downgrade() -> None:
    # Eliminar la columna codigo_fuente de la tabla paso
    op.drop_column('paso', 'codigo_fuente')
