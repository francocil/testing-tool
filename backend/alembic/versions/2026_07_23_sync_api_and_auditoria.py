#cod: backend\alembic\versions\2026_07_23_sync_api_and_auditoria.py
"""sincronizar campos api y fix fecha auditoria

Revision ID: 2026_07_23_sync_api_and_auditoria
Revises: 2026_07_23_fix_alembic_version_length
Create Date: 2026-07-23
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = '2026_07_23_sync_api_and_auditoria'
down_revision = '2026_07_23_fix_alembic_version_length'

def upgrade() -> None:
    # 1. Actualizar tabla 'api' con campos técnicos
    op.add_column('api', sa.Column('follow_redirects', sa.Boolean(), server_default='true', nullable=False))
    op.add_column('api', sa.Column('verify_ssl', sa.Boolean(), server_default='true', nullable=False))
    op.add_column('api', sa.Column('tags', sa.JSON(), server_default='[]', nullable=True))

    # 2. Ajustar default de fecha en auditoria
    op.alter_column(
        'auditoria',
        'fecha',
        existing_type=postgresql.TIMESTAMP(),
        server_default=sa.text('now()'),
        existing_nullable=True
    )

    # 3. 🔥 FIX CRÍTICO: corregir registros viejos con fecha NULL
    op.execute("UPDATE auditoria SET fecha = now() WHERE fecha IS NULL;")

def downgrade() -> None:
    # Revertir cambios en auditoria
    op.alter_column(
        'auditoria',
        'fecha',
        existing_type=postgresql.TIMESTAMP(),
        server_default=None,
        existing_nullable=True
    )

    # Eliminar columnas de api
    op.drop_column('api', 'tags')
    op.drop_column('api', 'verify_ssl')
    op.drop_column('api', 'follow_redirects')
