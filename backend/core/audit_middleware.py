from starlette.middleware.base import BaseHTTPMiddleware
from fastapi import Request
import jose.jwt
import os

from core.audit_context import current_user_id, current_ip, current_user_agent


class AuditoriaMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        # 1. Metadata de Red
        ip = request.client.host if request.client else "127.0.0.1"
        ua = request.headers.get("User-Agent", "Unknown")

        # 2. Captura Forzada del Usuario
        u_id = None
        auth_header = request.headers.get("Authorization")

        if auth_header and auth_header.startswith("Bearer "):
            try:
                token = auth_header.split(" ")[1]

                secret = os.getenv("ACCESS_SECRET")
                if secret:
                    payload = jose.jwt.decode(token, secret, algorithms=["HS256"])

                    sub = payload.get("sub")
                    if isinstance(sub, (str, int)):
                        try:
                            u_id = int(sub)
                        except Exception:
                            u_id = None

            except Exception:
                u_id = None  # Token inválido o expirado

        # 3. Poblar el Contexto Global (Tarea 61)
        current_user_id.set(u_id)
        current_ip.set(ip)
        current_user_agent.set(ua)

        ruta = request.url.path.lower()

        # 🔥 CAMBIO CRÍTICO:
        # NO registrar login/refresh/logout aquí.
        # Esos eventos ya se registran con detalles en api/v1/auth.py.
        # Este middleware solo prepara el contexto para los listeners CRUD.

        return await call_next(request)
