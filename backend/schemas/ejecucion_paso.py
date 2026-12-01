from __future__ import annotations

from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel

from schemas.ejecucion_paso_evidencia import EjecucionPasoEvidenciaResponse

# ============================================================
#  BASE
# ============================================================

class EjecucionPasoBase(BaseModel):
    tipo_resultado: Optional[str] = None
    request_json: Optional[Dict[str, Any]] = None
    response_json: Optional[Dict[str, Any]] = None
    asserts_json: Optional[List[Dict[str, Any]]] = None
    errores_json: Optional[List[str]] = None
    valor_obtenido: Optional[str] = None
    duracion_ms: Optional[float] = None
    parametros_snapshot: Optional[List[Dict[str, Any]]] = None
    asserts_snapshot: Optional[List[Dict[str, Any]]] = None
    auditoria_json: Optional[Dict[str, Any]] = None
    activo: bool = True

# ============================================================
#  CREATE
# ============================================================

class EjecucionPasoCreate(EjecucionPasoBase):
    ejecucion_id: int
    paso_id: int

# ============================================================
#  UPDATE
# ============================================================

class EjecucionPasoUpdate(BaseModel):
    tipo_resultado: Optional[str] = None
    request_json: Optional[Dict[str, Any]] = None
    response_json: Optional[Dict[str, Any]] = None
    asserts_json: Optional[List[Dict[str, Any]]] = None
    errores_json: Optional[List[str]] = None
    valor_obtenido: Optional[str] = None
    duracion_ms: Optional[float] = None
    parametros_snapshot: Optional[List[Dict[str, Any]]] = None
    asserts_snapshot: Optional[List[Dict[str, Any]]] = None
    activo: Optional[bool] = None

# ============================================================
#  RESPONSE
# ============================================================

class EjecucionPasoResponse(EjecucionPasoBase):
    id: int
    ejecucion_id: int
    paso_id: int
    paso_nombre: Optional[str] = None
    paso_orden: Optional[int] = None
    paso_tipo: Optional[str] = None
    paso_descripcion: Optional[str] = None
    paso_url: Optional[str] = None
    paso_detalle_adicional: Optional[str] = None
    fecha: datetime
    evidencias: List[EjecucionPasoEvidenciaResponse] = []

    class Config:
        from_attributes = True

# ============================================================
#  MAIN SCHEMA (LECTURA COMPLETA)
# ============================================================

class EjecucionPaso(EjecucionPasoResponse):
    """Schema principal de EjecucionPaso (lectura completa)."""
    pass

# ============================================================
#  RESULTADO MANUAL
# ============================================================

class ManualResult(BaseModel):
    estado: str  # "ok" | "error"
    resultado_texto: str
