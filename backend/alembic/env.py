import os
from logging.config import fileConfig

from alembic import context
from dotenv import load_dotenv
from sqlalchemy import create_engine, pool

load_dotenv()

from db.base import Base

import models.usuario
import models.rol
import models.permiso
import models.rol_permiso
import models.usuario_rol
import models.proyecto
import models.usuario_proyecto
import models.proyecto_documento
import models.modulo
import models.modulo_documento
import models.caso_prueba
import models.caso_prueba_version
import models.paso
import models.paso_documento
import models.paso_assert
import models.my_api
import models.api_version
import models.objeto_parametro
import models.ejecucion
import models.ejecucion_paso
import models.comentario
import models.agente
import models.area
import models.reparticion
import models.direccion
import models.auditoria
import models.password_reset
import models.snippet
import models.snippet_categoria
import models.entorno

config = context.config

DATABASE_URL = os.getenv("DATABASE_URL") or config.get_main_option("sqlalchemy.url")

target_metadata = Base.metadata

if config.config_file_name is not None:
    fileConfig(config.config_file_name)

def run_migrations_offline() -> None:
    context.configure(
        url=DATABASE_URL,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )

    with context.begin_transaction():
        context.run_migrations()

def run_migrations_online() -> None:
    connectable = create_engine(
        DATABASE_URL,
        poolclass=pool.NullPool,
    )

    with connectable.connect() as connection:
        context.configure(
            connection=connection, target_metadata=target_metadata
        )

        with context.begin_transaction():
            context.run_migrations()

if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
