"""add password reset token table

Revision ID: add_password_reset_token_table
Revises: edbfbf831b82
Create Date: 2026-06-04 15:00:00.000000
"""

from alembic import op
import sqlalchemy as sa


# ---------------------------------------------------------
# Identificadores de migración
# ---------------------------------------------------------
revision = "add_password_reset_token_table"
down_revision = "edbfbf831b82"
branch_labels = None
depends_on = None


# ---------------------------------------------------------
# CREACIÓN DE TABLA
# ---------------------------------------------------------
def upgrade() -> None:
    op.create_table(
        "password_reset_token",
        sa.Column("id", sa.Integer(), primary_key=True, index=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("usuario.id", ondelete="CASCADE"), nullable=False, index=True),
        sa.Column("token", sa.String(length=255), nullable=False, unique=True, index=True),
        sa.Column("fecha_expiracion", sa.DateTime(), nullable=False),
        sa.Column("utilizado", sa.Boolean(), nullable=False, server_default=sa.text("false")),
    )


# ---------------------------------------------------------
# ROLLBACK
# ---------------------------------------------------------
def downgrade() -> None:
    op.drop_table("password_reset_token")
