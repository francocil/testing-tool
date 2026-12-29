"""
Seed institucional del sistema (VERSIÓN FINAL DEFINITIVA CON SNIPPETS QA)
- Crea permisos institucionales (matriz completa)
- Crea roles institucionales (8 roles)
- Asigna permisos a roles
- Crea usuario administrador inicial
- Crea parámetros globales (Task 59)
- Resetea secuencias si las tablas están vacías
- Puebla las plantillas de Snippets QA completas en la tabla snippet
"""

import models
from sqlalchemy.orm import Session
from sqlalchemy import text
from db.session import SessionLocal, engine
from db.base import Base
from models.entorno import Entorno
from models.permiso import Permiso
from models.rol import Rol
from models.rol_permiso import RolPermiso
from models.usuario import Usuario
from models.usuario_rol import UsuarioRol
from models.parametro import Parametro
from models.snippet import Snippet
from models.snippet_categoria import SnippetCategoria
from core.security import hash_password

# ============================================================
# PERMISOS INSTITUCIONALES (MATRIZ COMPLETA)
# ============================================================
PERMISOS = [
    # ---------------- PROYECTOS ----------------
    "proyecto_ver_todos", "proyecto_crear", "proyecto_editar", "proyecto_eliminar",
    "reporte_calidad_ver",
    # ---------------- MÓDULOS ----------------
    "modulo_ver", "modulo_crear", "modulo_editar", "modulo_eliminar",
    # ---------------- CASOS ----------------
    "caso_ver_modulo", "caso_crear", "caso_editar", "caso_eliminar", "caso_versionar",
    # ---------------- PASOS ----------------
    "paso_ver_caso", "paso_crear", "paso_editar", "paso_eliminar",
    # ---------------- EJECUCIONES ----------------
    "ejecucion_ver_todos", "ejecucion_crear", "ejecucion_editar", "ejecucion_eliminar",
    "ejecucion_ejecutar", "ejecucion_abort", "ejecucion_registrar_manual",
    "ejecucion_marcar_resuelto",
    # ---------------- APIs ----------------
    "api_ver", "api_crear", "api_editar", "api_eliminar", "api_probar", "api_versionar",
    # ---------------- DOCUMENTOS ----------------
    "ver_documentos", "crear_documentos", "eliminar_documento", "descargar_documento",
    # ---------------- AUDITORÍA ----------------
    "auditoria_ver",
    # ---------------- SEGURIDAD ----------------
    "seguridad_usuario_ver", "seguridad_usuario_crear", "seguridad_usuario_editar", "seguridad_usuario_eliminar",
    "seguridad_rol_ver", "seguridad_rol_crear", "seguridad_rol_editar", "seguridad_rol_eliminar",
    "seguridad_permiso_ver", "seguridad_permiso_crear", "seguridad_permiso_editar", "seguridad_permiso_eliminar",
    "seguridad_usuario_rol_asignar", "seguridad_rol_permiso_asignar",
    # ---------------- ORGANIGRAMA ----------------
    "ver_reparticiones", "crear_reparticion", "editar_reparticion", "eliminar_reparticion",
    "ver_direcciones", "crear_direccion", "editar_direccion", "eliminar_direccion",
    "ver_areas", "crear_area", "editar_area", "eliminar_area",
    "ver_organigrama",
    # ---------------- PARÁMETROS ----------------
    "parametro_ver", "parametro_crear", "parametro_editar", "parametro_eliminar",
    "apariencia_ver",
]

