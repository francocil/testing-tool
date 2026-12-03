from __future__ import annotations
from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field
from schemas.usuario import UsuarioResponse
from schemas.usuario_caso import UsuarioCasoResponse

# ============================================================
#  BASE
# ============================================================
class CasoPruebaBase(BaseModel):
    nombre: str
    objetivo: Optional[str] = None
    descripcion: Optional[str] = None
    precondiciones: Optional[str] = None
    postcondiciones: Optional[str] = None
    estado: str = "activo"
    activo: bool = True
    porcentaje_aceptacion: Optional[float] = Field(None, ge=1, le=100, description="Porcentaje de aceptación entre 1% y 100%")
    asignado_a_usuario_id: Optional[int] = None
    usuario_prueba: Optional[str] = None
    perfil_prueba: Optional[str] = None

# ============================================================
#  CREATE
# ============================================================
class CasoPruebaCreate(CasoPruebaBase):
    modulo_id: int
    proyecto_id: Optional[int] = None

# ============================================================
#  UPDATE
# ============================================================
class CasoPruebaUpdate(BaseModel):
    nombre: Optional[str] = None
    objetivo: Optional[str] = None
    descripcion: Optional[str] = None
    precondiciones: Optional[str] = None
    postcondiciones: Optional[str] = None
    estado: Optional[str] = None
    activo: Optional[bool] = None
    porcentaje_aceptacion: Optional[float] = Field(None, ge=1, le=100, description="Porcentaje de aceptación entre 1% y 100%")
    asignado_a_usuario_id: Optional[int] = None
    usuario_prueba: Optional[str] = None
    perfil_prueba: Optional[str] = None

# ============================================================
#  CLONAR
# ============================================================
class CasoPruebaClonar(BaseModel):
    nombre: str = Field(..., min_length=1, max_length=200, description="Nuevo nombre obligatorio para el caso clonado")
    modulo_id: Optional[int] = Field(None, description="Módulo destino (opcional, por defecto el mismo)")

# ============================================================
#  RESPONSE (DETALLE)
# ============================================================
class CasoPruebaResponse(CasoPruebaBase):
    id: int
    modulo_id: int
    proyecto_id: Optional[int] = None
    version_actual: int
    fecha_creacion: datetime
    fecha_actualizacion: Optional[datetime] = None
    creado_por_usuario_id: Optional[int] = None
    modificado_por_usuario_id: Optional[int] = None
    asignado_a: Optional[UsuarioResponse] = None
    usuarios_relacion: List[UsuarioCasoResponse] = Field(default_factory=list)
    cantidad_ejecuciones: int = 0

    class Config:
        from_attributes = True

# ============================================================
#  RESPONSE CON PASOS (DETALLE COMPLETO)
# ============================================================
class PasoSimple(BaseModel):
    id: int
    nombre: str
    orden: int

    class Config:
        from_attributes = True

class CasoPruebaWithPasos(CasoPruebaResponse):
    pasos: List[PasoSimple] = Field(default_factory=list)

# ============================================================
#  MAIN SCHEMA (LECTURA COMPLETA)
# ============================================================
class CasoPrueba(CasoPruebaResponse):
    """Schema principal de CasoPrueba (lectura completa)."""
    pass

# ============================================================
#  CASO PRUEBA FALLIDO (PERFIL DESARROLLADOR / QA)
# ============================================================
class UltimaEjecucionFallida(BaseModel):
    id: int
    fecha: Optional[datetime] = None
    resultado_global: Optional[str] = None
    estado: Optional[str] = None
    duracion_ms: Optional[int] = None
    usuario_nombre: Optional[str] = None
    porcentaje_aceptacion: Optional[float] = None
    pasos_totales: int = 0
    pasos_fallidos: int = 0
    estado_resolucion: Optional[str] = None
    comentario_resolucion: Optional[str] = None
    resuelto_por_nombre: Optional[str] = None
    fecha_resolucion: Optional[datetime] = None

    class Config:
        from_attributes = True

class UsuarioAsignadoSimple(BaseModel):
    id: int
    nombre: str
    email: Optional[str] = None

    class Config:
        from_attributes = True

class CasoPruebaFallido(BaseModel):
    id: int
    nombre: str
    objetivo: Optional[str] = None
    descripcion: Optional[str] = None
    estado: str
    modulo_id: int
    modulo_nombre: str
    proyecto_id: int
    proyecto_nombre: str
    porcentaje_aceptacion: Optional[float] = None
    ultima_ejecucion: Optional[UltimaEjecucionFallida] = None
    asignados: List[UsuarioAsignadoSimple] = Field(default_factory=list)
    es_mio: bool = False

    class Config:
        from_attributes = True
