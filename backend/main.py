import os
from pathlib import Path
from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse, Response
from api.v1.api_v1 import main_router as api_router
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
from core.audit_middleware import AuditoriaMiddleware
from services.scheduler_service import start_scheduler_worker, stop_scheduler_worker

load_dotenv()

BASE_DIR = Path(__file__).resolve().parent
UPLOADS_DIR = (BASE_DIR / "uploads").resolve()

app = FastAPI(
    title="Testing Tool API",
    version="1.0.0",
    description="Backend institucional para la herramienta de testing automatizado"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["Content-Disposition", "X-Total-Count"],
)

# Registra evento de inicio para el Worker del Scheduler en segundo plano
@app.on_event("startup")
async def startup_event():
    try:
        from sqlalchemy import text
        from db.session import engine
        with engine.begin() as conn:
            conn.execute(text("ALTER TABLE paso ADD COLUMN IF NOT EXISTS url VARCHAR(500);"))
            conn.execute(text("ALTER TABLE paso ADD COLUMN IF NOT EXISTS detalle_adicional TEXT;"))
            conn.execute(text("ALTER TABLE ejecucion_paso_evidencia ADD COLUMN IF NOT EXISTS contenido_bytes BYTEA;"))
            conn.execute(text("ALTER TABLE paso_assert ALTER COLUMN responsable_nombre TYPE TEXT;"))
            conn.execute(text("ALTER TABLE paso_assert ALTER COLUMN responsable_telefono TYPE TEXT;"))
            conn.execute(text("ALTER TABLE entorno ADD COLUMN IF NOT EXISTS proyecto_id INTEGER REFERENCES proyecto(id) ON DELETE CASCADE;"))
            conn.execute(text("CREATE INDEX IF NOT EXISTS ix_entorno_proyecto_id ON entorno(proyecto_id);"))
            conn.execute(text("DROP INDEX IF EXISTS ix_entorno_nombre;"))
            conn.execute(text("ALTER TABLE entorno DROP CONSTRAINT IF EXISTS entorno_nombre_key;"))
            conn.execute(text("CREATE INDEX IF NOT EXISTS ix_entorno_nombre_nonuniq ON entorno(nombre);"))
            conn.execute(text("""
                CREATE TABLE IF NOT EXISTS usuario_caso (
                    id SERIAL PRIMARY KEY,
                    usuario_id INTEGER NOT NULL REFERENCES usuario(id) ON DELETE CASCADE,
                    caso_id INTEGER NOT NULL REFERENCES caso_prueba(id) ON DELETE CASCADE,
                    fecha_asignacion TIMESTAMP DEFAULT now()
                );
                CREATE INDEX IF NOT EXISTS ix_usuario_caso_id ON usuario_caso(id);
                CREATE INDEX IF NOT EXISTS ix_usuario_caso_usuario_id ON usuario_caso(usuario_id);
                CREATE INDEX IF NOT EXISTS ix_usuario_caso_caso_id ON usuario_caso(caso_id);
            """))
            conn.execute(text("""
                CREATE TABLE IF NOT EXISTS bot_perfil (
                    id SERIAL PRIMARY KEY,
                    tipo VARCHAR(30) NOT NULL,
                    clave VARCHAR(80) NOT NULL,
                    etiqueta VARCHAR(160) NOT NULL,
                    config_json JSONB NOT NULL DEFAULT '{}'::jsonb,
                    activo BOOLEAN NOT NULL DEFAULT TRUE,
                    orden INTEGER NOT NULL DEFAULT 0,
                    fecha_creacion TIMESTAMP DEFAULT now(),
                    fecha_actualizacion TIMESTAMP DEFAULT now(),
                    CONSTRAINT uq_bot_perfil_tipo_clave UNIQUE (tipo, clave)
                );
                CREATE INDEX IF NOT EXISTS ix_bot_perfil_tipo ON bot_perfil(tipo);
            """))
            conn.execute(text("""
                CREATE TABLE IF NOT EXISTS bot_escenario (
                    id SERIAL PRIMARY KEY,
                    caso_id INTEGER NOT NULL REFERENCES caso_prueba(id) ON DELETE CASCADE,
                    nombre VARCHAR(150) NOT NULL,
                    config_json JSONB NOT NULL DEFAULT '{}'::jsonb,
                    creado_por INTEGER REFERENCES usuario(id) ON DELETE SET NULL,
                    fecha_creacion TIMESTAMP DEFAULT now(),
                    fecha_actualizacion TIMESTAMP DEFAULT now()
                );
                CREATE INDEX IF NOT EXISTS ix_bot_escenario_caso_id ON bot_escenario(caso_id);
            """))
        # Sembrar perfiles y parámetros de bots por defecto si aún no existen
        try:
            from db.session import SessionLocal
            from services.bot_swarm_service import asegurar_config_bots_inicial
            _db_seed = SessionLocal()
            try:
                asegurar_config_bots_inicial(_db_seed)
            finally:
                _db_seed.close()
        except Exception as seed_exc:
            print(f"[STARTUP] Aviso sembrando config inicial de bots: {seed_exc}")
    except Exception as exc:
        print(f"[STARTUP] Aviso al verificar columna detalle_adicional en tabla paso: {exc}")
    start_scheduler_worker()

@app.on_event("shutdown")
async def shutdown_event():
    stop_scheduler_worker()

# Routers
app.include_router(api_router)

# Archivos estáticos (asegurar directorio existe respecto a backend/)
UPLOADS_DIR.mkdir(parents=True, exist_ok=True)
(UPLOADS_DIR / "evidencias").mkdir(parents=True, exist_ok=True)

@app.get("/uploads/{file_path:path}", include_in_schema=False)
def serve_upload_with_db_fallback(file_path: str):
    """
    Sirve archivos de /uploads/ desde disco local; si no existen en este servidor/contenedor,
    recupera los bytes desde PostgreSQL (ejecucion_paso_evidencia.contenido_bytes) y los cachea en disco.
    """
    import mimetypes
    norm_rel = file_path.replace("\\", "/").lstrip("/")
    target = (UPLOADS_DIR / norm_rel).resolve()

    # Protección contra path traversal
    if not str(target).startswith(str(UPLOADS_DIR)):
        raise HTTPException(status_code=403, detail="Ruta no permitida")

    if target.is_file():
        return FileResponse(str(target))

    # Fallback a PostgreSQL BYTEA
    try:
        from db.session import SessionLocal
        from sqlalchemy import text as sa_text
        db = SessionLocal()
        try:
            candidates = [f"uploads/{norm_rel}", norm_rel]
            row = db.execute(
                sa_text(
                    "SELECT contenido_bytes, mime_type FROM ejecucion_paso_evidencia "
                    "WHERE archivo_path = :p1 OR archivo_path = :p2 "
                    "ORDER BY id DESC LIMIT 1"
                ),
                {"p1": candidates[0], "p2": candidates[1]},
            ).fetchone()
        finally:
            db.close()

        if row and row[0]:
            data = bytes(row[0])
            mime = row[1] or mimetypes.guess_type(norm_rel)[0] or "application/octet-stream"
            try:
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_bytes(data)
            except Exception:
                pass
            return Response(
                content=data,
                media_type=mime,
                headers={"Cache-Control": "public, max-age=86400"},
            )
    except Exception as exc:
        print(f"[UPLOADS FALLBACK] Error recuperando '{norm_rel}' desde BD: {exc}")

    raise HTTPException(status_code=404, detail="Archivo no encontrado")

# Middleware de auditoría
app.add_middleware(AuditoriaMiddleware)


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