# ============================================================
# ROLES INSTITUCIONALES (LOS 8 QUE YA EXISTEN)
# ============================================================
ROLES = {
    "ADMINISTRADOR": PERMISOS,
    "RESPONSABLE_AREA": [
        "proyecto_ver_todos", "proyecto_crear", "proyecto_editar",
        "modulo_ver", "modulo_crear", "modulo_editar",
        "caso_ver_modulo", "caso_crear", "caso_editar",
        "paso_ver_caso", "paso_crear", "paso_editar",
        "ejecucion_ver_todos", "ejecucion_ejecutar",
        "api_ver", "api_probar",
        "ver_documentos", "crear_documentos", "eliminar_documento", "descargar_documento",
        "auditoria_ver",
        "ver_organigrama",
    ],
    "TESTER": [
        "proyecto_ver_todos",
        "modulo_ver",
        "modulo_crear",
        "modulo_editar",
        "modulo_eliminar",
        "caso_ver_modulo",
        "caso_crear",
        "caso_editar",
        "caso_eliminar",
        "caso_versionar",
        "paso_ver_caso",
        "paso_crear",
        "paso_editar",
        "paso_eliminar",
        "ejecucion_ver_todos", "ejecucion_crear", "ejecucion_ejecutar", "ejecucion_registrar_manual",
        "api_ver", "api_probar",
        "ver_documentos", "descargar_documento",
        "ver_organigrama",
    ],
    "DESARROLLADOR": [
        "proyecto_ver_todos",
        "modulo_ver",
        "caso_ver_modulo",
        "paso_ver_caso",
        "ejecucion_ver_todos",
        "ejecucion_marcar_resuelto",
        "api_ver", "api_crear", "api_editar", "api_eliminar", "api_probar", "api_versionar",
        "ver_documentos", "descargar_documento",
        "ver_organigrama",
    ],
    "VISOR": [
        "proyecto_ver_todos",
        "modulo_ver",
        "caso_ver_modulo",
        "paso_ver_caso",
        "ejecucion_ver_todos",
        "api_ver",
        "ver_documentos", "descargar_documento",
        "ver_organigrama",
    ],
    "OPERADOR_ORGANIGRAMA": [
        "ver_reparticiones", "crear_reparticion", "editar_reparticion", "eliminar_reparticion",
        "ver_direcciones", "crear_direccion", "editar_direccion", "eliminar_direccion",
        "ver_areas", "crear_area", "editar_area", "eliminar_area",
        "ver_organigrama",
    ],
    "VISOR_ORGANIGRAMA": [
        "ver_reparticiones",
        "ver_direcciones",
        "ver_areas",
        "ver_organigrama",
    ],
    "SUPERVISOR_QA": [
        "proyecto_ver_todos",
        "modulo_ver",
        "caso_ver_modulo", "caso_editar",
        "paso_ver_caso", "paso_editar",
        "ejecucion_ver_todos",
        "api_ver",
        "auditoria_ver",
        "ver_organigrama",
    ],
}

