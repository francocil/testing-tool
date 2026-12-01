from datetime import datetime
from pydantic import BaseModel, ConfigDict

class EjecucionPasoEvidenciaBase(BaseModel):
    ejecucion_paso_id: int
    archivo_path: str
    nombre_original: str | None = None
    mime_type: str | None = None
    tamano_bytes: int | None = None

class EjecucionPasoEvidenciaCreate(EjecucionPasoEvidenciaBase):
    usuario_id: int | None = None

class EjecucionPasoEvidenciaResponse(EjecucionPasoEvidenciaBase):
    id: int
    fecha_creacion: datetime
    usuario_id: int | None = None

    model_config = ConfigDict(
        from_attributes=True
    )