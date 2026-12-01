from pydantic import BaseModel
from typing import Optional

class ScheduledJobCreate(BaseModel):
    caso_id: int
    intervalo_valor: int
    intervalo_unidad: str
    activo: bool = True
    entorno_id: Optional[int] = None

class ScheduledJobResponse(BaseModel):
    job_id: str
    caso_id: int
    intervalo_valor: int
    intervalo_unidad: str
    activo: bool
    ultima_ejecucion: Optional[str] = None
    proxima_ejecucion: Optional[str] = None
    entorno_id: Optional[int] = None
    telegram_configurado: Optional[bool] = None
    aviso_telegram: Optional[str] = None