# ============================================================
# PARÁMETROS GLOBALES ACTIVOS DEL SISTEMA (100% EN USO)
# ============================================================
PARAMETROS_SISTEMA = [
    # ---------------- SEGURIDAD ----------------
    {
        "clave": "JWT_ACCESS_TOKEN_EXPIRE_MINUTES",
        "valor": "60",
        "categoria": "SEGURIDAD",
        "descripcion": "Tiempo de validez del token JWT de acceso en minutos."
    },
    {
        "clave": "REFRESH_TOKEN_EXPIRE_DAYS",
        "valor": "7",
        "categoria": "SEGURIDAD",
        "descripcion": "Días de validez del refresh token antes de exigir nuevo login."
    },
    {
        "clave": "TIME_SESSION",
        "valor": "60",
        "categoria": "SEGURIDAD",
        "descripcion": "Tiempo límite de inactividad de sesión en minutos."
    },
    {
        "clave": "PASSWORD_MIN_LENGTH",
        "valor": "8",
        "categoria": "SEGURIDAD",
        "descripcion": "Longitud mínima obligatoria al restablecer contraseñas."
    },
    {
        "clave": "PASSWORD_RESET_TOKEN_MINUTES",
        "valor": "60",
        "categoria": "SEGURIDAD",
        "descripcion": "Minutos de vigencia del enlace de recuperación de contraseña."
    },
    {
        "clave": "WEBHOOK_API_KEY",
        "valor": "cicd_default_key",
        "categoria": "SEGURIDAD",
        "descripcion": "Clave de API para autenticar disparadores de ejecuciones CI/CD."
    },
    # ---------------- CORREO SMTP (SSL/TLS 465) ----------------
    {
        "clave": "MAIL_MAILER",
        "valor": "smtp",
        "categoria": "NOTIFICACIONES",
        "descripcion": "Motor de envío de correos (smtp)."
    },
    {
        "clave": "MAIL_SCHEME",
        "valor": "smtps",
        "categoria": "NOTIFICACIONES",
        "descripcion": "Esquema de cifrado SMTP: smtps (SSL/TLS puerto 465) o starttls (puerto 587)."
    },
    {
        "clave": "MAIL_SERVER",
        "valor": "zimbra.dime.gob.ar",
        "categoria": "NOTIFICACIONES",
        "descripcion": "Host del servidor SMTP para recuperación y cambio de contraseña."
    },
    {
        "clave": "MAIL_PORT",
        "valor": "465",
        "categoria": "NOTIFICACIONES",
        "descripcion": "Puerto del servidor SMTP (465 para SSL/TLS)."
    },
    {
        "clave": "MAIL_USERNAME",
        "valor": "hit@dgidd.gob.ar",
        "categoria": "NOTIFICACIONES",
        "descripcion": "Usuario de autenticación SMTP (la contraseña se lee de MAIL_PASSWORD en .env)."
    },
    {
        "clave": "MAIL_FROM",
        "valor": "hit@dgidd.gob.ar",
        "categoria": "NOTIFICACIONES",
        "descripcion": "Dirección de correo remitente (From)."
    },
    {
        "clave": "MAIL_FROM_NAME",
        "valor": "HIT - DGiDD",
        "categoria": "NOTIFICACIONES",
        "descripcion": "Nombre visible del remitente en los correos enviados."
    },
    # ---------------- TELEGRAM / ALERTAS ----------------
    {
        "clave": "TELEGRAM_NOTIFICATIONS_ENABLED",
        "valor": "true",
        "categoria": "NOTIFICACIONES",
        "descripcion": "Interruptor maestro para habilitar o pausar alertas por Telegram."
    },
    {
        "clave": "SMS_GATEWAY_URL",
        "valor": "https://api.telegram.org/bot8746634721:AAFcZ-PE51Xc-ePrzXOjpxuyk2zPu7ScV28/sendMessage",
        "categoria": "NOTIFICACIONES",
        "descripcion": "Endpoint del bot de Telegram para alertas de incidencias."
    },
    {
        "clave": "SUPPORT_TELEGRAM_CHAT_ID",
        "valor": "",
        "categoria": "NOTIFICACIONES",
        "descripcion": "Chat ID global de Telegram de respaldo cuando el caso/assert no define responsable."
    },
    # ---------------- SCHEDULER ----------------
    {
        "clave": "SCHEDULER_ENABLED",
        "valor": "true",
        "categoria": "SCHEDULER",
        "descripcion": "Interruptor maestro para habilitar o pausar el worker de ejecuciones programadas."
    },
    {
        "clave": "SCHEDULER_CHECK_INTERVAL_SEC",
        "valor": "30",
        "categoria": "SCHEDULER",
        "descripcion": "Intervalo en segundos con el que el scheduler busca tareas vencidas."
    },
    # ---------------- SISTEMA ----------------
    {
        "clave": "FRONTEND_URL",
        "valor": "http://localhost:5173",
        "categoria": "SISTEMA",
        "descripcion": "URL base del frontend usada en enlaces de recuperación de contraseña."
    },
    # ---------------- BOTS / USUARIOS VIRTUALES ----------------
    {
        "clave": "BOT_MAX_PLAYWRIGHT",
        "valor": "10",
        "categoria": "BOTS",
        "descripcion": "Cantidad máxima de bots permitidos en un enjambre cuando el caso usa navegador Playwright."
    },
    {
        "clave": "BOT_MAX_CONCURRENCIA_PLAYWRIGHT",
        "valor": "5",
        "categoria": "BOTS",
        "descripcion": "Cantidad máxima de navegadores Playwright ejecutándose simultáneamente."
    },
    {
        "clave": "BOT_MAX_API",
        "valor": "30",
        "categoria": "BOTS",
        "descripcion": "Cantidad máxima de bots permitidos en un enjambre para casos API / SQL / Script."
    },
    {
        "clave": "BOT_MAX_CONCURRENCIA_API",
        "valor": "10",
        "categoria": "BOTS",
        "descripcion": "Cantidad máxima de bots API/SQL ejecutándose simultáneamente."
    },
    {
        "clave": "BOT_MAX_RAMP_UP_MS",
        "valor": "10000",
        "categoria": "BOTS",
        "descripcion": "Tiempo máximo de escalonamiento (ramp-up) en milisegundos entre bots."
    },
]

# Claves SMTP que se actualizan automáticamente si ya existían con valores viejos
PARAMETROS_SMTP_SYNC = {
    "MAIL_MAILER",
    "MAIL_SCHEME",
    "MAIL_SERVER",
    "MAIL_PORT",
    "MAIL_USERNAME",
    "MAIL_FROM",
    "MAIL_FROM_NAME",
}

