from pydantic import BaseModel, EmailStr
from typing import Optional, List
from .rol import RolResponse


# ============================================================
#  LOGIN REQUEST
# ============================================================

class LoginRequest(BaseModel):
    email: EmailStr
    password: str


# ============================================================
#  AGENTE INFO EN AUTH
# ============================================================

class AgenteAuthInfo(BaseModel):
    id: int
    apellido_nombre: str
    dni: str
    cuil: str
    cargo: str
    email: EmailStr
    activo: bool
    reparticion_id: Optional[int] = None
    direccion_id: Optional[int] = None
    area_id: Optional[int] = None
    reparticion_nombre: Optional[str] = None
    direccion_nombre: Optional[str] = None
    area_nombre: Optional[str] = None

    class Config:
        from_attributes = True

# ============================================================
#  USUARIO AUTENTICADO (PAYLOAD)
# ============================================================

class AuthUser(BaseModel):
    id: int
    nombre: str
    email: EmailStr

    # Estado del usuario
    activo: bool

    # Auditoría de accesos
    ultimo_login: Optional[str] = None
    telegram_chat_id: Optional[str] = None
    session_timeout_minutes: Optional[int] = 30

    # Agente asociado
    agente_id: Optional[int] = None
    agente_nombre: Optional[str] = None
    agente: Optional[AgenteAuthInfo] = None

    # Roles del usuario autenticado
    roles: List[RolResponse]
    roles_ids: Optional[List[int]] = None

    # Permisos efectivos (calculados por get_current_user)
    permisos: Optional[List[str]] = None

    # Proyectos asignados (RF‑04)
    proyectos_asignados: Optional[List[int]] = None

    @classmethod
    def model_validate(cls, user):
        agente_data = None
        if getattr(user, "agente", None):
            a = user.agente
            agente_data = AgenteAuthInfo(
                id=a.id,
                apellido_nombre=a.apellido_nombre,
                dni=a.dni,
                cuil=a.cuil,
                cargo=a.cargo,
                email=a.email,
                activo=a.activo,
                reparticion_id=a.reparticion_id,
                direccion_id=a.direccion_id,
                area_id=a.area_id,
                reparticion_nombre=a.reparticion.nombre if getattr(a, "reparticion", None) else None,
                direccion_nombre=a.direccion.nombre if getattr(a, "direccion", None) else None,
                area_nombre=a.area.nombre if getattr(a, "area", None) else None,
            )

        return cls(
            id=user.id,
            nombre=user.nombre,
            email=user.email,
            activo=user.activo,
            ultimo_login=user.ultimo_login.isoformat() if user.ultimo_login else None,
            telegram_chat_id=getattr(user, "telegram_chat_id", None),
            session_timeout_minutes=(lambda: __import__('core.security', fromlist=['_get_expire_minutes'])._get_expire_minutes())(),
            agente_id=user.agente_id,
            agente_nombre=user.agente.apellido_nombre if getattr(user, "agente", None) else None,
            agente=agente_data,
            permisos=list(getattr(user, "_permisos_temp", [])), 
            roles=[RolResponse.model_validate(ur.rol) for ur in user.roles_relacion],
        )

    class Config:
        from_attributes = True


# ============================================================
#  LOGIN RESPONSE
# ============================================================

class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    usuario: AuthUser
    refresh_token: Optional[str] = None

    class Config:
        from_attributes = True
