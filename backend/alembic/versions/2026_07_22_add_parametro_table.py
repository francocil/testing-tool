"""crear tabla parametro para configuracion global

Revision ID: 2026_07_22_add_parametro_table
Revises: f24e88f6e51d
Create Date: 2026-07-22

"""
from alembic import op
import sqlalchemy as sa

revision = '2026_07_22_add_parametro_table'
down_revision = 'f24e88f6e51d'
branch_labels = None
depends_on = None

def upgrade() -> None:
    op.create_table(
        'parametro',
        sa.Column('id', sa.Integer(), primary_key=True),
        sa.Column('clave', sa.String(length=100), unique=True, nullable=False),
        sa.Column('valor', sa.Text(), nullable=False),
        sa.Column('descripcion', sa.Text(), nullable=True),
        sa.Column('categoria', sa.String(length=50), server_default="GENERAL", nullable=False),
        sa.Column('fecha_actualizacion', sa.DateTime(), server_default=sa.func.now(), nullable=False)
    )

def downgrade() -> None:
    op.drop_table('parametro')