# Parámetros obsoletos / sin uso en código (se limpian de la BD)
PARAMETROS_OBSOLETOS = [
    "MAX_LOGIN_ATTEMPTS",
    "LOCKOUT_TIME_MINUTES",
    "API_DEFAULT_TIMEOUT_SECONDS",
    "API_DEFAULT_RETRIES",
    "MAX_PARALLEL_EXECUTIONS",
    "EVIDENCE_MAX_FILE_SIZE_MB",
    "EVIDENCE_ALLOWED_FORMATS",
    "LOGS_RETENTION_DAYS",
    "NOTIFICATIONS_ENABLED",
    "NOTIFY_ON_FAILURE_ONLY",
    "ALERT_CRITICAL_EMAILS",
    "PDF_ORGANIZATION_NAME",
    "PDF_REPORT_HEADER_TITLE",
    "PDF_REPORT_FOOTER_NOTE",
    "PDF_INCLUDE_SCREENSHOTS",
    "SYSTEM_NAME",
    "DEFAULT_PAGE_SIZE",
    "SPELLCHECK_DEFAULT_ACTIVE",
]

# ============================================================
# SNIPPETS / PLANTILLAS DE QA INICIALES
# ============================================================
SNIPPETS_SISTEMA = [
    # 🧪 Validaciones de Datos
    {
        "nombre": "validar_email",
        "descripcion": "Evalúa estructura de correo electrónico corporativo bajo RFC.",
        "categoria": "Validaciones de Datos",
        "tipo": "jsonpath",
        "expresion": "$.email",
        "operador": "matches_regex",
        "valor_esperado": "^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$",
        "mensaje_error": "El campo email no cumple con el formato estándar."
    },
    {
        "nombre": "validar_password_fuerte",
        "descripcion": "Valida longitud mínima, mayúsculas, números y símbolos.",
        "categoria": "Validaciones de Datos",
        "tipo": "regex",
        "expresion": "$.password",
        "operador": "matches_regex",
        "valor_esperado": "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[@$!%*?&])[A-Za-z\\d@$!%*?&]{8,}$",
        "mensaje_error": "La contraseña no cumple con la complejidad requerida."
    },
    {
        "nombre": "validar_username",
        "descripcion": "Verifica caracteres permitidos, sin espacios y rango de longitud.",
        "categoria": "Validaciones de Datos",
        "tipo": "jsonpath",
        "expresion": "$.username",
        "operador": "matches_regex",
        "valor_esperado": "^[a-zA-Z0-9_]{4,20}$",
        "mensaje_error": "El nombre de usuario es inválido."
    },
    {
        "nombre": "validar_telefono",
        "descripcion": "Valida estructura e internacionalidad telefónica.",
        "categoria": "Validaciones de Datos",
        "tipo": "jsonpath",
        "expresion": "$.telefono",
        "operador": "matches_regex",
        "valor_esperado": "^\\+?[1-9]\\d{1,14}$",
        "mensaje_error": "El número de teléfono es inválido."
    },
    {
        "nombre": "validar_fecha",
        "descripcion": "Coherencia de formato ISO 8601.",
        "categoria": "Validaciones de Datos",
        "tipo": "jsonpath",
        "expresion": "$.fecha",
        "operador": "matches_regex",
        "valor_esperado": "^\\d{4}-\\d{2}-\\d{2}$",
        "mensaje_error": "La fecha debe tener formato YYYY-MM-DD."
    },
    {
        "nombre": "validar_monto",
        "descripcion": "Transacciones con decimales de dos dígitos mayores a cero.",
        "categoria": "Validaciones de Datos",
        "tipo": "jsonpath",
        "expresion": "$.monto",
        "operador": "gt",
        "valor_esperado": "0.00",
        "mensaje_error": "El monto debe ser un valor positivo mayor a cero."
    },
    {
        "nombre": "validar_booleano",
        "descripcion": "Comprobación estricta de estados true/false en caliente.",
        "categoria": "Validaciones de Datos",
        "tipo": "jsonpath",
        "expresion": "$.activo",
        "operador": "equals",
        "valor_esperado": "true",
        "mensaje_error": "El registro no se encuentra activo."
    },
    {
        "nombre": "validar_enum",
        "descripcion": "Verifica que el valor devuelto esté dentro de un listado cerrado.",
        "categoria": "Validaciones de Datos",
        "tipo": "jsonpath",
        "expresion": "$.estado",
        "operador": "contains",
        "valor_esperado": "['ACTIVO', 'INACTIVO']",
        "mensaje_error": "El valor no pertenece al listado permitido."
    },

    # 🔐 Autenticación
    {
        "nombre": "validar_login_correcto",
        "descripcion": "Establece sesión segura tras credenciales correctas.",
        "categoria": "Autenticación",
        "tipo": "status_code",
        "expresion": "",
        "operador": "equals",
        "valor_esperado": "200",
        "mensaje_error": "La API no respondió con código de estado 200."
    },
    {
        "nombre": "validar_login_incorrecto",
        "descripcion": "Bloquea accesos y retorna mensajes semánticos seguros.",
        "categoria": "Autenticación",
        "tipo": "status_code",
        "expresion": "",
        "operador": "equals",
        "valor_esperado": "401",
        "mensaje_error": "Se esperaba respuesta 401 Unauthorized."
    },
    {
        "nombre": "validar_mfa",
        "descripcion": "Comprueba el desafío del doble factor habilitado.",
        "categoria": "Autenticación",
        "tipo": "jsonpath",
        "expresion": "$.mfa_status",
        "operador": "equals",
        "valor_esperado": "enabled",
        "mensaje_error": "El doble factor de autenticación (MFA) está desactivado."
    },
    {
        "nombre": "validar_token_jwt",
        "descripcion": "Verifica firma, validez de expiración y cabecera de autenticación.",
        "categoria": "Autenticación",
        "tipo": "header",
        "expresion": "Authorization",
        "operador": "contains",
        "valor_esperado": "Bearer ",
        "mensaje_error": "Falta el prefijo Bearer en las credenciales."
    },
    {
        "nombre": "validar_refresh_token",
        "descripcion": "Comprueba la rotación segura y revocación del token.",
        "categoria": "Autenticación",
        "tipo": "status_code",
        "expresion": "",
        "operador": "equals",
        "valor_esperado": "200",
        "mensaje_error": "Error al renovar el token de acceso."
    },
    {
        "nombre": "validar_logout",
        "descripcion": "Invalida sesión de manera exitosa.",
        "categoria": "Autenticación",
        "tipo": "status_code",
        "expresion": "",
        "operador": "equals",
        "valor_esperado": "204",
        "mensaje_error": "El logout no devolvió código de estado 204."
    },

    # 📦 Validaciones de API
    {
        "nombre": "validar_status_code",
        "descripcion": "Verifica códigos de retorno estándar de red (2xx, 4xx, 5xx).",
        "categoria": "Validaciones de API",
        "tipo": "status_code",
        "expresion": "",
        "operador": "equals",
        "valor_esperado": "200",
        "mensaje_error": "La API no respondió con código de estado 200."
    },
    {
        "nombre": "validar_schema_json",
        "descripcion": "Comprueba estructura técnica de campos obligatorios.",
        "categoria": "Validaciones de API",
        "tipo": "jsonpath",
        "expresion": "$.data",
        "operador": "len_gt",
        "valor_esperado": "0",
        "mensaje_error": "La estructura JSON devuelta no contiene elementos."
    },
    {
        "nombre": "validar_headers",
        "descripcion": "Valida cabeceras Content-Type y orígenes CORS.",
        "categoria": "Validaciones de API",
        "tipo": "header",
        "expresion": "Content-Type",
        "operador": "equals",
        "valor_esperado": "application/json",
        "mensaje_error": "La cabecera Content-Type no es application/json."
    },
    {
        "nombre": "validar_paginacion",
        "descripcion": "Valida límites de consulta de registros, offsets y totales.",
        "categoria": "Validaciones de API",
        "tipo": "jsonpath",
        "expresion": "$.meta.limit",
        "operador": "equals",
        "valor_esperado": "10",
        "mensaje_error": "El límite de paginación devuelto es inválido."
    },

    # 🧱 Validaciones de Seguridad
    {
        "nombre": "validar_sql_injection",
        "descripcion": "Verifica que el motor descarte caracteres maliciosos de inyección.",
        "categoria": "Validaciones de Seguridad",
        "tipo": "regex",
        "expresion": "$.response",
        "operador": "matches_regex",
        "valor_esperado": "^(?!.*(UNION|SELECT|DROP|INSERT)).*$",
        "mensaje_error": "Inyección SQL no descartada correctamente."
    },
    {
        "nombre": "validar_xss",
        "descripcion": "Valida la correcta codificación de caracteres especiales HTML.",
        "categoria": "Validaciones de Seguridad",
        "tipo": "body_contains",
        "expresion": "",
        "operador": "not_contains",
        "valor_esperado": "<script>",
        "mensaje_error": "Inyección XSS detectada en el cuerpo de la respuesta."
    },
    {
        "nombre": "validar_csrf",
        "descripcion": "Verifica tokens CSRF en formularios de escritura.",
        "categoria": "Validaciones de Seguridad",
        "tipo": "header",
        "expresion": "X-CSRF-TOKEN",
        "operador": "not_equals",
        "valor_esperado": "",
        "mensaje_error": "Token CSRF ausente o inválido."
    },

    # 🐘 Validaciones Laravel / PHP (Web)
    {
        "nombre": "laravel_csrf_en_html",
        "descripcion": "Verifica que la vista HTML de Laravel incluya el meta tag csrf-token.",
        "categoria": "Validaciones Laravel / PHP (Web)",
        "tipo": "body_contains",
        "expresion": "",
        "operador": "contains",
        "valor_esperado": 'name="csrf-token"',
        "mensaje_error": "La vista Laravel no incluyó el meta csrf-token necesario para enviar formularios."
    },
    {
        "nombre": "laravel_cookie_sesion",
        "descripcion": "Verifica que Laravel emita la cookie XSRF-TOKEN / sesión en la respuesta.",
        "categoria": "Validaciones Laravel / PHP (Web)",
        "tipo": "header",
        "expresion": "set-cookie",
        "operador": "contains",
        "valor_esperado": "XSRF-TOKEN=",
        "mensaje_error": "Laravel no emitió cookie de sesión / XSRF-TOKEN en la respuesta."
    },
    {
        "nombre": "laravel_login_fortify_ok",
        "descripcion": "Valida respuesta JSON exitosa de login en Laravel Fortify (con Accept: application/json).",
        "categoria": "Validaciones Laravel / PHP (Web)",
        "tipo": "jsonpath",
        "expresion": "$.two_factor",
        "operador": "equals",
        "valor_esperado": "false",
        "mensaje_error": "El login en Laravel Fortify no retornó sesión válida (two_factor: false)."
    },
    {
        "nombre": "laravel_sin_error_csrf_419",
        "descripcion": "Detecta el error 419 Page Expired por token CSRF inválido o cookie desincronizada.",
        "categoria": "Validaciones Laravel / PHP (Web)",
        "tipo": "status_code",
        "expresion": "",
        "operador": "not_equals",
        "valor_esperado": "419",
        "mensaje_error": "Error 419 Page Expired: token CSRF ausente, vencido o cookie de sesión desincronizada."
    },
    {
        "nombre": "laravel_sin_excepcion_php",
        "descripcion": "Asegura que la respuesta HTML no exponga un stacktrace interno de Laravel/PHP.",
        "categoria": "Validaciones Laravel / PHP (Web)",
        "tipo": "body_contains",
        "expresion": "",
        "operador": "not_contains",
        "valor_esperado": "Illuminate\\",
        "mensaje_error": "La respuesta HTML expuso una excepción interna de Laravel (Illuminate\\...)."
    },
    {
        "nombre": "laravel_ruta_protegida_302",
        "descripcion": "Verifica que una ruta privada sin sesión redirija correctamente a /login (302).",
        "categoria": "Validaciones Laravel / PHP (Web)",
        "tipo": "header",
        "expresion": "location",
        "operador": "contains",
        "valor_esperado": "/login",
        "mensaje_error": "La ruta protegida de Laravel no redirigió a /login al acceder sin sesión."
    },

    # ⚡ Rendimiento y SQL (Performance)
    {
        "nombre": "sla_respuesta_menor_500ms",
        "descripcion": "Valida que el tiempo de respuesta de la petición HTTP sea menor a 500 ms (SLA estándar).",
        "categoria": "Rendimiento y SQL (Performance)",
        "tipo": "response_time_ms",
        "expresion": "",
        "operador": "less_than",
        "valor_esperado": "500",
        "mensaje_error": "La latencia de respuesta superó el umbral SLA de 500 ms."
    },
    {
        "nombre": "benchmark_p95_menor_800ms",
        "descripcion": "En Modo Benchmark HTTP, valida que el Percentil 95 (P95) se mantenga por debajo de 800 ms.",
        "categoria": "Rendimiento y SQL (Performance)",
        "tipo": "response_time_ms",
        "expresion": "p95",
        "operador": "less_than",
        "valor_esperado": "800",
        "mensaje_error": "El Percentil 95 (P95) del Benchmark superó los 800 ms."
    },
    {
        "nombre": "postgres_sin_seq_scan",
        "descripcion": "Con EXPLAIN ANALYZE activado en Paso SQL, valida que PostgreSQL no realice Sequential Scan.",
        "categoria": "Rendimiento y SQL (Performance)",
        "tipo": "jsonpath",
        "expresion": "$.explain_analyze.has_seq_scan",
        "operador": "equals",
        "valor_esperado": "false",
        "mensaje_error": "PostgreSQL ejecutó un Sequential Scan (falta índice o consulta no optimizada)."
    },
    {
        "nombre": "ui_debounce_peticiones_ok",
        "descripcion": "En Paso UI Playwright, valida que el debounce limite la cantidad de peticiones HTTP a máximo 3.",
        "categoria": "Rendimiento y SQL (Performance)",
        "tipo": "jsonpath",
        "expresion": "$.ui_metrics.network_requests_count",
        "operador": "lte",
        "valor_esperado": "3",
        "mensaje_error": "El buscador disparó demasiadas peticiones HTTP (posible falta de debounce)."
    },
    {
        "nombre": "ui_cero_errores_red",
        "descripcion": "En Paso UI Playwright, verifica que ninguna petición XHR/Fetch haya fallado (HTTP 4xx/5xx).",
        "categoria": "Rendimiento y SQL (Performance)",
        "tipo": "jsonpath",
        "expresion": "$.ui_metrics.network_errors",
        "operador": "equals",
        "valor_esperado": "0",
        "mensaje_error": "Se detectaron errores HTTP en peticiones XHR/Fetch durante la prueba de UI."
    }
]

