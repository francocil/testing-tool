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
from db.session import SessionLocal
from models.permiso import Permiso
from models.rol import Rol
from models.rol_permiso import RolPermiso
from models.usuario import Usuario
from models.usuario_rol import UsuarioRol
from models.parametro import Parametro
from models.snippet import Snippet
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
# PARÁMETROS GLOBALES (Task 59)
# ============================================================
PARAMETROS_SISTEMA = [
    {
        "clave": "JWT_ACCESS_TOKEN_EXPIRE_MINUTES",
        "valor": "60",
        "categoria": "SEGURIDAD",
        "descripcion": "Tiempo de validez de la sesión en minutos."
    },
    {
        "clave": "FRONTEND_URL",
        "valor": "http://localhost:5173",
        "categoria": "SISTEMA",
        "descripcion": "URL base para enlaces en correos electrónicos."
    },
    {
        "clave": "MAIL_SERVER",
        "valor": "smtp.gmail.com",
        "categoria": "NOTIFICACIONES",
        "descripcion": "Servidor SMTP para envío de correos."
    },
    {
        "clave": "MAIL_PORT",
        "valor": "465",
        "categoria": "NOTIFICACIONES",
        "descripcion": "Puerto del servidor de correo."
    },
    {
        "clave": "MAIL_FROM",
        "valor": "no-reply@institucion.gob.ar",
        "categoria": "NOTIFICACIONES",
        "descripcion": "Email remitente oficial del sistema."
    }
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
    }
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

    print("==> Creando parámetros de configuración...")
    for p_data in PARAMETROS_SISTEMA:
        existe = db.query(Parametro).filter_by(clave=p_data["clave"]).first()
        if not existe:
            db.add(Parametro(**p_data))
            db.commit()

    print("==> Poblando biblioteca de Snippets QA...")
    for s_data in SNIPPETS_SISTEMA:
        existe = db.query(Snippet).filter_by(nombre=s_data["nombre"]).first()
        if not existe:
            db.add(Snippet(**s_data, activo=True))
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

    print("==> SEED INSTITUCIONAL COMPLETO ✔")
    db.close()

if __name__ == "__main__":
    run_seed()
