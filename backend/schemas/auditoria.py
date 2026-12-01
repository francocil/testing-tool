from pydantic import BaseModel
from datetime import datetime
from typing import Any

# ============================================================
#  BASE
# ============================================================
class AuditoriaBase(BaseModel):
    usuario_id: int | None = None
    accion: str
    ip: str | None = None
    user_agent: str | None = None
    entidad_tipo: str | None = None
    entidad_id: int | None = None
    detalles: Any | None = None

# ============================================================
#  CREATE
# ============================================================
class AuditoriaCreate(AuditoriaBase):
    pass

# ============================================================
#  OUT
# ============================================================
class AuditoriaOut(AuditoriaBase):
    id: int
    fecha: datetime
    usuario_nombre: str | None = None  # 🔥 Mapeado automático de la propiedad del modelo

    class Config:
        from_attributes = True
