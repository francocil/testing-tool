from pydantic import BaseModel
from typing import Optional, Dict, Any
from datetime import datetime

class EntornoBase(BaseModel):
    nombre: str
    descripcion: Optional[str] = None
    base_url: Optional[str] = None
    variables_json: Optional[Dict[str, Any]] = None
    activo: bool = True
    es_default: bool = False

class EntornoCreate(EntornoBase):
    pass

class EntornoUpdate(BaseModel):
    nombre: Optional[str] = None
    descripcion: Optional[str] = None
    base_url: Optional[str] = None
    variables_json: Optional[Dict[str, Any]] = None
    activo: Optional[bool] = None
    es_default: Optional[bool] = None

class EntornoResponse(EntornoBase):
    id: int
    fecha_creacion: datetime
    fecha_actualizacion: datetime

    class Config:
        from_attributes = True
