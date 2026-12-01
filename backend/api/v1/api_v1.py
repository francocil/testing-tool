from fastapi import APIRouter


# ============================================================
# AUTENTICACIÓN Y SESIONES
# ============================================================

from api.v1.auth import router as auth_router


# ============================================================
# USUARIOS, ROLES Y ASIGNACIONES
# ============================================================

from routes.usuario import router as usuario_router
from routes.rol import router as rol_router
from routes.usuario_rol import router as usuario_rol_router
from routes.usuario_proyecto import router as usuario_proyecto_router
from routes.usuario_modulo import router as usuario_modulo_router
from routes.usuario_caso import router as usuario_caso_router


# ============================================================
# SEGURIDAD Y PERMISOS
# ============================================================

from routes.permiso import router as permiso_router
from routes.rol_permiso import router as rol_permiso_router


# ============================================================
# PROYECTOS, MÓDULOS Y DOCUMENTACIÓN
# ============================================================

from routes.proyecto import router as proyecto_router
from routes.modulo import router as modulo_router
from routes.modulo_documento import router as modulo_documento_router
from routes.proyecto_documento import router as proyecto_documento_router


# ============================================================
# CASOS DE PRUEBA Y PASOS
# ============================================================

from routes.caso_prueba import router as caso_prueba_router
from routes.caso_prueba_version import router as caso_prueba_version_router
from routes.paso import router as paso_router
from routes.paso_documento import router as paso_documento_router
from routes.paso_assert import router as paso_assert_router
from routes.snippet import router as snippet_router


# ============================================================
# EJECUCIONES Y RESULTADOS
# ============================================================

from routes.ejecucion import router as ejecucion_router
from routes.ejecucion_paso import router as ejecucion_paso_router
from routes.comentario import router as comentario_router
from routes.scheduler import router as scheduler_router
from routes.ejecucion_pdf import router as ejecucion_pdf_router


# ============================================================
# API EXTERNAS, PARÁMETROS Y ENTORNOS
# ============================================================

from routes.my_api import router as test_api_router
from routes.objeto_parametro import router as objeto_parametro_router
from routes.parametro import router as parametro_router
from routes.entorno import router as entorno_router


# ============================================================
# AUDITORÍA INSTITUCIONAL
# ============================================================

from routes import auditoria


# ============================================================
# AGENTES DEL SISTEMA
# ============================================================

from routes import agente


# ============================================================
# MODELO ORGANIZATIVO
# REPARTICIÓN / DIRECCIÓN / ÁREA
# ============================================================

from routes.reparticion import router as reparticion_router
from routes.direccion import router as direccion_router
from routes.area import router as area_router


# ============================================================
# REPORTES
# ============================================================

from routes.reportes_dashboard import router as reportes_dashboard_router
from routes.reportes import router as reportes_operativos_router


# ============================================================
# ROUTER PRINCIPAL /api/v1
# ============================================================

main_router = APIRouter(
    prefix="/api/v1"
)


# ============================================================
# AUTENTICACIÓN
# ============================================================

main_router.include_router(auth_router)


# ============================================================
# USUARIOS, ROLES Y ASIGNACIONES
# ============================================================

main_router.include_router(usuario_router)
main_router.include_router(rol_router)
main_router.include_router(usuario_rol_router)
main_router.include_router(usuario_proyecto_router)
main_router.include_router(usuario_modulo_router)
main_router.include_router(usuario_caso_router)


# ============================================================
# SEGURIDAD Y PERMISOS
# ============================================================

main_router.include_router(permiso_router)
main_router.include_router(rol_permiso_router)


# ============================================================
# PROYECTOS, MÓDULOS Y DOCUMENTACIÓN
# ============================================================

main_router.include_router(proyecto_router)
main_router.include_router(modulo_router)
main_router.include_router(modulo_documento_router)
main_router.include_router(proyecto_documento_router)


# ============================================================
# CASOS DE PRUEBA Y PASOS
# ============================================================

main_router.include_router(caso_prueba_router)
main_router.include_router(caso_prueba_version_router)
main_router.include_router(paso_router)
main_router.include_router(paso_documento_router)
main_router.include_router(paso_assert_router)
main_router.include_router(snippet_router)


# ============================================================
# EJECUCIONES Y RESULTADOS
# ============================================================

main_router.include_router(ejecucion_router)
main_router.include_router(ejecucion_paso_router)
main_router.include_router(scheduler_router)
main_router.include_router(comentario_router)

# Router para generación de reportes PDF de ejecuciones
main_router.include_router(ejecucion_pdf_router)


# ============================================================
# API EXTERNAS, PARÁMETROS Y ENTORNOS
# ============================================================

main_router.include_router(test_api_router)
main_router.include_router(objeto_parametro_router)
main_router.include_router(parametro_router)
main_router.include_router(entorno_router)


# ============================================================
# AUDITORÍA Y AGENTES
# ============================================================

main_router.include_router(auditoria.router)
main_router.include_router(agente.router)


# ============================================================
# MODELO ORGANIZATIVO
# ============================================================

main_router.include_router(reparticion_router)
main_router.include_router(direccion_router)
main_router.include_router(area_router)


# ============================================================
# REPORTES
# ============================================================

main_router.include_router(reportes_dashboard_router)
main_router.include_router(reportes_operativos_router)