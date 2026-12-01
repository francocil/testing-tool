from pydantic import BaseModel
from datetime import datetime
from typing import Optional
from .usuario import UsuarioResponse

class CasoMini(BaseModel):
    id: int
    nombre: str

    class Config:
        from_attributes = True

class UsuarioCasoBase(BaseModel):
    usuario_id: int
    caso_id: int

class UsuarioCasoCreate(UsuarioCasoBase):
    pass

class UsuarioCasoResponse(UsuarioCasoBase):
    id: int
    fecha_asignacion: datetime
    usuario: UsuarioResponse
    caso: CasoMini

    class Config:
        from_attributes = True

