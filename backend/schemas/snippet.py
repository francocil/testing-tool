from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class SnippetBase(BaseModel):
    nombre: str
    descripcion: Optional[str] = None
    categoria: Optional[str] = "GENERAL"
    tipo: str
    expresion: Optional[str] = None
    operador: str
    valor_esperado: Optional[str] = None
    mensaje_error: Optional[str] = None
    activo: bool = True

class SnippetCreate(SnippetBase):
    pass

class SnippetUpdate(BaseModel):
    nombre: Optional[str] = None
    descripcion: Optional[str] = None
    categoria: Optional[str] = None
    tipo: Optional[str] = None
    expresion: Optional[str] = None
    operador: Optional[str] = None
    valor_esperado: Optional[str] = None
    mensaje_error: Optional[str] = None
    activo: Optional[bool] = None

class SnippetResponse(SnippetBase):
    id: int
    fecha_creacion: datetime

    class Config:
        from_attributes = True


class SnippetCategoriaBase(BaseModel):
    nombre: str
    descripcion: Optional[str] = None
    activo: bool = True


class SnippetCategoriaCreate(SnippetCategoriaBase):
    pass


class SnippetCategoriaUpdate(BaseModel):
    nombre: Optional[str] = None
    descripcion: Optional[str] = None
    activo: Optional[bool] = None


class SnippetCategoriaResponse(SnippetCategoriaBase):
    id: int
    fecha_creacion: datetime
    cantidad_snippets: int = 0

    class Config:
        from_attributes = True