# ============================================================
# CATEGORÍAS BASE DE SNIPPETS QA
# ============================================================
SNIPPET_CATEGORIAS_BASE = [
    ("Validaciones de Datos", "Reglas genéricas de formato, rangos, tipos de dato y campos obligatorios."),
    ("Autenticación", "Validaciones de login, tokens JWT, doble factor (MFA) y cierre de sesión."),
    ("Validaciones de API", "Aserciones para respuestas HTTP, esquemas JSON, cabeceras y paginación."),
    ("Validaciones de Seguridad", "Controles contra SQL Injection, XSS, CSRF y endurecimiento de respuestas."),
    ("Validaciones Laravel / PHP (Web)", "Plantillas para sistemas web Laravel/Livewire/Fortify (CSRF, cookies, 419, redirecciones 302 y excepciones PHP)."),
    ("Rendimiento y SQL (Performance)", "Validaciones de SLA en milisegundos, Percentil 95 (P95) en Modo Benchmark y detección de Sequential Scan en PostgreSQL."),
    ("General", "Categoría general para plantillas de validación reutilizables."),
]

# ============================================================
# HELPERS
# ============================================================
def generar_descripcion(nombre: str) -> str:
    return nombre.replace("_", " ").capitalize()

def reset_sequences_if_empty(db: Session):
    tablas = [
        ("permiso", Permiso, "permiso_id_seq"),
        ("rol", Rol, "rol_id_seq"),
        ("rol_permiso", RolPermiso, "rol_permiso_id_seq"),
        ("usuario", Usuario, "usuario_id_seq"),
        ("usuario_rol", UsuarioRol, "usuario_rol_id_seq"),
        ("parametro", Parametro, "parametro_id_seq"),
        ("snippet_categoria", SnippetCategoria, "snippet_categoria_id_seq"),
        ("snippet", Snippet, "snippet_id_seq"),
    ]
    for nombre_tabla, modelo, secuencia in tablas:
        try:
            if db.query(modelo).count() == 0:
                print(f"==> Reiniciando secuencia de {nombre_tabla}...")
                db.execute(text(f"ALTER SEQUENCE {secuencia} RESTART WITH 1;"))
                db.commit()
        except Exception:
            db.rollback()

