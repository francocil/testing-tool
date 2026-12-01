from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from datetime import datetime

class CasoPruebaVersionBase(BaseModel):
    caso_id: int
    nro_version: int
    objetivo: Optional[str] = None
    porcentaje_aceptacion: Optional[float] = None
    pasos_snapshot: Optional[List[Dict[str, Any]]] = None

class CasoPruebaVersionCreate(CasoPruebaVersionBase):
    pass

class CasoPruebaVersionUpdate(BaseModel):
    objetivo: Optional[str] = None
    porcentaje_aceptacion: Optional[float] = None
    pasos_snapshot: Optional[List[Dict[str, Any]]] = None

class CasoPruebaVersionResponse(CasoPruebaVersionBase):
    id: int
    fecha: datetime

    model_config = {
        "from_attributes": True
    }
