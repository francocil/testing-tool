from pydantic import BaseModel
from datetime import datetime
from typing import Optional
from .usuario import UsuarioResponse

class ModuloMini(BaseModel):
    id: int
    nombre: str

    class Config:
        from_attributes = True

class UsuarioModuloBase(BaseModel):
    usuario_id: int
    modulo_id: int

class UsuarioModuloCreate(UsuarioModuloBase):
    pass

class UsuarioModuloUpdate(BaseModel):
    usuario_id: Optional[int] = None
    modulo_id: Optional[int] = None

class UsuarioModuloResponse(UsuarioModuloBase):
    id: int
    fecha_asignacion: datetime
    usuario: UsuarioResponse
    modulo: ModuloMini

    class Config:
        from_attributes = True
