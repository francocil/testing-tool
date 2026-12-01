#cod: backend\alembic\versions\2026_07_23_fix_auditoria_json_column.py
"""corregir tipo de columna detalles en auditoria a JSONB

Revision ID: 2026_07_23_fix_auditoria_json_column
Revises: 2026_07_23_sync_api_and_auditoria
Create Date: 2026-07-23
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = '2026_07_23_fix_auditoria_json_column'
down_revision = '2026_07_23_sync_api_and_auditoria'

def upgrade() -> None:
    # 🔥 Convertir VARCHAR/JSON a JSONB usando cast explícito
    op.execute(
        "ALTER TABLE auditoria "
        "ALTER COLUMN detalles TYPE JSONB USING detalles::jsonb"
    )

def downgrade() -> None:
    # Revertir a texto si fuera necesario
    op.execute(
        "ALTER TABLE auditoria "
        "ALTER COLUMN detalles TYPE VARCHAR USING detalles::text"
    )