# ============================================================
# SEED PRINCIPAL
# ============================================================
def run_seed():
    print("==> Verificando/creando esquema completo de tablas en PostgreSQL...")
    Base.metadata.create_all(bind=engine)
    db: Session = SessionLocal()
    print("==> Verificando secuencias...")
    reset_sequences_if_empty(db)

    print("==> Creando permisos institucionales...")
    permisos_creados = {}
    for nombre in PERMISOS:
        permiso = db.query(Permiso).filter_by(nombre=nombre).first()
        if not permiso:
            permiso = Permiso(nombre=nombre, descripcion=generar_descripcion(nombre), activo=True)
            db.add(permiso)
            db.commit()
        permisos_creados[nombre] = permiso

    print("==> Creando roles institucionales...")
    roles_creados = {}
    for rol_nombre in ROLES.keys():
        rol = db.query(Rol).filter_by(nombre=rol_nombre).first()
        if not rol:
            rol = Rol(nombre=rol_nombre, activo=True)
            db.add(rol)
            db.commit()
        roles_creados[rol_nombre] = rol

    print("==> Asignando permisos a roles...")
    for rol_nombre, perms_list in ROLES.items():
        rol = roles_creados[rol_nombre]
        for permiso_nombre in perms_list:
            permiso = permisos_creados.get(permiso_nombre)
            if permiso:
                existe = db.query(RolPermiso).filter_by(
                    rol_id=rol.id,
                    permiso_id=permiso.id
                ).first()
                if not existe:
                    db.add(RolPermiso(rol_id=rol.id, permiso_id=permiso.id))
                    db.commit()

    print("==> Sincronizando parámetros de configuración activos...")
    for p_data in PARAMETROS_SISTEMA:
        existe = db.query(Parametro).filter_by(clave=p_data["clave"]).first()
        if not existe:
            db.add(Parametro(**p_data))
            db.commit()
        elif p_data["clave"] in PARAMETROS_SMTP_SYNC:
            existe.valor = p_data["valor"]
            existe.categoria = p_data["categoria"]
            existe.descripcion = p_data["descripcion"]
            db.commit()

    print("==> Limpiando parámetros obsoletos sin uso...")
    eliminados = (
        db.query(Parametro)
        .filter(Parametro.clave.in_(PARAMETROS_OBSOLETOS))
        .delete(synchronize_session=False)
    )
    if eliminados:
        db.commit()
        print(f"    -> {eliminados} parámetro(s) obsoleto(s) eliminado(s).")

    print("==> Poblando biblioteca de Snippets QA...")
    for s_data in SNIPPETS_SISTEMA:
        existe = db.query(Snippet).filter_by(nombre=s_data["nombre"]).first()
        if not existe:
            db.add(Snippet(**s_data, activo=True))
            db.commit()

    print("==> Sincronizando categorías dinámicas de Snippets QA...")
    for cat_nombre, cat_desc in SNIPPET_CATEGORIAS_BASE:
        existe_cat = db.query(SnippetCategoria).filter(SnippetCategoria.nombre.ilike(cat_nombre)).first()
        if not existe_cat:
            db.add(SnippetCategoria(nombre=cat_nombre, descripcion=cat_desc, activo=True))
            db.commit()

    # Asegurar que cualquier categoría ya existente en la tabla snippet figure en el catálogo
    categorias_en_uso = [row[0] for row in db.query(Snippet.categoria).distinct().all() if row[0]]
    for cat_nombre in categorias_en_uso:
        existe_cat = db.query(SnippetCategoria).filter(SnippetCategoria.nombre.ilike(cat_nombre)).first()
        if not existe_cat:
            db.add(SnippetCategoria(nombre=cat_nombre, descripcion="Categoría importada automáticamente desde snippets existentes.", activo=True))
            db.commit()

    print("==> Creando usuario administrador inicial...")
    admin = db.query(Usuario).filter_by(email="admin@local.com").first()
    if not admin:
        admin = Usuario(
            nombre="Administrador",
            email="admin@local.com",
            password_hash=hash_password("admin123"),
            activo=True,
        )
        db.add(admin)
        db.commit()

        db.add(UsuarioRol(
            usuario_id=admin.id,
            rol_id=roles_creados["ADMINISTRADOR"].id
        ))
        db.commit()

    print("==> Verificando perfiles de entorno base...")
    entornos_base = [
        {"nombre": "Desarrollo", "base_url": "http://localhost:8000", "descripcion": "Entorno local de desarrollo y pruebas internas", "es_default": True, "variables_json": {"host": "localhost", "port": "8000"}},
        {"nombre": "Homologación", "base_url": "http://10.6.149.200:8000", "descripcion": "Entorno institucional de homologación / QA", "es_default": False, "variables_json": {"host": "10.6.149.200", "port": "8000"}},
    ]
    for e_data in entornos_base:
        if not db.query(Entorno).filter_by(nombre=e_data["nombre"]).first():
            db.add(Entorno(**e_data))
            db.commit()

    print("==> SEED INSTITUCIONAL COMPLETO ✔")
    db.close()

if __name__ == "__main__":
    run_seed()
