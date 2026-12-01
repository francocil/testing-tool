"""Extender tabla auditoria: agregar entidad_tipo, entidad_id, detalles

Revision ID: 2026_06_04_extend_auditoria
Revises: edbfbf831b82
Create Date: 2026-06-04 13:30:00
"""

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = "2026_06_04_extend_auditoria"
down_revision = "edbfbf831b82"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "auditoria",
        sa.Column("entidad_tipo", sa.String(), nullable=True)
    )
    op.add_column(
        "auditoria",
        sa.Column("entidad_id", sa.BigInteger(), nullable=True)
    )
    op.add_column(
        "auditoria",
        sa.Column("detalles", sa.JSON(), nullable=True)
    )


def downgrade() -> None:
    op.drop_column("auditoria", "detalles")
    op.drop_column("auditoria", "entidad_id")
    op.drop_column("auditoria", "entidad_tipo")
