"""add fecha_inicio to ejecucion

Revision ID: f24e88f6e51d
Revises: merge_all_heads_final
Create Date: 2026-07-02 09:45:49.802218

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'f24e88f6e51d'
down_revision: Union[str, Sequence[str], None] = 'merge_all_heads_final'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    # ✔ SOLO lo que corresponde a Task 33 y Task 35
    op.add_column('ejecucion', sa.Column('fecha_inicio', sa.TIMESTAMP(), nullable=True))
    op.add_column('ejecucion_paso', sa.Column('auditoria_json', sa.JSON(), nullable=True))


def downgrade() -> None:
    """Downgrade schema."""
    # ✔ Revertir solo lo que agregamos
    op.drop_column('ejecucion_paso', 'auditoria_json')
    op.drop_column('ejecucion', 'fecha_inicio')
