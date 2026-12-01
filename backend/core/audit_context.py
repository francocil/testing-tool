from contextvars import ContextVar

# Contexto global para auditoría forense (Task 61)
# Permite pasar metadata del Request (FastAPI) hacia los Eventos (SQLAlchemy)
current_user_id: ContextVar[int | None] = ContextVar("current_user_id", default=None)
current_ip: ContextVar[str | None] = ContextVar("current_ip", default=None)
current_user_agent: ContextVar[str | None] = ContextVar("current_user_agent", default=None)