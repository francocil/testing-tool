# Quality Assurance Tool — Herramienta Institucional de Testing

Plataforma web integral para la gestión de proyectos, módulos, catálogo de APIs, diseño y ejecución de casos de prueba (automáticos, SQL, scripts Python y manuales con evidencia visual), programación recurrente (Scheduler), control de acceso por roles/permisos (RBAC), auditoría y reportes PDF.

---

## Stack Tecnológico

* **Backend**: Python 3.11+, FastAPI, SQLAlchemy 2.0, Alembic, PostgreSQL 15+, ReportLab, FastAPI-Mail.
* **Frontend**: React 19, Vite, Material UI (MUI), Redux Toolkit, Axios.
* **Infraestructura**: Docker & Docker Compose (PostgreSQL + FastAPI + Nginx).

---

## Estructura del Proyecto

```text
testing-tool/
├── backend/                # API REST FastAPI, modelos SQLAlchemy, migraciones Alembic
│   ├── alembic/            # Migraciones de base de datos
│   ├── api/                # Endpoints v1 (auth y router principal)
│   ├── core/               # Seguridad JWT, permisos RBAC y auditoría
│   ├── db/                 # Sesión, base e inicialización
│   ├── models/             # Modelos ORM
│   ├── routes/             # Rutas por dominio
│   ├── schemas/            # Esquemas Pydantic
│   ├── services/           # Lógica de negocio, motor de ejecución, PDF, scheduler
│   ├── uploads/            # Archivos adjuntos y evidencias (ignorado en Git)
│   ├── .env.example        # Plantilla de variables de entorno del backend
│   ├── requirements.txt    # Dependencias Python
│   └── seed_inicial.py     # Carga inicial de roles, permisos, parámetros y admin
├── frontend/               # Aplicación SPA React + Vite + MUI
│   ├── public/             # Activos estáticos e identidad visual
│   ├── src/                # Componentes, páginas, contexto de permisos y clientes API
│   ├── .env.example        # Plantilla de variables de entorno del frontend
│   └── package.json        # Dependencias Node
├── .env.example            # Variables globales para Docker Compose
└── docker-compose.yml      # Orquestación de DB + Backend + Frontend
```

---

## Requisitos Previos

* **Opción recomendada (Docker)**: Docker y Docker Compose.
* **Opción desarrollo local**:
  * Python 3.11+
  * Node.js 20+ y npm
  * PostgreSQL 15+

---

## Inicio Rápido con Docker Compose

1. Copiar las plantillas de variables de entorno y completar las claves:
   ```bash
   cp .env.example .env
   cp .env.example backend/.env
   cp frontend/.env.example frontend/.env
   ```
   > **Importante**: Generar claves seguras para `ACCESS_SECRET` y `REFRESH_SECRET` (por ejemplo con `openssl rand -hex 32`).

2. Construir y levantar los servicios:
   ```bash
   docker compose up --build -d
   ```

3. Ejecutar migraciones y seed inicial (solo la primera vez):
   ```bash
   docker compose exec backend alembic upgrade head
   docker compose exec backend python seed_inicial.py
   ```

4. Acceder a la aplicación:
   * **Frontend**: `http://localhost:5173` (o `http://localhost:80`)
   * **API Docs (Swagger)**: `http://localhost:8000/docs`

---

## Instalación en Desarrollo Local

### 1. Backend (FastAPI)

```bash
cd backend
python -m venv venv
# Windows (PowerShell):
.\venv\Scripts\Activate.ps1
# Linux / macOS:
# source venv/bin/activate

pip install -r requirements.txt
cp .env.example .env   # Editar DATABASE_URL, ACCESS_SECRET y REFRESH_SECRET

alembic upgrade head
python seed_inicial.py
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

### 2. Frontend (React + Vite)

```bash
cd frontend
npm install
cp .env.example .env   # Ajustar VITE_API_URL si el backend corre en otra IP/puerto
npm run dev
```

---

## Credenciales Iniciales

Al ejecutar `seed_inicial.py` se crea un usuario administrador por defecto:

* **Email**: `admin@local.com`
* **Contraseña**: `admin123`

> **Seguridad**: Cambiar esta contraseña inmediatamente después del primer inicio de sesión en entornos compartidos o productivos.

---

## Subida Inicial a Gitea (Historial Limpio)

Si este repositorio se sube por primera vez a Gitea y querés garantizar un historial limpio (sin archivos `.env` ni compilados previos):

```bash
git checkout --orphan main-gitea
git add -A
git commit -m "chore: initial release for Gitea"
git remote add gitea http://<tu-servidor-gitea>/<usuario-u-org>/testing-tool.git
git push -u gitea main-gitea:main
```
