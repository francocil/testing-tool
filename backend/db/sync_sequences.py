# ============================================================
#  UTILIDAD: Sincronización de Secuencias PostgreSQL
#  ✔ Fix IntegrityError (UniqueViolation) ✔ Task 86
# ============================================================

from sqlalchemy import text
from db.session import SessionLocal

def sync_all_sequences():
    """
    Escanea las tablas principales y ajusta los contadores de ID (sequences)
    al valor máximo actual + 1. Evita fallos en Login y CRUD.
    """
    db = SessionLocal()
    tablas = [
        "auditoria", "usuario", "rol", "permiso", "agentes", 
        "proyecto", "modulo", "caso_prueba", "paso", "ejecucion",
        "api", "parametro", "comentario"
    ]
    
    print("==> Iniciando sincronización de secuencias...")
    
    try:
        for tabla in tablas:
            # SQL dinámico para PostgreSQL para ajustar la secuencia
            query = f"""
                SELECT setval(
                    pg_get_serial_sequence('{tabla}', 'id'),
                    COALESCE((SELECT MAX(id) FROM {tabla}), 0) + 1,
                    false
                );
            """
            db.execute(text(query))
        db.commit()
        print("==> Secuencias sincronizadas exitosamente ✔")
    except Exception as e:
        db.rollback()
        print(f"==> ERROR al sincronizar: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    sync_all_sequences()