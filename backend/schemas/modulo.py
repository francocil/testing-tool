from __future__ import annotations
from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field
from schemas.usuario_modulo import UsuarioModuloResponse


# ============================================================
#  BASE
# ============================================================

class ModuloBase(BaseModel):
    nombre: str
    tipo_interfaz: str
    tipo_gui: str
    descripcion: Optional[str] = None

    estado: str = "activo"
    activo: bool = True

    responsable_id: Optional[int] = None
    version: int = 1


# ============================================================
#  CREATE
# ============================================================

class ModuloCreate(ModuloBase):
    proyecto_id: int
    usuarios_ids: Optional[List[int]] = None


# ============================================================
#  UPDATE
# ============================================================

class ModuloUpdate(BaseModel):
    nombre: Optional[str] = None
    tipo_interfaz: Optional[str] = None
    tipo_gui: Optional[str] = None
    descripcion: Optional[str] = None

    estado: Optional[str] = None
    activo: Optional[bool] = None
    responsable_id: Optional[int] = None
    version: Optional[int] = None


# ============================================================
#  RESPONSE
# ============================================================

class ModuloResponse(ModuloBase):
    id: int
    proyecto_id: int
    fecha_creacion: datetime
    fecha_actualizacion: datetime

    creado_por_usuario_id: Optional[int] = None
    modificado_por_usuario_id: Optional[int] = None
    usuarios_relacion: List[UsuarioModuloResponse] = Field(default_factory=list)
    is_working_on: bool = False
    working_on_user_id: Optional[int] = None
    working_on_user_nombre: Optional[str] = None
    is_finished: bool = False
    finished_user_id: Optional[int] = None
    finished_user_nombre: Optional[str] = None
    casos_activos: int = 0
    casos_inactivos: int = 0
    total_casos: int = 0

    class Config:
        from_attributes = True


# ============================================================
#  MAIN SCHEMA (LECTURA COMPLETA)
# ============================================================

class Modulo(ModuloResponse):
    """Schema principal de Modulo (lectura completa)."""
    pass
