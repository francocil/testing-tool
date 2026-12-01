from __future__ import annotations
from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field

class PasoBase(BaseModel):
    nombre: str
    tipo: str  # manual | automatico | mixto | simulado | sql | script
    descripcion: str
    url: Optional[str] = None
    detalle_adicional: Optional[str] = None
    orden: int
    api_id: Optional[int] = None
    parametros_json: Optional[Dict[str, Any]] = None
    extraccion_contexto: Optional[Dict[str, Any]] = None
    codigo_fuente: Optional[str] = None
    activo: bool = True

class PasoCreate(PasoBase):
    caso_id: int
    asserts_memoria: Optional[List[Dict[str, Any]]] = None

class PasoUpdate(BaseModel):
    nombre: Optional[str] = None
    tipo: Optional[str] = None
    descripcion: Optional[str] = None
    url: Optional[str] = None
    detalle_adicional: Optional[str] = None
    orden: Optional[int] = None
    api_id: Optional[int] = None
    parametros_json: Optional[Dict[str, Any]] = None
    extraccion_contexto: Optional[Dict[str, Any]] = None
    codigo_fuente: Optional[str] = None
    activo: Optional[bool] = None
    asserts_memoria: Optional[List[Dict[str, Any]]] = None

class PasoResponse(PasoBase):
    id: int
    caso_id: int
    fecha_creacion: datetime
    fecha_actualizacion: Optional[datetime] = None
    creado_por_usuario_id: Optional[int] = None
    modificado_por_usuario_id: Optional[int] = None

    class Config:
        from_attributes = True

class PasoAssertSimple(BaseModel):
    id: int
    tipo: str
    expresion: Optional[str] = None
    operador: str
    valor_esperado: Optional[str] = None
    mensaje_error: Optional[str] = None
    responsable_nombre: Optional[str] = None
    responsable_telefono: Optional[str] = None
    orden: int

    class Config:
        from_attributes = True

class PasoWithAsserts(PasoResponse):
    asserts: List[PasoAssertSimple] = Field(default_factory=list)

class Paso(PasoResponse):
    pass
