from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from db.session import get_db
from services.reporte_service import get_calidad_proyecto
from core.permissions import require_permission

router = APIRouter(prefix="/reportes", tags=["Reportes Operativos"])

@router.get("/proyecto/{proyecto_id}", dependencies=[Depends(require_permission("reporte_calidad_ver"))])
def calidad_proyecto_endpoint(proyecto_id: int, db: Session = Depends(get_db)):
    """Ruta solicitada por ProjectQualityPage.jsx (Task 69)."""
    return get_calidad_proyecto(db, proyecto_id)