"""sincronizar valores del enum de comentarios

Revision ID: 2026_07_27_fix_comentario_enum
Revises: 2026_07_23_fix_auditoria_json_column
Create Date: 2026-07-27

"""
from alembic import op
import sqlalchemy as sa

# Identificadores de revisión
revision = '2026_07_27_fix_comentario_enum'
down_revision = '2026_07_23_fix_auditoria_json_column'

def upgrade() -> None:
    # 1. Añadimos los nuevos valores al tipo ENUM existente en PostgreSQL
    # Nota: COMMIT es necesario porque ALTER TYPE no puede ejecutarse en bloques de transacciones en algunas versiones de PG.
    op.execute("COMMIT")
    
    # Valores sincronizados con models/comentario.py (Task 64)
    nuevos_valores = ["CASO_PRUEBA", "OBJETO_PARAMETRO", "AGENTE"]
    
    for valor in nuevos_valores:
        try:
            op.execute(f"ALTER TYPE entidadtipo_enum ADD VALUE '{valor}'")
        except Exception:
            # Si el valor ya existe (ej: AGENTE), ignoramos el error para continuar
            pass

def downgrade() -> None:
    # PostgreSQL no soporta fácilmente la eliminación de valores de un ENUM.
    # En un downgrade real, se tendría que recrear el tipo, pero es una operación de alto riesgo.
    pass