from pydantic import BaseModel
from datetime import datetime
from typing import Optional

class ParametroBase(BaseModel):
    clave: str
    valor: str
    descripcion: Optional[str] = None
    categoria: Optional[str] = "GENERAL"

class ParametroCreate(ParametroBase):
    pass

class ParametroUpdate(BaseModel):
    valor: Optional[str] = None
    descripcion: Optional[str] = None
    categoria: Optional[str] = None

class ParametroResponse(ParametroBase):
    id: int
    fecha_actualizacion: datetime

    class Config:
        from_attributes = True