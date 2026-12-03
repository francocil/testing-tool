import os
from pathlib import Path
from fastapi import FastAPI
from api.v1.api_v1 import main_router as api_router
from fastapi.staticfiles import StaticFiles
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

app.mount("/uploads", StaticFiles(directory=str(UPLOADS_DIR)), name="uploads")

# Middleware de auditoría
app.add_middleware(AuditoriaMiddleware)


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
