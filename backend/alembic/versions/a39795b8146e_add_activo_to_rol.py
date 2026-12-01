
"""add activo to rol

Revision ID: a39795b8146e
Revises: 96a7a6174411
Create Date: 2026-05-27 13:15:56.799699
"""

from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = 'a39795b8146e'
down_revision: Union[str, Sequence[str], None] = '96a7a6174411'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    # 1. Crear tabla api_version (Historial inmutable de versiones de APIs)
    op.create_table(
        'api_version',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('api_id', sa.Integer(), nullable=False),
        sa.Column('version', sa.String(length=20), nullable=False),
        sa.Column('metodo', sa.String(length=10), nullable=False),
        sa.Column('base_url', sa.String(length=255), nullable=True),
        sa.Column('endpoint', sa.Text(), nullable=False),
        sa.Column('auth_tipo', sa.String(length=20), nullable=False, server_default='none'),
        sa.Column('auth_config', sa.Text(), nullable=True),
        sa.Column('headers_por_defecto', sa.Text(), nullable=True),
        sa.Column('body_ejemplo', sa.Text(), nullable=True),
        sa.Column('timeout_segundos', sa.Integer(), nullable=False, server_default='10'),
        sa.Column('retries', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('creado_por_usuario_id', sa.Integer(), nullable=True),
        sa.Column('fecha_creacion', sa.DateTime(), nullable=False, server_default=sa.text('CURRENT_TIMESTAMP')),
        sa.ForeignKeyConstraint(['api_id'], ['api.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['creado_por_usuario_id'], ['usuario.id']),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_api_version_api_id'), 'api_version', ['api_id'], unique=False)
    op.create_index(op.f('ix_api_version_id'), 'api_version', ['id'], unique=False)

    # 2. Agregar la columna activo a la tabla rol (con server_default para proteger datos existentes)
    op.add_column('rol', sa.Column('activo', sa.Boolean(), nullable=False, server_default=sa.text('true')))

    # 3. Agregar columnas agente_id y ultimo_login a la tabla de usuario si no existen
    connection = op.get_bind()
    columns = connection.execute(sa.text(
        "SELECT column_name FROM information_schema.columns WHERE table_name='usuario'"
    )).fetchall()
    existing_columns = {col[0] for col in columns}

    if 'agente_id' not in existing_columns:
        op.add_column('usuario', sa.Column('agente_id', sa.Integer(), nullable=True))
    if 'ultimo_login' not in existing_columns:
        op.add_column('usuario', sa.Column('ultimo_login', sa.DateTime(), nullable=True))

    # 4. Crear el vínculo FK seguro de agente_id en la tabla de usuario
    op.create_foreign_key('fk_usuario_agente', 'usuario', 'agentes', ['agente_id'], ['id'])


def downgrade() -> None:
    """Downgrade schema."""
    # 1. Remover FK fk_usuario_agente de la tabla de usuario
    op.drop_constraint('fk_usuario_agente', 'usuario', type_='foreignkey')

    # 2. Eliminar columnas agregadas a usuario
    op.drop_column('usuario', 'ultimo_login')
    op.drop_column('usuario', 'agente_id')

    # 3. Eliminar columna activo de la tabla rol
    op.drop_column('rol', 'activo')

    # 4. Eliminar tabla api_version y sus índices
    op.drop_index(op.f('ix_api_version_id'), table_name='api_version')
    op.drop_index(op.f('ix_api_version_api_id'), table_name='api_version')
    op.drop_table('api_version')
