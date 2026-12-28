import { useEffect, useState, useMemo } from "react";
import {
  Box, Typography, Paper, Stack, Button, Table, TableBody, TableCell,
  TableHead, TableRow, TablePagination, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, MenuItem, Chip, CircularProgress, Tooltip, IconButton, Alert,
  Tabs, Tab, Switch, FormControlLabel, Divider, Accordion, AccordionSummary,
  AccordionDetails, List, ListItem, Zoom, Grid
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import SettingsIcon from "@mui/icons-material/Settings";
import BusinessIcon from "@mui/icons-material/Business";
import AccountTreeIcon from "@mui/icons-material/AccountTree";
import CorporateFareIcon from "@mui/icons-material/CorporateFare";
import VisibilityIcon from "@mui/icons-material/Visibility";
import CodeIcon from "@mui/icons-material/Code";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import DnsIcon from "@mui/icons-material/Dns";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";
import CategoryIcon from "@mui/icons-material/Category";

// Importar Componente de Ayuda Contextual
import HelpGuideModal from "../../components/HelpGuideModal";

// API Clients
import { getParametros, createParametro, updateParametro, deleteParametro } from "../../api/parametros";
import { getReparticiones, createReparticion, updateReparticion, deleteReparticion } from "../../api/reparticiones";
import { getDirecciones, createDireccion, updateDireccion, deleteDireccion } from "../../api/direcciones";
import { getAreas, createArea, updateArea, deleteArea } from "../../api/areas";
import {
  getSnippets,
  createSnippet,
  updateSnippet,
  deleteSnippet,
  getSnippetCategorias,
  createSnippetCategoria,
  updateSnippetCategoria,
  deleteSnippetCategoria,
} from "../../api/snippets";
import { getEntornos, createEntorno, updateEntorno, deleteEntorno } from "../../api/entorno";
import axiosClient from "../../api/axiosClient";

import usePermission from "/src/hooks/usePermission";

// 🌟 BIBLIOTECA INICIAL DE RESPALDO DE SNIPPETS DE QA (FALLBACK)
const BIBLIOTECA_SNIPPETS_DEFAULT = [
  { nombre: "validar_email", descripcion: "Evalúa estructura de correo electrónico corporativo bajo RFC.", categoria: "Validaciones de Datos (Genéricas)", tipo: "jsonpath", expresion: "$.email", operador: "matches_regex", valor_esperado: "^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$", mensaje_error: "El correo electrónico no cumple con el formato estándar." },
  { nombre: "validar_password_fuerte", descripcion: "Valida longitud mínima, mayúsculas, números y símbolos.", categoria: "Validaciones de Datos (Genéricas)", tipo: "regex", expresion: "password", operador: "matches_regex", valor_esperado: "^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$", mensaje_error: "La contraseña no cumple con los requisitos de seguridad." },
  { nombre: "validar_username", descripcion: "Verifica caracteres permitidos, sin espacios y rango de longitud.", categoria: "Validaciones de Datos (Genéricas)", tipo: "jsonpath", expresion: "$.username", operador: "matches_regex", valor_esperado: "^[a-zA-Z0-9_]{4,20}$", mensaje_error: "El nombre de usuario no es válido." },
  { nombre: "validar_telefono", descripcion: "Valida estructura e internacionalidad telefónica.", categoria: "Validaciones de Datos (Genéricas)", tipo: "jsonpath", expresion: "$.telefono", operador: "matches_regex", valor_esperado: "^\+?[1-9]\d{1,14}$", mensaje_error: "El teléfono no es válido." },
  { nombre: "validar_fecha", descripcion: "Coherencia de formato ISO 8601.", categoria: "Validaciones de Datos (Genéricas)", tipo: "jsonpath", expresion: "$.fecha", operador: "matches_regex", valor_esperado: "^\d{4}-\d{2}-\d{2}$", mensaje_error: "Formato de fecha inválido." },
  { nombre: "validar_monto", descripcion: "Transacciones con decimales de dos dígitos mayores a cero.", categoria: "Validaciones de Datos (Genéricas)", tipo: "jsonpath", expresion: "$.monto", operador: "gt", valor_esperado: "0.00", mensaje_error: "El monto debe ser mayor a 0." },
  { nombre: "validar_booleano", descripcion: "Comprobación estricta de estados true/false en caliente.", categoria: "Validaciones de Datos (Genéricas)", tipo: "jsonpath", expresion: "$.activo", operador: "equals", valor_esperado: "true", mensaje_error: "El campo activo debe ser verdadero." },
  { nombre: "validar_enum", descripcion: "Verifica que el valor devuelto esté dentro de un listado cerrado.", categoria: "Validaciones de Datos (Genéricas)", tipo: "jsonpath", expresion: "$.estado", operador: "contains", valor_esperado: "['ACTIVO', 'INACTIVO']", mensaje_error: "Valor no permitido." },
  { nombre: "validar_login_correcto", descripcion: "Establece sesión segura tras credenciales correctas.", categoria: "Validaciones de Autenticación", tipo: "status_code", expresion: "", operador: "equals", valor_esperado: "200", mensaje_error: "Login fallido." },
  { nombre: "validar_login_incorrecto", descripcion: "Bloquea accesos y retorna mensajes semánticos seguros.", categoria: "Validaciones de Autenticación", tipo: "status_code", expresion: "", operador: "equals", valor_esperado: "401", mensaje_error: "Se esperaba bloqueo 401." },
  { nombre: "validar_mfa", descripcion: "Comprueba el desafío del doble factor habilitado.", categoria: "Validaciones de Autenticación", tipo: "jsonpath", expresion: "$.mfa_status", operador: "equals", valor_esperado: "enabled", mensaje_error: "MFA deshabilitado." },
  { nombre: "validar_token_jwt", descripcion: "Verifica firma, validez de expiración y cabecera de autenticación.", categoria: "Validaciones de Autenticación", tipo: "header", expresion: "Authorization", operador: "contains", valor_esperado: "Bearer ", mensaje_error: "Token JWT no encontrado." },
  { nombre: "validar_refresh_token", descripcion: "Comprueba la rotación segura y revocación del token.", categoria: "Validaciones de Autenticación", tipo: "status_code", expresion: "", operador: "equals", valor_esperado: "200", mensaje_error: "Falló la rotación de token." },
  { nombre: "validar_logout", descripcion: "Invalida sesión de manera exitosa.", categoria: "Validaciones de Autenticación", tipo: "status_code", expresion: "", operador: "equals", valor_esperado: "204", mensaje_error: "Cierre de sesión fallido." },
  { nombre: "validar_status_code", descripcion: "Verifica códigos de retorno estándar de red (2xx, 4xx, 5xx).", categoria: "Validaciones de API (REST / GraphQL / SOAP)", tipo: "status_code", expresion: "", operador: "equals", valor_esperado: "200", mensaje_error: "Status code no es 200." },
  { nombre: "validar_schema_json", descripcion: "Comprueba estructura técnica de campos obligatorios.", categoria: "Validaciones de API (REST / GraphQL / SOAP)", tipo: "jsonpath", expresion: "$.data", operador: "len_gt", valor_esperado: "0", mensaje_error: "Estructura JSON vacía." },
  { nombre: "validar_headers", descripcion: "Valida cabeceras Content-Type y orígenes CORS.", categoria: "Validaciones de API (REST / GraphQL / SOAP)", tipo: "header", expresion: "Content-Type", operador: "equals", valor_esperado: "application/json", mensaje_error: "Header Content-Type incorrecto." },
  { nombre: "validar_paginacion", descripcion: "Valida límites de consulta de registros, offsets y totales.", categoria: "Validaciones de API (REST / GraphQL / SOAP)", tipo: "jsonpath", expresion: "$.meta.limit", operador: "equals", valor_esperado: "10", mensaje_error: "Límite de paginación incorrecto." },
  { nombre: "validar_sql_injection", descripcion: "Verifica que el motor descarte caracteres maliciosos de inyección.", categoria: "Validaciones de Seguridad", tipo: "regex", expresion: "body", operador: "matches_regex", valor_esperado: "Error de sintaxis o descarte de comillas", mensaje_error: "Vulnerabilidad SQL Injection detectada." },
  { nombre: "validar_xss", descripcion: "Valida la correcta codificación de caracteres especiales HTML.", categoria: "Validaciones de Seguridad", tipo: "body_contains", expresion: "", operador: "not_contains", valor_esperado: "<script>", mensaje_error: "Vulnerabilidad XSS detectada." },
  { nombre: "validar_csrf", descripcion: "Verifica tokens CSRF en formularios de escritura.", categoria: "Validaciones de Seguridad", tipo: "header", expresion: "X-CSRF-TOKEN", operador: "equals", valor_esperado: "Token síncrono", mensaje_error: "Falta token CSRF." }
];

// 📚 DATOS DE AYUDA CONTEXTUAL PARA LAS 6 PESTAÑAS (LOS 4 PILARES)
const AYUDAS_PARAMETROS = {
  0: {
    title: "Parámetros Globales del Sistema",
    subtitle: "Configuración dinámica activa de seguridad, correo SMTP, Telegram, scheduler y auditoría",
    icon: <SettingsIcon color="primary" fontSize="large" />,
    data: {
      significado: "Los Parámetros Globales son variables clave-valor almacenadas en base de datos que controlan en tiempo real el comportamiento real del sistema sin recompilar ni reiniciar servicios. Todos los parámetros visibles en esta pantalla son consumidos activamente por el backend o frontend.",
      uso: [
        "Presiona '+ Nuevo Parámetro' para registrar una nueva variable o el ícono de lápiz para editar una existente.",
        "Ingresa la Clave Única en mayúsculas (ej: MAIL_SERVER, SCHEDULER_ENABLED, TIME_SESSION).",
        "Escribe el Valor deseado (número, texto, URL o booleano true/false) y elige la Categoría correspondiente.",
        "Por seguridad, la contraseña del servidor de correo (MAIL_PASSWORD) NO se guarda aquí sino en el archivo .env del backend."
      ],
      donde: [
        "A. Seguridad y Sesiones: Expiración de JWT (JWT_ACCESS_TOKEN_EXPIRE_MINUTES), Refresh Token, timeout por inactividad (TIME_SESSION), política de contraseña y clave Webhook CI/CD.",
        "B. Correo SMTP (Recuperación / Cambio de Contraseña): MAIL_MAILER, MAIL_SCHEME (smtps = SSL/TLS 465), MAIL_SERVER, MAIL_PORT, MAIL_USERNAME, MAIL_FROM y MAIL_FROM_NAME.",
        "C. Alertas Telegram: Interruptor TELEGRAM_NOTIFICATIONS_ENABLED, endpoint SMS_GATEWAY_URL y chat de respaldo SUPPORT_TELEGRAM_CHAT_ID.",
        "D. Scheduler: Interruptor SCHEDULER_ENABLED e intervalo de chequeo SCHEDULER_CHECK_INTERVAL_SEC.",
        "E. Sistema y Auditoría: FRONTEND_URL para links de correo y listas dinámicas AUDITORIA_ACCIONES_VISIBLES / AUDITORIA_ACCIONES_GRABAR."
      ],
      ejemplos: [
        { titulo: "Correo SMTP sobre SSL/TLS (465)", categoria: "NOTIFICACIONES", valor: "MAIL_MAILER=smtp | MAIL_SCHEME=smtps | MAIL_SERVER=zimbra.dime.gob.ar | MAIL_PORT=465 | MAIL_USERNAME=hit@dgidd.gob.ar | MAIL_FROM_NAME=HIT - DGiDD", desc: "Configuración oficial para envío de recuperación de contraseñas (la clave va en MAIL_PASSWORD del .env)." },
        { titulo: "Seguridad y Contraseñas", categoria: "SEGURIDAD", valor: "TIME_SESSION=60 | JWT_ACCESS_TOKEN_EXPIRE_MINUTES=60 | PASSWORD_MIN_LENGTH=8 | PASSWORD_RESET_TOKEN_MINUTES=60", desc: "Controla vigencia de sesión, tokens y requisitos de restablecimiento de clave." },
        { titulo: "Scheduler Dinámico", categoria: "SCHEDULER", valor: "SCHEDULER_ENABLED=true | SCHEDULER_CHECK_INTERVAL_SEC=30", desc: "Permite pausar o cambiar la frecuencia de sondeo del worker en caliente." },
        { titulo: "Alertas Telegram", categoria: "NOTIFICACIONES", valor: "TELEGRAM_NOTIFICATIONS_ENABLED=true | SUPPORT_TELEGRAM_CHAT_ID=123456789", desc: "Activa/pausa el envío de alertas de fallos y define un chat de guardia global." }
      ]
    }
  },
  1: {
    title: "Reparticiones Institucionales",
    subtitle: "Entidades u organismos de primer nivel del organigrama",
    icon: <BusinessIcon color="primary" fontSize="large" />,
    data: {
      significado: "Una Repartición representa la entidad de máximo nivel en el organigrama institucional (Ministerios, Secretarías de Estado o Direcciones Generales). Constituye la raíz de la estructura jerárquica para la asignación de Agentes y Proyectos.",
      uso: [
        "Presiona el botón 'Nueva Repartición'.",
        "Ingresa el Nombre oficial del organismo sin abreviaturas ambiguas.",
        "Añade una Descripción opcional sobre su función o competencia.",
        "Confirma si la repartición se encuentra activa mediante el switch de Estado.",
        "Guarda el registro para habilitar la creación de Direcciones dependientes."
      ],
      donde: [
        "Al dar de alta Agentes para vincularlos a su organismo de origen.",
        "En la creación de Proyectos para clasificar la pertenencia institucional.",
        "En los filtros avanzados de la grilla de proyectos y reportes de calidad."
      ],
      ejemplos: [
        { titulo: "Ministerio de Economía y Producción", categoria: "Organismo", valor: "Repartición Nivel 1 - Ámbito Gubernamental" },
        { titulo: "Secretaría de Estado de Gestión Pública", categoria: "Secretaría", valor: "Coordinación central de procesos" },
        { titulo: "Dirección General de Innovación Digital", categoria: "Dirección General", valor: "Ente ejecutor de soluciones tecnológicas" }
      ]
    }
  },
  2: {
    title: "Direcciones Operativas",
    subtitle: "Dependencias jerárquicas de segundo nivel dentro de una Repartición",
    icon: <CorporateFareIcon color="primary" fontSize="large" />,
    data: {
      significado: "Una Dirección es una unidad organizativa de segundo nivel que pertenece a una Repartición específica. Permite estructurar áreas operativas especializadas y acotar el alcance de los recursos del sistema.",
      uso: [
        "Haz clic en 'Nueva Dirección'.",
        "Selecciona la Repartición Madre a la cual pertenece la Dirección.",
        "Ingresa el Nombre de la Dirección (ej: Dirección de Informática).",
        "Agrega una Descripción funcional de sus responsabilidades.",
        "Presiona 'Guardar Registro' para habilitar la creación de Áreas internas."
      ],
      donde: [
        "Al dar de alta Agentes para definir su repartición y dirección exacta.",
        "En el formulario de Proyectos para definir el área requirente del software.",
        "Como nivel intermedio para el filtrado en cascada del organigrama."
      ],
      ejemplos: [
        { titulo: "Dirección de Informática y Comunicaciones", categoria: "Tecnología", valor: "Pertenece a: Dirección General de Innovación Digital" },
        { titulo: "Dirección de Presupuesto y Finanzas", categoria: "Administración", valor: "Pertenece a: Ministerio de Economía y Producción" }
      ]
    }
  },
  3: {
    title: "Áreas de Trabajo Operativo",
    subtitle: "Unidades operativas de tercer nivel dentro de una Dirección",
    icon: <AccountTreeIcon color="primary" fontSize="large" />,
    data: {
      significado: "Un Área es la unidad operativa de trabajo más específica del organigrama. Representa el equipo o departamento directo donde desempeñan sus tareas los Agentes y donde se asignan las células de pruebas.",
      uso: [
        "Presiona el botón 'Nueva Área'.",
        "Elige la Dirección Vinculada en el menú desplegable.",
        "Escribe el Nombre del Área (ej: Área de QA y Testing).",
        "Detalla su alcance funcional y verifica que el estado esté activo.",
        "Guarda el registro para completar el árbol jerárquico."
      ],
      donde: [
        "Asignación directa de Agentes en la gestión de personal.",
        "Filtro fino en reportes de auditoría y trazabilidad de operaciones.",
        "Asignación de equipos responsables en proyectos de software."
      ],
      ejemplos: [
        { titulo: "Área de Desarrollo de Software", categoria: "Célula Dev", valor: "Pertenece a: Dirección de Informática" },
        { titulo: "Área de QA y Testing Automatizado", categoria: "Célula QA", valor: "Pertenece a: Dirección de Informática" },
        { titulo: "Área de Soporte Técnico", categoria: "Soporte", valor: "Pertenece a: Dirección de Infraestructura" }
      ]
    }
  },
  4: {
    title: "Biblioteca de Snippets y Plantillas QA",
    subtitle: "Patrones de validación (asserts) reutilizables y categorías dinámicas para APIs y sistemas web",
    icon: <CodeIcon color="primary" fontSize="large" />,
    data: {
      significado: "Los Snippets son plantillas estandarizadas de validaciones de QA (asserts) organizadas por categorías dinámicas (Datos, Autenticación, API, Seguridad, Validaciones Laravel / PHP (Web), etc.). Permiten pre-poblar reglas de prueba complejas en un solo clic tanto para APIs REST/JSON como para aplicaciones web tradicionales (Laravel/PHP/Livewire).",
      uso: [
        "Presiona el botón 'Categorías' para administrar dinámicamente el catálogo de categorías sin depender de valores fijos en código.",
        "Presiona '+ Nuevo Snippet QA' para registrar una nueva plantilla de validación.",
        "Define el Nombre de la regla (ej: laravel_csrf_en_html o validar_token_jwt).",
        "Selecciona una Categoría dinámica y el Tipo de Aserción (JSONPath, Status Code, Header, Body Contains, RegEx, Length).",
        "Especifica el Operador (equals, not_equals, contains, not_contains, matches_regex, etc.) y el Valor Esperado.",
        "Desde el formulario de pasos (StepForm), presiona 'QA Snippets' para inyectar cualquier plantilla directamente en el paso."
      ],
      donde: [
        "En la configuración técnica de Pasos de Prueba (StepForm), agrupados automáticamente por categoría.",
        "En el Motor de Ejecución Híbrido (motor_ejecucion.py) para evaluar el éxito o fallo de cada aserción.",
        "En la estandarización de criterios de calidad entre APIs REST (FastAPI/Node) y sistemas web tradicionales (Laravel/PHP/Fortify)."
      ],
      ejemplos: [
        { titulo: "laravel_csrf_en_html", categoria: "Validaciones Laravel / PHP (Web)", valor: "Type: Body Contains | Op: contains | Val: name=\"csrf-token\"", desc: "Verifica que la vista HTML de Laravel incluya el meta tag csrf-token." },
        { titulo: "laravel_sin_error_csrf_419", categoria: "Validaciones Laravel / PHP (Web)", valor: "Type: Status Code | Op: not_equals | Val: 419", desc: "Detecta fallos 419 Page Expired por token CSRF o cookie de sesión desincronizada." },
        { titulo: "laravel_login_fortify_ok", categoria: "Validaciones Laravel / PHP (Web)", valor: "Type: JSONPath ($.two_factor) | Op: equals | Val: false", desc: "Valida login exitoso en Laravel Fortify usando Accept: application/json." },
        { titulo: "validar_token_jwt", categoria: "Autenticación", valor: "Type: Header (Authorization) | Op: contains | Val: Bearer ", desc: "Verifica cabecera Bearer Token en APIs REST." }
      ]
    }
  },
  5: {
    title: "Perfiles de Entorno y Inyección Dinámica de Variables",
    subtitle: "Configuración de servidores (Dev, Homologación, Prod) y motor de reemplazo {{variable}}",
    icon: <DnsIcon color="primary" fontSize="large" />,
    data: {
      significado: "Un Perfil de Entorno define las características de red del servidor objetivo (Desarrollo, Homologación, Producción) y almacena un diccionario de variables globales en formato JSON. El Motor de Ejecución lee estas variables y sustituye dinámicamente en caliente cualquier expresión {{variable}} durante la corrida de prueba.",
      uso: [
        "Presiona 'Nuevo Entorno' para crear un perfil de servidor (ej: Homologación).",
        "Ingresa la Base URL predeterminada del servidor (ej: http://10.6.149.172:8000).",
        "Agrega variables globales clave-valor en la tabla (ej: db_host = 10.6.149.172, auth_token = token_jwt_123).",
        "En las definiciones de Pasos o APIs, escribe la sintaxis {{nombre_variable}} en cualquier campo compatible.",
        "Al lanzar la prueba, la función reemplazar_variables del motor detectará la sintaxis y sustituirá {{variable}} por su valor real en el contexto.",
        "Marca 'Predeterminado para Ejecución' si deseas usar ese entorno por defecto."
      ],
      donde: [
        "Base URL y Endpoints: Alterna entre servidores (http://localhost:8000 vs http://10.6.149.172:8000) sin modificar las pruebas.",
        "Headers HTTP: Inyección de tokens de acceso como 'Authorization: Bearer {{auth_token}}'.",
        "Query Params y Body JSON/Raw: Parametrización dinámica de entradas en llamadas POST/PUT.",
        "Sentencias SQL y Scripts Python: Parametrización de consultas como 'SELECT * FROM persona WHERE cuil = {{sql_cuil}}'."
      ],
      ejemplos: [
        { titulo: "Inyección en Header HTTP", categoria: "Seguridad", valor: "Authorization: Bearer {{auth_token}}", desc: "Inyecta el token JWT guardado en el contexto." },
        { titulo: "Endpoint Dinámico", categoria: "Rutas", valor: "/api/v1/agentes/{{agente_id}}/detalles", desc: "Sustituye {{agente_id}} por el valor real del contexto." },
        { titulo: "Consulta SQL Parametrizada", categoria: "Base de Datos", valor: "SELECT * FROM public.agentes WHERE cuil = '{{cuil_agente}}'", desc: "Inyecta el CUIL en la consulta SQL." },
        { titulo: "Script Python con Contexto", categoria: "Automatización", valor: "contexto['monto_total'] = {{monto_base}} * 1.21", desc: "Lee {{monto_base}} y guarda la salida en el contexto." }
      ]
    }
  }
};

const AYUDA_CATEGORIAS_SNIPPETS = {
  title: "Gestión Dinámica de Categorías de Snippets",
  subtitle: "Catálogo administrable para agrupar plantillas de validación QA sin hardcodear código",
  icon: <CategoryIcon color="primary" fontSize="large" />,
  data: {
    significado: "Este administrador permite crear, renombrar y organizar las categorías con las que se clasifican los Snippets QA. Al ser un catálogo dinámico en base de datos, podés sumar nuevas tecnologías (ej: Laravel / PHP, GraphQL, SOAP, Microservicios) sin modificar código ni redeployar el sistema.",
    uso: [
      "Para crear una nueva categoría, completá el Nombre y una Descripción opcional y presioná 'Agregar Categoría'.",
      "Para renombrar o actualizar una categoría existente, hacé clic en el ícono de lápiz (Editar) de la fila correspondiente.",
      "Al renombrar una categoría, todos los Snippets que pertenecían al nombre anterior se actualizan automáticamente en cascada para no perder ninguna asociación.",
      "Para eliminar una categoría, hacé clic en el ícono de papelera. Por seguridad, solo se permite eliminar categorías que no tengan Snippets asociados (contador en 0)."
    ],
    donde: [
      "En el desplegable 'Categoría de Validación' al crear o editar un Snippet en esta misma pantalla.",
      "En los acordeones de agrupación de la pestaña 'Biblioteca de Snippets'.",
      "En el selector de plantillas 'QA Snippets' dentro del formulario de Pasos de Prueba (StepForm)."
    ],
    ejemplos: [
      { titulo: "Validaciones Laravel / PHP (Web)", categoria: "Web / Monolito", valor: "CSRF, cookies de sesión, 419 Page Expired, redirecciones 302 y excepciones PHP", desc: "Ideal para sistemas web construidos con Laravel, Blade, Livewire o Fortify." },
      { titulo: "Validaciones de API", categoria: "REST / JSON", valor: "Status Code, JSONPath, Headers y Paginación", desc: "Ideal para servicios FastAPI, Node.js o microservicios REST." },
      { titulo: "Validaciones de Seguridad", categoria: "Hardening", valor: "SQL Injection, XSS, CSRF y cabeceras de seguridad", desc: "Controles transversales aplicables a cualquier sistema." }
    ]
  }
};

export default function Parametros() {
  const { can } = usePermission();

  // Matriz de permisos
  const puedeVerParam = can("parametro_ver");
  const puedeCrearParam = can("parametro_crear");
  const puedeEditarParam = can("parametro_editar");
  const puedeEliminarParam = can("parametro_eliminar");

  const puedeVerOrganigrama = can("ver_organigrama");
  const puedeCrearRep = can("crear_reparticion");
  const puedeEditarRep = can("editar_reparticion");
  const puedeEliminarRep = can("eliminar_reparticion");

  const puedeCrearDir = can("crear_direccion");
  const puedeEditarDir = can("editar_direccion");
  const puedeEliminarDir = can("eliminar_direccion");

  const puedeCrearArea = can("crear_area");
  const puedeEditarArea = can("editar_area");
  const puedeEliminarArea = can("eliminar_area");

  const puedeCrearPaso = can("paso_crear");
  const puedeEditarPaso = can("paso_editar");
  const puedeEliminarPaso = can("paso_eliminar");

  const puedeCrearSnippet = puedeCrearParam || puedeCrearPaso;
  const puedeEditarSnippet = puedeEditarParam || puedeEditarPaso;
  const puedeEliminarSnippet = puedeEliminarParam || puedeEliminarPaso;

  // Estados de navegación y listados
  const [activeTab, setActiveTab] = useState(0);
  const [loading, setLoading] = useState(true);
  const [globalError, setGlobalError] = useState(null);

  // Estado para el Modal de Ayuda Contextual
  const [openHelpGuide, setOpenHelpGuide] = useState(false);

  // Listados de datos
  const [parametros, setParametros] = useState([]);
  const [reparticiones, setReparticiones] = useState([]);
  const [direcciones, setDirecciones] = useState([]);
  const [areas, setAreas] = useState([]);
  const [snippets, setSnippets] = useState([]);
  const [snippetCategorias, setSnippetCategorias] = useState([]);
  const [entornos, setEntornos] = useState([]);
  const [proyectosLista, setProyectosLista] = useState([]);

  // Estados para Modal CRUD de Categorías de Snippets
  const [openCategoriasModal, setOpenCategoriasModal] = useState(false);
  const [openCategoriasHelp, setOpenCategoriasHelp] = useState(false);
  const [editCategoriaId, setEditCategoriaId] = useState(null);
  const [formCategoria, setFormCategoria] = useState({ nombre: "", descripcion: "" });
  const [savingCategoria, setSavingCategoria] = useState(false);
  const [errorCategoria, setErrorCategoria] = useState(null);

  // Estados de paginación
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // Estados de filtrado local
  const [filtrosParam, setFiltrosParam] = useState({ query: "", categoria: "" });
  const [filtrosRep, setFiltrosRep] = useState({ query: "", activo: "" });
  const [filtrosDir, setFiltrosDir] = useState({ query: "", reparticion_id: "", activo: "" });
  const [filtrosArea, setFiltrosArea] = useState({ query: "", reparticion_id: "", direccion_id: "", activo: "" });
  const [filtroSnippet, setFiltroSnippet] = useState("");
  const [filtroEntorno, setFiltroEntorno] = useState("");

  // Estados de Diálogos Modales
  const [openModal, setOpenModal] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [selectedId, setSelectedId] = useState(null);

  // Formularios
  const [formParam, setFormParam] = useState({ clave: "", valor: "", descripcion: "", categoria: "GENERAL" });
  const [formRep, setFormRep] = useState({ nombre: "", descripcion: "", activo: true });
  const [formDir, setFormDir] = useState({ reparticion_id: "", nombre: "", descripcion: "", activo: true });
  const [formArea, setFormArea] = useState({ direccion_id: "", nombre: "", descripcion: "", activo: true });
  const [formSnippet, setFormSnippet] = useState({
    nombre: "",
    descripcion: "",
    categoria: "Validaciones de Datos (Genéricas)",
    tipo: "jsonpath",
    expresion: "",
    operador: "equals",
    valor_esperado: "",
    mensaje_error: "",
    activo: true,
  });
  const [formEntorno, setFormEntorno] = useState({
    nombre: "",
    proyecto_id: "",
    descripcion: "",
    base_url: "",
    variables: [{ key: "", value: "" }],
    activo: true,
    es_default: false,
  });

  // ============================================================
  // CARGA DE DATOS CENTRALIZADA
  // ============================================================
  const cargarDatos = async () => {
    setLoading(true);
    setGlobalError(null);
    try {
      if (activeTab === 0 && puedeVerParam) {
        const data = await getParametros();
        setParametros(data || []);
      } else if (activeTab === 1 && puedeVerOrganigrama) {
        const data = await getReparticiones();
        setReparticiones(data || []);
      } else if (activeTab === 2 && puedeVerOrganigrama) {
        const [dirs, reps] = await Promise.all([getDirecciones(), getReparticiones()]);
        setDirecciones(dirs || []);
        setReparticiones(reps || []);
      } else if (activeTab === 3 && puedeVerOrganigrama) {
        const [ars, dirs, reps] = await Promise.all([getAreas(), getDirecciones(), getReparticiones()]);
        setAreas(ars || []);
        setDirecciones(dirs || []);
        setReparticiones(reps || []);
      } else if (activeTab === 4) {
        const [data, cats] = await Promise.all([
          getSnippets(),
          getSnippetCategorias().catch(() => []),
        ]);
        setSnippets(data && data.length > 0 ? data : BIBLIOTECA_SNIPPETS_DEFAULT);
        setSnippetCategorias(Array.isArray(cats) ? cats : []);
      } else if (activeTab === 5) {
        const [data, proyRes] = await Promise.all([
          getEntornos(),
          axiosClient.get("/proyectos/").catch(() => ({ data: [] })),
        ]);
        setEntornos(data || []);
        const pList = Array.isArray(proyRes?.data)
          ? proyRes.data
          : Array.isArray(proyRes?.data?.items)
          ? proyRes.data.items
          : [];
        setProyectosLista(pList);
      }
    } catch (err) {
      console.error("Error al cargar datos paramétricos:", err);
      if (activeTab === 4) {
        setSnippets(BIBLIOTECA_SNIPPETS_DEFAULT);
      } else {
        setGlobalError("Ocurrió un error al sincronizar la información del servidor.");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setPage(0);
    cargarDatos();
  }, [activeTab]);

  // ============================================================
  // FILTRADO DINÁMICO COHERENTE
  // ============================================================
  const dataFiltrada = useMemo(() => {
    if (activeTab === 0) {
      const query = filtrosParam.query.toLowerCase().trim();
      return parametros.filter(p => {
        const matchesQuery = !query || p.clave.toLowerCase().includes(query) || p.descripcion?.toLowerCase().includes(query);
        const matchesCat = !filtrosParam.categoria || p.categoria === filtrosParam.categoria;
        return matchesQuery && matchesCat;
      });
    } else if (activeTab === 1) {
      const query = filtrosRep.query.toLowerCase().trim();
      return reparticiones.filter(r => {
        const matchesQuery = !query || r.nombre.toLowerCase().includes(query);
        const matchesActivo = filtrosRep.activo === "" || String(r.activo) === filtrosRep.activo;
        return matchesQuery && matchesActivo;
      });
    } else if (activeTab === 2) {
      const query = filtrosDir.query.toLowerCase().trim();
      return direcciones.filter(d => {
        const matchesQuery = !query || d.nombre.toLowerCase().includes(query);
        const matchesRep = !filtrosDir.reparticion_id || d.reparticion_id === Number(filtrosDir.reparticion_id);
        const matchesActivo = filtrosDir.activo === "" || String(d.activo) === filtrosDir.activo;
        return matchesQuery && matchesRep && matchesActivo;
      });
    } else if (activeTab === 3) {
      const query = filtrosArea.query.toLowerCase().trim();
      return areas.filter(a => {
        const matchesQuery = !query || a.nombre.toLowerCase().includes(query);
        const dir = direcciones.find(d => d.id === a.direccion_id);
        const matchesRep = !filtrosArea.reparticion_id || (dir && dir.reparticion_id === Number(filtrosArea.reparticion_id));
        const matchesDir = !filtrosArea.direccion_id || a.direccion_id === Number(filtrosArea.direccion_id);
        const matchesActivo = filtrosArea.activo === "" || String(a.activo) === filtrosArea.activo;
        return matchesQuery && matchesRep && matchesDir && matchesActivo;
      });
    } else if (activeTab === 5) {
      const query = filtroEntorno.toLowerCase().trim();
      return entornos.filter(e => !query || e.nombre.toLowerCase().includes(query) || e.base_url?.toLowerCase().includes(query));
    }
    return [];
  }, [activeTab, parametros, reparticiones, direcciones, areas, entornos, filtrosParam, filtrosRep, filtrosDir, filtrosArea, filtroEntorno]);

  const paginatedItems = useMemo(() => {
    const start = page * rowsPerPage;
    return dataFiltrada.slice(start, start + rowsPerPage);
  }, [dataFiltrada, page, rowsPerPage]);

  const snippetsGrouped = useMemo(() => {
    const listaActual = snippets.length > 0 ? snippets : BIBLIOTECA_SNIPPETS_DEFAULT;
    const q = filtroSnippet.toLowerCase().trim();
    const filtrados = listaActual.filter((s) => {
      if (!q) return true;
      return (
        s.nombre?.toLowerCase().includes(q) ||
        s.descripcion?.toLowerCase().includes(q) ||
        s.categoria?.toLowerCase().includes(q)
      );
    });
    const grouped = {};
    filtrados.forEach((item) => {
      const cat = item.categoria || "General";
      if (!grouped[cat]) grouped[cat] = [];
      grouped[cat].push(item);
    });
    return grouped;
  }, [snippets, filtroSnippet]);

  // Manejadores de entorno
  const handleEntornoVariableChange = (index, field, value) => {
    setFormEntorno(prev => {
      const vars = [...prev.variables];
      vars[index] = { ...vars[index], [field]: value };
      return { ...prev, variables: vars };
    });
  };

  const addEntornoVariableRow = () => {
    setFormEntorno(prev => ({
      ...prev,
      variables: [...prev.variables, { key: "", value: "" }]
    }));
  };

  const removeEntornoVariableRow = (index) => {
    setFormEntorno(prev => ({
      ...prev,
      variables: prev.variables.filter((_, i) => i !== index)
    }));
  };

  // Manejadores de modales
  const handleOpenModal = (item = null) => {
    setEditMode(Boolean(item));
    setSelectedId(item ? item.id : null);
    if (activeTab === 0) {
      setFormParam(item ? { ...item } : { clave: "", valor: "", descripcion: "", categoria: "GENERAL" });
    } else if (activeTab === 1) {
      setFormRep(item ? { ...item } : { nombre: "", descripcion: "", activo: true });
    } else if (activeTab === 2) {
      setFormDir(item ? { ...item } : {
        reparticion_id: filtrosDir.reparticion_id ? Number(filtrosDir.reparticion_id) : "",
        nombre: "",
        descripcion: "",
        activo: true
      });
    } else if (activeTab === 3) {
      setFormArea(item ? { ...item } : {
        direccion_id: filtrosArea.direccion_id ? Number(filtrosArea.direccion_id) : "",
        nombre: "",
        descripcion: "",
        activo: true
      });
    } else if (activeTab === 4) {
      const defaultCat = snippetCategorias[0]?.nombre || "General";
      setFormSnippet(item ? { ...item } : {
        nombre: "",
        descripcion: "",
        categoria: defaultCat,
        tipo: "jsonpath",
        expresion: "",
        operador: "equals",
        valor_esperado: "",
        mensaje_error: "",
        activo: true,
      });
    } else if (activeTab === 5) {
      let varsArr = [];
      if (item?.variables_json && typeof item.variables_json === 'object') {
        varsArr = Object.entries(item.variables_json).map(([k, v]) => ({ key: k, value: String(v) }));
      }
      if (varsArr.length === 0) varsArr = [{ key: "", value: "" }];

      setFormEntorno(item ? {
        nombre: item.nombre || "",
        proyecto_id: item.proyecto_id ?? "",
        descripcion: item.descripcion || "",
        base_url: item.base_url || "",
        variables: varsArr,
        activo: item.activo ?? true,
        es_default: item.es_default ?? false,
      } : {
        nombre: "",
        proyecto_id: "",
        descripcion: "",
        base_url: "",
        variables: [{ key: "", value: "" }],
        activo: true,
        es_default: false,
      });
    }
    setOpenModal(true);
  };

  const handleCloseModal = () => {
    setOpenModal(false);
    setSelectedId(null);
  };

  const handleSave = async () => {
    try {
      if (activeTab === 0) {
        if (editMode) {
          await updateParametro(selectedId, formParam);
        } else {
          await createParametro(formParam);
        }
      } else if (activeTab === 1) {
        if (editMode) {
          await updateReparticion(selectedId, formRep);
        } else {
          await createReparticion(formRep);
        }
      } else if (activeTab === 2) {
        if (editMode) {
          await updateDireccion(selectedId, formDir);
        } else {
          await createDireccion(formDir);
        }
      } else if (activeTab === 3) {
        if (editMode) {
          await updateArea(selectedId, formArea);
        } else {
          await createArea(formArea);
        }
      } else if (activeTab === 4) {
        if (editMode && selectedId) {
          await updateSnippet(selectedId, formSnippet);
        } else {
          await createSnippet(formSnippet);
        }
      } else if (activeTab === 5) {
        const varsDict = {};
        (formEntorno.variables || []).forEach(v => {
          if (v.key?.trim()) {
            varsDict[v.key.trim()] = v.value || "";
          }
        });
        const payload = {
          nombre: formEntorno.nombre.trim(),
          proyecto_id: formEntorno.proyecto_id ? Number(formEntorno.proyecto_id) : null,
          descripcion: formEntorno.descripcion.trim() || null,
          base_url: formEntorno.base_url.trim() || null,
          variables_json: varsDict,
          activo: formEntorno.activo,
          es_default: formEntorno.es_default,
        };
        if (editMode && selectedId) {
          await updateEntorno(selectedId, payload);
        } else {
          await createEntorno(payload);
        }
      }
      handleCloseModal();
      cargarDatos();
    } catch (err) {
      alert(err.response?.data?.detail || "Error al procesar la operación.");
    }
  };

  const handleDelete = async (id, nombre) => {
    if (!window.confirm(`¿Seguro que deseas eliminar el registro "${nombre}"? Esta acción no se puede deshacer.`)) return;
    try {
      if (activeTab === 0) {
        await deleteParametro(id);
      } else if (activeTab === 1) {
        await deleteReparticion(id);
      } else if (activeTab === 2) {
        await deleteDireccion(id);
      } else if (activeTab === 3) {
        await deleteArea(id);
      } else if (activeTab === 4) {
        if (id) {
          await deleteSnippet(id);
        }
      } else if (activeTab === 5) {
        await deleteEntorno(id);
      }
      cargarDatos();
    } catch (err) {
      alert(err.response?.data?.detail || "No se pudo eliminar el elemento seleccionado porque tiene dependencias activas.");
    }
  };

  if (!puedeVerParam && !puedeVerOrganigrama) {
    return (
      <Box p={3}>
        <Alert severity="error">No tenés permisos para acceder a la configuración ni al organigrama.</Alert>
      </Box>
    );
  }

  // Categorías dinámicas para Parámetros Globales (incluye AUDITORIA y cualquier nueva categoría en BD)
  const paramCategoriasDisponibles = useMemo(() => {
    const base = ["SEGURIDAD", "NOTIFICACIONES", "SCHEDULER", "SISTEMA", "AUDITORIA", "GENERAL"];
    const enBd = parametros.map((p) => p.categoria).filter(Boolean);
    return Array.from(new Set([...base, ...enBd]));
  }, [parametros]);

  // Opciones dinámicas para el select de Categoría de Validación (garantiza compatibilidad con categorías legacy)
  const categoriasSelectOptions = useMemo(() => {
    const nombres = snippetCategorias.map((c) => c.nombre);
    if (formSnippet.categoria && !nombres.includes(formSnippet.categoria)) {
      nombres.push(formSnippet.categoria);
    }
    if (nombres.length === 0) {
      return ["General"];
    }
    return nombres;
  }, [snippetCategorias, formSnippet.categoria]);

  const handleOpenCategoriasModal = () => {
    setEditCategoriaId(null);
    setFormCategoria({ nombre: "", descripcion: "" });
    setErrorCategoria(null);
    setOpenCategoriasModal(true);
  };

  const handleEditCategoriaClick = (cat) => {
    setEditCategoriaId(cat.id);
    setFormCategoria({ nombre: cat.nombre || "", descripcion: cat.descripcion || "" });
    setErrorCategoria(null);
  };

  const handleCancelEditCategoria = () => {
    setEditCategoriaId(null);
    setFormCategoria({ nombre: "", descripcion: "" });
    setErrorCategoria(null);
  };

  const handleSaveCategoria = async () => {
    const nombre = (formCategoria.nombre || "").trim();
    if (!nombre) {
      setErrorCategoria("El nombre de la categoría es obligatorio.");
      return;
    }
    setSavingCategoria(true);
    setErrorCategoria(null);
    try {
      if (editCategoriaId) {
        await updateSnippetCategoria(editCategoriaId, {
          nombre,
          descripcion: (formCategoria.descripcion || "").trim() || null,
        });
      } else {
        await createSnippetCategoria({
          nombre,
          descripcion: (formCategoria.descripcion || "").trim() || null,
          activo: true,
        });
      }
      setEditCategoriaId(null);
      setFormCategoria({ nombre: "", descripcion: "" });
      await cargarDatos();
    } catch (err) {
      setErrorCategoria(err.response?.data?.detail || "Error al guardar la categoría.");
    } finally {
      setSavingCategoria(false);
    }
  };

  const handleDeleteCategoria = async (cat) => {
    if (cat.cantidad_snippets > 0) {
      setErrorCategoria(`No se puede eliminar "${cat.nombre}" porque tiene ${cat.cantidad_snippets} snippet(s) asociado(s).`);
      return;
    }
    if (!window.confirm(`¿Seguro que deseas eliminar la categoría "${cat.nombre}"?`)) return;
    setErrorCategoria(null);
    try {
      await deleteSnippetCategoria(cat.id);
      if (editCategoriaId === cat.id) {
        handleCancelEditCategoria();
      }
      await cargarDatos();
    } catch (err) {
      setErrorCategoria(err.response?.data?.detail || "No se pudo eliminar la categoría.");
    }
  };

  const activeHelp = AYUDAS_PARAMETROS[activeTab] || AYUDAS_PARAMETROS[0];

  return (
    <Box sx={{ p: 3 }}>
      {/* ENCABEZADO DE PÁGINA (SIN PAPER) + BOTÓN DE AYUDA CONTEXTUAL */}
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 3 }}>
        <Stack direction="row" alignItems="center" spacing={1.5}>
          <Typography variant="h4" fontWeight={700} color="primary">
            Panel de Control y Parametrización
          </Typography>
          <Tooltip title={`Guía de ayuda: ${activeHelp.title}`}>
            <IconButton color="primary" onClick={() => setOpenHelpGuide(true)} sx={{ bgcolor: "rgba(0,92,162,0.08)" }}>
              <HelpOutlineIcon fontSize="medium" />
            </IconButton>
          </Tooltip>
        </Stack>

        <Stack direction="row" spacing={1.5} alignItems="center">
          {activeTab === 4 && (
            <Button
              variant="outlined"
              startIcon={<CategoryIcon />}
              onClick={handleOpenCategoriasModal}
            >
              Categorías
            </Button>
          )}
          {((activeTab === 0 && puedeCrearParam) ||
            (activeTab === 1 && puedeCrearRep) ||
            (activeTab === 2 && puedeCrearDir) ||
            (activeTab === 3 && puedeCrearArea) ||
            (activeTab === 4 && puedeCrearSnippet) ||
            (activeTab === 5 && puedeCrearParam)) && (
            <Button variant="contained" startIcon={<AddIcon />} onClick={() => handleOpenModal()}>
              {activeTab === 0 && "Nuevo Parámetro"}
              {activeTab === 1 && "Nueva Repartición"}
              {activeTab === 2 && "Nueva Dirección"}
              {activeTab === 3 && "Nueva Área"}
              {activeTab === 4 && "Nuevo Snippet QA"}
              {activeTab === 5 && "Nuevo Entorno"}
            </Button>
          )}
        </Stack>
      </Stack>

      {/* SELECCIÓN DE TAB MODERNO */}
      <Tabs
        value={activeTab}
        onChange={(e, val) => setActiveTab(val)}
        textColor="primary"
        indicatorColor="primary"
        sx={{ mb: 3, borderBottom: 1, borderColor: "divider" }}
      >
        {puedeVerParam && <Tab label="Parámetros Globales" icon={<SettingsIcon />} iconPosition="start" />}
        {puedeVerOrganigrama && <Tab label="Reparticiones" icon={<BusinessIcon />} iconPosition="start" />}
        {puedeVerOrganigrama && <Tab label="Direcciones" icon={<CorporateFareIcon />} iconPosition="start" />}
        {puedeVerOrganigrama && <Tab label="Áreas" icon={<AccountTreeIcon />} iconPosition="start" />}
        <Tab label="Biblioteca de Snippets" icon={<CodeIcon />} iconPosition="start" />
        <Tab label="Perfiles de Entorno" icon={<DnsIcon />} iconPosition="start" />
      </Tabs>

      {/* FILTROS COHERENTES Y MODERNOS CON GRID V2 */}
      <Paper elevation={3} sx={{ p: 2, mb: 3, borderRadius: 3 }}>
        {activeTab === 0 && (
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 8 }}>
              <TextField
                fullWidth
                size="small"
                label="Buscar por clave o descripción..."
                variant="outlined"
                value={filtrosParam.query}
                onChange={(e) => {
                  setFiltrosParam({ ...filtrosParam, query: e.target.value });
                  setPage(0);
                }}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                select
                fullWidth
                size="small"
                label="Categoría"
                value={filtrosParam.categoria}
                onChange={(e) => {
                  setFiltrosParam({ ...filtrosParam, categoria: e.target.value });
                  setPage(0);
                }}
              >
                <MenuItem value="">Todas</MenuItem>
                {paramCategoriasDisponibles.map((cat) => (
                  <MenuItem key={cat} value={cat}>{cat}</MenuItem>
                ))}
              </TextField>
            </Grid>
          </Grid>
        )}

        {activeTab === 1 && (
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 8 }}>
              <TextField
                fullWidth
                size="small"
                label="Buscar por nombre..."
                variant="outlined"
                value={filtrosRep.query}
                onChange={(e) => {
                  setFiltrosRep({ ...filtrosRep, query: e.target.value });
                  setPage(0);
                }}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                select
                fullWidth
                size="small"
                label="Estado"
                value={filtrosRep.activo}
                onChange={(e) => {
                  setFiltrosRep({ ...filtrosRep, activo: e.target.value });
                  setPage(0);
                }}
              >
                <MenuItem value="">Todos</MenuItem>
                <MenuItem value="true">Activo</MenuItem>
                <MenuItem value="false">Inactivo</MenuItem>
              </TextField>
            </Grid>
          </Grid>
        )}

        {activeTab === 2 && (
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 5 }}>
              <TextField
                fullWidth
                size="small"
                label="Buscar por nombre..."
                variant="outlined"
                value={filtrosDir.query}
                onChange={(e) => {
                  setFiltrosDir({ ...filtrosDir, query: e.target.value });
                  setPage(0);
                }}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                select
                fullWidth
                size="small"
                label="Repartición Asociada"
                value={filtrosDir.reparticion_id}
                onChange={(e) => {
                  setFiltrosDir({ ...filtrosDir, reparticion_id: e.target.value });
                  setPage(0);
                }}
              >
                <MenuItem value="">Todas</MenuItem>
                {reparticiones.map((r) => (
                  <MenuItem key={r.id} value={r.id}>{r.nombre}</MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, sm: 3 }}>
              <TextField
                select
                fullWidth
                size="small"
                label="Estado"
                value={filtrosDir.activo}
                onChange={(e) => {
                  setFiltrosDir({ ...filtrosDir, activo: e.target.value });
                  setPage(0);
                }}
              >
                <MenuItem value="">Todos</MenuItem>
                <MenuItem value="true">Activo</MenuItem>
                <MenuItem value="false">Inactivo</MenuItem>
              </TextField>
            </Grid>
          </Grid>
        )}

        {activeTab === 3 && (
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 3 }}>
              <TextField
                fullWidth
                size="small"
                label="Buscar por nombre..."
                variant="outlined"
                value={filtrosArea.query}
                onChange={(e) => {
                  setFiltrosArea({ ...filtrosArea, query: e.target.value });
                  setPage(0);
                }}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 3 }}>
              <TextField
                select
                fullWidth
                size="small"
                label="Repartición"
                value={filtrosArea.reparticion_id}
                onChange={(e) => {
                  setFiltrosArea({ ...filtrosArea, reparticion_id: e.target.value, direccion_id: "" });
                  setPage(0);
                }}
              >
                <MenuItem value="">Todas</MenuItem>
                {reparticiones.map((r) => (
                  <MenuItem key={r.id} value={r.id}>{r.nombre}</MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, sm: 3 }}>
              <TextField
                select
                fullWidth
                size="small"
                label="Dirección"
                value={filtrosArea.direccion_id}
                disabled={!filtrosArea.reparticion_id}
                onChange={(e) => {
                  setFiltrosArea({ ...filtrosArea, direccion_id: e.target.value });
                  setPage(0);
                }}
              >
                <MenuItem value="">Todas</MenuItem>
                {direcciones
                  .filter(d => !filtrosArea.reparticion_id || d.reparticion_id === Number(filtrosArea.reparticion_id))
                  .map((d) => (
                    <MenuItem key={d.id} value={d.id}>{d.nombre}</MenuItem>
                  ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, sm: 3 }}>
              <TextField
                select
                fullWidth
                size="small"
                label="Estado"
                value={filtrosArea.activo}
                onChange={(e) => {
                  setFiltrosArea({ ...filtrosArea, activo: e.target.value });
                  setPage(0);
                }}
              >
                <MenuItem value="">Todos</MenuItem>
                <MenuItem value="true">Activo</MenuItem>
                <MenuItem value="false">Inactivo</MenuItem>
              </TextField>
            </Grid>
          </Grid>
        )}

        {/* FILTRO PARA SNIPPETS */}
        {activeTab === 4 && (
          <Grid container spacing={2}>
            <Grid size={{ xs: 12 }}>
              <TextField
                fullWidth
                size="small"
                label="Buscar plantilla de QA por nombre o descripción..."
                variant="outlined"
                value={filtroSnippet}
                onChange={(e) => setFiltroSnippet(e.target.value)}
              />
            </Grid>
          </Grid>
        )}

        {/* FILTRO PARA ENTORNOS DE PRUEBA (TAB 5) */}
        {activeTab === 5 && (
          <Grid container spacing={2}>
            <Grid size={{ xs: 12 }}>
              <TextField
                fullWidth
                size="small"
                label="Buscar entorno de prueba por nombre o Base URL..."
                variant="outlined"
                value={filtroEntorno}
                onChange={(e) => setFiltroEntorno(e.target.value)}
              />
            </Grid>
          </Grid>
        )}
      </Paper>

      {/* GRILLA CON CONTENEDOR GLASSMORPHIC UNIFICADO */}
      {activeTab !== 4 ? (
        <Paper elevation={3} sx={{
          borderRadius: 3, overflow: "hidden",
          background: (theme) => theme.palette.mode === 'light' ? "rgba(255,255,255,0.85)" : "rgba(15,15,15,0.85)",
          backdropFilter: "blur(10px)"
        }}>
          {loading ? (
            <Box p={5} textAlign="center"><CircularProgress /></Box>
          ) : (
            <>
              <Table size="small">
                <TableHead sx={{ bgcolor: "rgba(0, 92, 162, 0.05)" }}>
                  {activeTab === 0 && (
                    <TableRow>
                      <TableCell><strong>Categoría</strong></TableCell>
                      <TableCell><strong>Clave</strong></TableCell>
                      <TableCell><strong>Valor</strong></TableCell>
                      <TableCell><strong>Descripción</strong></TableCell>
                      <TableCell align="right"><strong>Acciones</strong></TableCell>
                    </TableRow>
                  )}
                  {activeTab === 1 && (
                    <TableRow>
                      <TableCell><strong>Nombre</strong></TableCell>
                      <TableCell><strong>Estado</strong></TableCell>
                      <TableCell align="right"><strong>Acciones</strong></TableCell>
                    </TableRow>
                  )}
                  {activeTab === 2 && (
                    <TableRow>
                      <TableCell><strong>Repartición Asociada</strong></TableCell>
                      <TableCell><strong>Nombre Dirección</strong></TableCell>
                      <TableCell><strong>Estado</strong></TableCell>
                      <TableCell align="right"><strong>Acciones</strong></TableCell>
                    </TableRow>
                  )}
                  {activeTab === 3 && (
                    <TableRow>
                      <TableCell><strong>Repartición</strong></TableCell>
                      <TableCell><strong>Dirección Asociada</strong></TableCell>
                      <TableCell><strong>Nombre Área</strong></TableCell>
                      <TableCell><strong>Estado</strong></TableCell>
                      <TableCell align="right"><strong>Acciones</strong></TableCell>
                    </TableRow>
                  )}
                  {activeTab === 5 && (
                    <TableRow>
                      <TableCell><strong>Entorno / Perfil</strong></TableCell>
                      <TableCell><strong>Base URL Servidor</strong></TableCell>
                      <TableCell><strong>Variables Inyectadas</strong></TableCell>
                      <TableCell><strong>Estado / Default</strong></TableCell>
                      <TableCell align="right"><strong>Acciones</strong></TableCell>
                    </TableRow>
                  )}
                </TableHead>

                <TableBody>
                  {/* TAB 0: PARÁMETROS */}
                  {activeTab === 0 && paginatedItems.map((p, idx) => (
                    <TableRow key={p.id} hover sx={{ bgcolor: idx % 2 === 0 ? "rgba(0,0,0,0.02)" : "transparent" }}>
                      <TableCell><Chip label={p.categoria} size="small" variant="outlined" color="primary" /></TableCell>
                      <TableCell><code>{p.clave}</code></TableCell>
                      <TableCell sx={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.valor}</TableCell>
                      <TableCell>{p.descripcion}</TableCell>
                      <TableCell align="right">
                        <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                          {puedeEditarParam && (
                            <Tooltip title="Editar" TransitionComponent={Zoom}>
                              <IconButton size="small" color="primary" onClick={() => handleOpenModal(p)}>
                                <EditIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          )}
                          {puedeEliminarParam && (
                            <Tooltip title="Eliminar" TransitionComponent={Zoom}>
                              <IconButton size="small" color="error" onClick={() => handleDelete(p.id, p.clave)}>
                                <DeleteIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          )}
                        </Stack>
                      </TableCell>
                    </TableRow>
                  ))}

                  {/* TAB 1: REPARTICIONES */}
                  {activeTab === 1 && paginatedItems.map((r, idx) => (
                    <TableRow key={r.id} hover sx={{ bgcolor: idx % 2 === 0 ? "rgba(0,0,0,0.02)" : "transparent" }}>
                      <TableCell><Typography variant="body2" fontWeight={600}>{r.nombre}</Typography></TableCell>
                      <TableCell><Chip label={r.activo ? "ACTIVO" : "INACTIVO"} color={r.activo ? "success" : "default"} size="small" variant="outlined" /></TableCell>
                      <TableCell align="right">
                        <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                          <Tooltip title="Ver Direcciones Asociadas" TransitionComponent={Zoom}>
                            <IconButton size="small" color="primary" onClick={() => {
                              setFiltrosDir(prev => ({ ...prev, reparticion_id: String(r.id) }));
                              setActiveTab(2);
                            }}>
                              <VisibilityIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          {puedeEditarRep && (
                            <Tooltip title="Editar" TransitionComponent={Zoom}>
                              <IconButton size="small" color="primary" onClick={() => handleOpenModal(r)}>
                                <EditIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          )}
                          {puedeEliminarRep && (
                            <Tooltip title="Eliminar" TransitionComponent={Zoom}>
                              <IconButton size="small" color="error" onClick={() => handleDelete(r.id, r.nombre)}>
                                <DeleteIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          )}
                        </Stack>
                      </TableCell>
                    </TableRow>
                  ))}

                  {/* TAB 2: DIRECCIONES */}
                  {activeTab === 2 && paginatedItems.map((d, idx) => {
                    const rep = reparticiones.find(r => r.id === d.reparticion_id);
                    return (
                      <TableRow key={d.id} hover sx={{ bgcolor: idx % 2 === 0 ? "rgba(0,0,0,0.02)" : "transparent" }}>
                        <TableCell><Typography variant="body2" fontWeight={500}>{rep?.nombre || "Cargando..."}</Typography></TableCell>
                        <TableCell><Typography variant="body2" fontWeight={600}>{d.nombre}</Typography></TableCell>
                        <TableCell><Chip label={d.activo ? "ACTIVO" : "INACTIVO"} color={d.activo ? "success" : "default"} size="small" variant="outlined" /></TableCell>
                        <TableCell align="right">
                          <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                            <Tooltip title="Ver Áreas Asociadas" TransitionComponent={Zoom}>
                              <IconButton size="small" color="primary" onClick={() => {
                                setFiltrosArea(prev => ({
                                  ...prev,
                                  reparticion_id: String(d.reparticion_id),
                                  direccion_id: String(d.id)
                                }));
                                setActiveTab(3);
                              }}>
                                <VisibilityIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                            {puedeEditarDir && (
                              <Tooltip title="Editar" TransitionComponent={Zoom}>
                                <IconButton size="small" color="primary" onClick={() => handleOpenModal(d)}>
                                  <EditIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                            )}
                            {puedeEliminarDir && (
                              <Tooltip title="Eliminar" TransitionComponent={Zoom}>
                                <IconButton size="small" color="error" onClick={() => handleDelete(d.id, d.nombre)}>
                                  <DeleteIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                            )}
                          </Stack>
                        </TableCell>
                      </TableRow>
                    );
                  })}

                  {/* TAB 3: ÁREAS */}
                  {activeTab === 3 && paginatedItems.map((a, idx) => {
                    const dir = direcciones.find(d => d.id === a.direccion_id);
                    const rep = dir ? reparticiones.find(r => r.id === dir.reparticion_id) : null;
                    return (
                      <TableRow key={a.id} hover sx={{ bgcolor: idx % 2 === 0 ? "rgba(0,0,0,0.02)" : "transparent" }}>
                        <TableCell><Typography variant="body2" fontWeight={500}>{rep?.nombre || "Cargando..."}</Typography></TableCell>
                        <TableCell><Typography variant="body2" fontWeight={500}>{dir?.nombre || "Cargando..."}</Typography></TableCell>
                        <TableCell><Typography variant="body2" fontWeight={600}>{a.nombre}</Typography></TableCell>
                        <TableCell><Chip label={a.activo ? "ACTIVO" : "INACTIVO"} color={a.activo ? "success" : "default"} size="small" variant="outlined" /></TableCell>
                        <TableCell align="right">
                          <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                            {puedeEditarArea && (
                              <Tooltip title="Editar" TransitionComponent={Zoom}>
                                <IconButton size="small" color="primary" onClick={() => handleOpenModal(a)}>
                                  <EditIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                            )}
                            {puedeEliminarArea && (
                              <Tooltip title="Eliminar" TransitionComponent={Zoom}>
                                <IconButton size="small" color="error" onClick={() => handleDelete(a.id, a.nombre)}>
                                  <DeleteIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                            )}
                          </Stack>
                        </TableCell>
                      </TableRow>
                    );
                  })}

                  {/* TAB 5: ENTORNOS DE PRUEBA */}
                  {activeTab === 5 && paginatedItems.map((ent, idx) => (
                    <TableRow key={ent.id} hover sx={{ bgcolor: idx % 2 === 0 ? "rgba(0,0,0,0.02)" : "transparent" }}>
                      <TableCell>
                        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                          <Typography variant="body2" fontWeight={700}>{ent.nombre}</Typography>
                          <Chip
                            label={ent.proyecto_nombre ? `Proyecto: ${ent.proyecto_nombre}` : "Global"}
                            color={ent.proyecto_id ? "secondary" : "default"}
                            size="small"
                            variant="outlined"
                          />
                          {ent.es_default && <Chip label="PREDETERMINADO" color="success" size="small" icon={<CheckCircleIcon />} />}
                        </Stack>
                        {ent.descripcion && <Typography variant="caption" color="text.secondary" display="block">{ent.descripcion}</Typography>}
                      </TableCell>
                      <TableCell><code>{ent.base_url || "—"}</code></TableCell>
                      <TableCell>
                        <Stack direction="row" spacing={0.5} flexWrap="wrap" gap={0.5}>
                          {Object.keys(ent.variables_json || {}).length > 0 ? (
                            Object.entries(ent.variables_json).map(([k, v]) => (
                              <Chip key={k} label={`${k}: ${v}`} size="small" variant="outlined" color="info" />
                            ))
                          ) : (
                            <Typography variant="caption" color="text.secondary" italic>Sin variables</Typography>
                          )}
                        </Stack>
                      </TableCell>
                      <TableCell>
                        <Chip label={ent.activo ? "ACTIVO" : "INACTIVO"} color={ent.activo ? "primary" : "default"} size="small" variant="outlined" />
                      </TableCell>
                      <TableCell align="right">
                        <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                          {puedeEditarParam && (
                            <Tooltip title="Editar Entorno" TransitionComponent={Zoom}>
                              <IconButton size="small" color="primary" onClick={() => handleOpenModal(ent)}>
                                <EditIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          )}
                          {puedeEliminarParam && (
                            <Tooltip title="Eliminar Entorno" TransitionComponent={Zoom}>
                              <IconButton size="small" color="error" onClick={() => handleDelete(ent.id, ent.nombre)}>
                                <DeleteIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          )}
                        </Stack>
                      </TableCell>
                    </TableRow>
                  ))}

                  {paginatedItems.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} align="center" sx={{ py: 3, opacity: 0.7 }}>
                        No hay registros cargados para esta sección que coincidan con los filtros.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>

              <TablePagination
                component="div"
                count={dataFiltrada.length}
                page={page}
                onPageChange={(e, n) => setPage(n)}
                rowsPerPage={rowsPerPage}
                onRowsPerPageChange={(e) => {
                  setRowsPerPage(parseInt(e.target.value, 10));
                  setPage(0);
                }}
                labelRowsPerPage="Filas por página"
              />
            </>
          )}
        </Paper>
      ) : (
        /* TAB 4: BIBLIOTECA DE SNIPPETS */
        <Stack spacing={2}>
          {loading ? (
            <Box p={5} textAlign="center"><CircularProgress /></Box>
          ) : (
            Object.entries(snippetsGrouped).map(([category, list]) => (
              <Accordion key={category} defaultExpanded sx={{
                borderRadius: 2, overflow: "hidden",
                background: (theme) => theme.palette.mode === 'light' ? "rgba(255,255,255,0.85)" : "rgba(25,25,25,0.85)",
                backdropFilter: "blur(10px)",
                border: "1px solid rgba(0,0,0,0.05)"
              }}>
                <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                  <Stack direction="row" spacing={1.5} alignItems="center">
                    <Typography variant="subtitle1" fontWeight={700} color="primary">
                      {category}
                    </Typography>
                    <Chip label={`${list.length} plantilla${list.length > 1 ? 's' : ''}`} size="small" color="primary" variant="outlined" sx={{ height: 20, fontSize: "0.65rem" }} />
                  </Stack>
                </AccordionSummary>
                <AccordionDetails sx={{ p: 0 }}>
                  <List disablePadding>
                    {list.map((item, index) => (
                      <ListItem key={item.id || item.nombre} sx={{
                        flexDirection: "column", alignItems: "flex-start",
                        p: 2.5, borderBottom: "1px solid rgba(0,0,0,0.05)",
                        bgcolor: index % 2 === 0 ? "rgba(0,0,0,0.01)" : "transparent"
                      }}>
                        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ width: "100%", mb: 1 }}>
                          <Stack direction="row" spacing={1.5} alignItems="center">
                            <Typography variant="subtitle2" fontWeight={700}>
                              <code>{item.nombre}</code>
                            </Typography>
                            <Chip label="Plantilla QA" size="small" color="info" variant="outlined" sx={{ height: 20, fontSize: "0.65rem" }} />
                          </Stack>

                          <Stack direction="row" spacing={1}>
                            {puedeEditarSnippet && (
                              <Tooltip title="Editar Plantilla QA" TransitionComponent={Zoom}>
                                <IconButton size="small" color="primary" onClick={() => handleOpenModal(item)}>
                                  <EditIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                            )}

                            {puedeEliminarSnippet && (
                              <Tooltip title="Eliminar Plantilla QA" TransitionComponent={Zoom}>
                                <IconButton size="small" color="error" onClick={() => handleDelete(item.id, item.nombre)}>
                                  <DeleteIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                            )}
                          </Stack>
                        </Stack>

                        <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                          {item.descripcion}
                        </Typography>

                        <Box sx={(theme) => ({
                          p: 1.5,
                          bgcolor: theme.palette.mode === "dark" ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.03)",
                          borderRadius: 1.5,
                          width: "100%",
                          border: theme.palette.mode === "dark" ? "1px solid rgba(255,255,255,0.14)" : "1px solid rgba(0,0,0,0.08)",
                          color: theme.palette.mode === "dark" ? "#d1d5db" : "#333333",
                          overflowX: "auto",
                        })}>
                          <pre style={{ margin: 0, fontSize: "0.8rem", color: "inherit", fontFamily: "monospace" }}>
                            Type: {item.tipo?.toUpperCase()} | Op: {item.operador} {item.expresion ? `| Expr: ${item.expresion}` : ""} | Val: {item.valor_esperado}
                          </pre>
                        </Box>
                      </ListItem>
                    ))}
                  </List>
                </AccordionDetails>
              </Accordion>
            ))
          )}

          {Object.keys(snippetsGrouped).length === 0 && !loading && (
            <Paper sx={{ p: 4, textAlign: "center", opacity: 0.8 }}>
              No se encontraron plantillas de QA que coincidan con la búsqueda.
            </Paper>
          )}
        </Stack>
      )}

      {/* DIÁLOGO MODAL DE EDICIÓN / ALTA (PRO ULTRA) */}
      <Dialog open={openModal} onClose={handleCloseModal} fullWidth maxWidth="sm" PaperProps={{
        sx: { borderRadius: 3 }
      }}>
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1, fontWeight: 700 }}>
          <SettingsIcon color="primary" />
          {editMode ? (activeTab === 4 ? "Editar Plantilla QA (Snippet)" : activeTab === 5 ? "Editar Perfil de Entorno" : "Editar Configuración") : (activeTab === 4 ? "Nueva Plantilla QA (Snippet)" : activeTab === 5 ? "Nuevo Perfil de Entorno" : "Nuevo Registro Paramétrico")}
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2.5} sx={{ mt: 1 }}>
            {/* FORMULARIO TAB 0: PARÁMETRO */}
            {activeTab === 0 && (
              <>
                <TextField
                  label="Clave Única"
                  fullWidth
                  disabled={editMode}
                  value={formParam.clave}
                  onChange={(e) => setFormParam({ ...formParam, clave: e.target.value.toUpperCase() })}
                  helperText="Ej: JWT_ACCESS_TOKEN_EXPIRE_MINUTES"
                />
                <TextField
                  label="Valor"
                  fullWidth
                  multiline
                  value={formParam.valor}
                  onChange={(e) => setFormParam({ ...formParam, valor: e.target.value })}
                />
                <TextField
                  select
                  label="Categoría"
                  fullWidth
                  value={formParam.categoria}
                  onChange={(e) => setFormParam({ ...formParam, categoria: e.target.value })}
                >
                  {paramCategoriasDisponibles.map((cat) => (
                    <MenuItem key={cat} value={cat}>{cat}</MenuItem>
                  ))}
                </TextField>
                <TextField
                  label="Descripción"
                  fullWidth
                  multiline
                  rows={2}
                  value={formParam.descripcion}
                  onChange={(e) => setFormParam({ ...formParam, descripcion: e.target.value })}
                />
              </>
            )}

            {/* FORMULARIO TAB 1: REPARTICIÓN */}
            {activeTab === 1 && (
              <>
                <TextField
                  label="Nombre de Repartición"
                  fullWidth
                  value={formRep.nombre}
                  onChange={(e) => setFormRep({ ...formRep, nombre: e.target.value })}
                />
                <TextField
                  label="Descripción"
                  fullWidth
                  multiline
                  rows={2}
                  value={formRep.descripcion}
                  onChange={(e) => setFormRep({ ...formRep, descripcion: e.target.value })}
                />
                <FormControlLabel
                  control={
                    <Switch
                      checked={formRep.activo}
                      onChange={(e) => setFormRep({ ...formRep, activo: e.target.checked })}
                      color="success"
                    />
                  }
                  label={formRep.activo ? "Estado: Activo" : "Estado: Inactivo"}
                />
              </>
            )}

            {/* FORMULARIO TAB 2: DIRECCIÓN */}
            {activeTab === 2 && (
              <>
                <TextField
                  select
                  label="Repartición Vinculada"
                  fullWidth
                  value={formDir.reparticion_id}
                  onChange={(e) => setFormDir({ ...formDir, reparticion_id: Number(e.target.value) })}
                >
                  {reparticiones.filter(r => r.activo).map(r => (
                    <MenuItem key={r.id} value={r.id}>{r.nombre}</MenuItem>
                  ))}
                </TextField>
                <TextField
                  label="Nombre de Dirección"
                  fullWidth
                  value={formDir.nombre}
                  onChange={(e) => setFormDir({ ...formDir, nombre: e.target.value })}
                />
                <TextField
                  label="Descripción"
                  fullWidth
                  multiline
                  rows={2}
                  value={formDir.descripcion}
                  onChange={(e) => setFormDir({ ...formDir, descripcion: e.target.value })}
                />
                <FormControlLabel
                  control={
                    <Switch
                      checked={formDir.activo}
                      onChange={(e) => setFormDir({ ...formDir, activo: e.target.checked })}
                      color="success"
                    />
                  }
                  label={formDir.activo ? "Estado: Activo" : "Estado: Inactivo"}
                />
              </>
            )}

            {/* FORMULARIO TAB 3: ÁREA */}
            {activeTab === 3 && (
              <>
                <TextField
                  select
                  label="Dirección Vinculada"
                  fullWidth
                  value={formArea.direccion_id}
                  onChange={(e) => setFormArea({ ...formArea, direccion_id: Number(e.target.value) })}
                >
                  {direcciones.filter(d => d.activo).map(d => (
                    <MenuItem key={d.id} value={d.id}>{d.nombre}</MenuItem>
                  ))}
                </TextField>
                <TextField
                  label="Nombre del Área"
                  fullWidth
                  value={formArea.nombre}
                  onChange={(e) => setFormArea({ ...formArea, nombre: e.target.value })}
                />
                <TextField
                  label="Descripción"
                  fullWidth
                  multiline
                  rows={2}
                  value={formArea.descripcion}
                  onChange={(e) => setFormArea({ ...formArea, descripcion: e.target.value })}
                />
                <FormControlLabel
                  control={
                    <Switch
                      checked={formArea.activo}
                      onChange={(e) => setFormArea({ ...formArea, activo: e.target.checked })}
                      color="success"
                    />
                  }
                  label={formArea.activo ? "Estado: Activo" : "Estado: Inactivo"}
                />
              </>
            )}

            {/* FORMULARIO TAB 4: SNIPPET QA */}
            {activeTab === 4 && (
              <>
                <TextField
                  label="Nombre del Snippet / Plantilla"
                  fullWidth
                  required
                  value={formSnippet.nombre}
                  onChange={(e) => setFormSnippet({ ...formSnippet, nombre: e.target.value })}
                  helperText="Ej: validar_email, validar_token_jwt"
                />
                <TextField
                  label="Descripción"
                  fullWidth
                  multiline
                  rows={2}
                  value={formSnippet.descripcion || ""}
                  onChange={(e) => setFormSnippet({ ...formSnippet, descripcion: e.target.value })}
                />
                <TextField
                  select
                  label="Categoría de Validación"
                  fullWidth
                  value={formSnippet.categoria || categoriasSelectOptions[0] || "General"}
                  onChange={(e) => setFormSnippet({ ...formSnippet, categoria: e.target.value })}
                  helperText="Catálogo administrable desde el botón 'Categorías' en la Biblioteca de Snippets."
                >
                  {categoriasSelectOptions.map((catNombre) => (
                    <MenuItem key={catNombre} value={catNombre}>
                      {catNombre}
                    </MenuItem>
                  ))}
                </TextField>
                <Grid container spacing={2}>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      select
                      label="Tipo de Aserción"
                      fullWidth
                      value={formSnippet.tipo || "jsonpath"}
                      onChange={(e) => setFormSnippet({ ...formSnippet, tipo: e.target.value })}
                    >
                      <MenuItem value="jsonpath">JSONPath / SQL</MenuItem>
                      <MenuItem value="status_code">Status Code</MenuItem>
                      <MenuItem value="response_time_ms">Tiempo de Respuesta (ms)</MenuItem>
                      <MenuItem value="header">Header</MenuItem>
                      <MenuItem value="body_contains">Body Contains</MenuItem>
                      <MenuItem value="regex">RegEx Match</MenuItem>
                      <MenuItem value="length">Length</MenuItem>
                    </TextField>
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      select
                      label="Operador"
                      fullWidth
                      value={formSnippet.operador || "equals"}
                      onChange={(e) => setFormSnippet({ ...formSnippet, operador: e.target.value })}
                    >
                      <MenuItem value="equals">equals</MenuItem>
                      <MenuItem value="not_equals">not_equals</MenuItem>
                      <MenuItem value="contains">contains</MenuItem>
                      <MenuItem value="not_contains">not_contains</MenuItem>
                      <MenuItem value="gt">gt</MenuItem>
                      <MenuItem value="gte">gte</MenuItem>
                      <MenuItem value="lt">lt</MenuItem>
                      <MenuItem value="lte">lte</MenuItem>
                      <MenuItem value="matches_regex">matches_regex</MenuItem>
                      <MenuItem value="len_equals">len_equals</MenuItem>
                      <MenuItem value="len_gt">len_gt</MenuItem>
                      <MenuItem value="len_lt">len_lt</MenuItem>
                    </TextField>
                  </Grid>
                </Grid>
                <TextField
                  label="Expresión / Key (ej: $.email o Authorization)"
                  fullWidth
                  value={formSnippet.expresion || ""}
                  onChange={(e) => setFormSnippet({ ...formSnippet, expresion: e.target.value })}
                />
                <TextField
                  label="Valor Esperado"
                  fullWidth
                  value={formSnippet.valor_esperado || ""}
                  onChange={(e) => setFormSnippet({ ...formSnippet, valor_esperado: e.target.value })}
                />
                <TextField
                  label="Mensaje de Error Personalizado"
                  fullWidth
                  value={formSnippet.mensaje_error || ""}
                  onChange={(e) => setFormSnippet({ ...formSnippet, mensaje_error: e.target.value })}
                  helperText="Mensaje a desplegar si la validación falla durante el test."
                />
              </>
            )}

            {/* FORMULARIO TAB 5: ENTORNO DE PRUEBA */}
            {activeTab === 5 && (
              <>
                <TextField
                  label="Nombre del Entorno (ej: Desarrollo, Homologación, Producción)"
                  fullWidth
                  required
                  value={formEntorno.nombre}
                  onChange={(e) => setFormEntorno({ ...formEntorno, nombre: e.target.value })}
                />
                <TextField
                  select
                  label="Ámbito / Proyecto Asociado"
                  fullWidth
                  value={formEntorno.proyecto_id ?? ""}
                  onChange={(e) => setFormEntorno({ ...formEntorno, proyecto_id: e.target.value })}
                  helperText="Dejá 'Global' para que esté disponible en todos los proyectos, o elegí un proyecto específico (cada proyecto puede tener su propio entorno predeterminado)."
                >
                  <MenuItem value=""><em>🌐 Global (Todos los proyectos)</em></MenuItem>
                  {proyectosLista.map((p) => (
                    <MenuItem key={p.id} value={p.id}>
                      📁 #{p.id} — {p.nombre}
                    </MenuItem>
                  ))}
                </TextField>
                <TextField
                  label="Descripción"
                  fullWidth
                  multiline
                  rows={2}
                  value={formEntorno.descripcion}
                  onChange={(e) => setFormEntorno({ ...formEntorno, descripcion: e.target.value })}
                />
                <TextField
                  label="Base URL por Defecto"
                  fullWidth
                  placeholder="https://api.homologacion.institucion.gob.ar"
                  value={formEntorno.base_url}
                  onChange={(e) => setFormEntorno({ ...formEntorno, base_url: e.target.value })}
                  helperText="URL base que sobreescribirá la URL del servidor durante las ejecuciones en este entorno."
                />

                <Divider sx={{ my: 1 }}>
                  <Chip label="Variables Globales de Entorno" size="small" color="primary" />
                </Divider>

                <Table size="small">
                  <TableHead sx={{ bgcolor: "rgba(0, 92, 162, 0.05)" }}>
                    <TableRow>
                      <TableCell><strong>Clave (ej: db_host)</strong></TableCell>
                      <TableCell><strong>Valor (ej: 10.6.149.172)</strong></TableCell>
                      <TableCell align="right" width={50}><strong>Acción</strong></TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {(formEntorno.variables || []).map((v, idx) => (
                      <TableRow key={idx}>
                        <TableCell>
                          <TextField
                            size="small"
                            fullWidth
                            placeholder="e.g. host_ip"
                            value={v.key}
                            onChange={(e) => handleEntornoVariableChange(idx, "key", e.target.value)}
                          />
                        </TableCell>
                        <TableCell>
                          <TextField
                            size="small"
                            fullWidth
                            placeholder="e.g. 10.6.149.172"
                            value={v.value}
                            onChange={(e) => handleEntornoVariableChange(idx, "value", e.target.value)}
                          />
                        </TableCell>
                        <TableCell align="right">
                          <IconButton size="small" color="error" onClick={() => removeEntornoVariableRow(idx)}>
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>

                <Button size="small" variant="outlined" startIcon={<AddIcon />} onClick={addEntornoVariableRow}>
                  Añadir Variable
                </Button>

                <Stack direction="row" spacing={3} sx={{ pt: 1 }}>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={formEntorno.activo}
                        onChange={(e) => setFormEntorno({ ...formEntorno, activo: e.target.checked })}
                        color="success"
                      />
                    }
                    label="Entorno Activo"
                  />
                  <FormControlLabel
                    control={
                      <Switch
                        checked={formEntorno.es_default}
                        onChange={(e) => setFormEntorno({ ...formEntorno, es_default: e.target.checked })}
                        color="primary"
                      />
                    }
                    label="Predeterminado para Ejecución"
                  />
                </Stack>
              </>
            )}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={handleCloseModal}>Cancelar</Button>
          <Button variant="contained" onClick={handleSave}>Guardar Registro</Button>
        </DialogActions>
      </Dialog>

      {/* MODAL CRUD DE CATEGORÍAS DE SNIPPETS */}
      <Dialog
        open={openCategoriasModal}
        onClose={() => setOpenCategoriasModal(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", pr: 2 }}>
          <Stack direction="row" spacing={1} alignItems="center">
            <CategoryIcon color="primary" />
            <Typography variant="h6" fontWeight={700}>
              Categorías de Snippets QA
            </Typography>
          </Stack>
          <Tooltip title="Ayuda: Gestión de Categorías de Snippets">
            <IconButton
              color="primary"
              size="small"
              onClick={() => setOpenCategoriasHelp(true)}
              sx={{ bgcolor: "rgba(0,92,162,0.08)" }}
            >
              <HelpOutlineIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2.5}>
            {!puedeCrearSnippet && !puedeEditarSnippet && !puedeEliminarSnippet && (
              <Alert severity="info">
                Modo solo lectura: no tenés permisos para crear, editar o eliminar categorías de snippets.
              </Alert>
            )}

            {errorCategoria && (
              <Alert severity="error" onClose={() => setErrorCategoria(null)}>
                {errorCategoria}
              </Alert>
            )}

            {((!editCategoriaId && puedeCrearSnippet) || (editCategoriaId && puedeEditarSnippet)) && (
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                <Typography variant="subtitle2" fontWeight={700} color="primary" gutterBottom>
                  {editCategoriaId ? "Editar Categoría Seleccionada" : "Nueva Categoría de Validación"}
                </Typography>
                <Stack spacing={1.5} sx={{ mt: 1 }}>
                  <TextField
                    label="Nombre de la Categoría"
                    size="small"
                    fullWidth
                    required
                    placeholder="Ej: Validaciones Laravel / PHP (Web)"
                    value={formCategoria.nombre}
                    onChange={(e) => setFormCategoria({ ...formCategoria, nombre: e.target.value })}
                  />
                  <TextField
                    label="Descripción (opcional)"
                    size="small"
                    fullWidth
                    placeholder="Breve explicación del tipo de validaciones que agrupa esta categoría"
                    value={formCategoria.descripcion}
                    onChange={(e) => setFormCategoria({ ...formCategoria, descripcion: e.target.value })}
                  />
                  <Stack direction="row" spacing={1} justifyContent="flex-end">
                    {editCategoriaId && (
                      <Button size="small" onClick={handleCancelEditCategoria} disabled={savingCategoria}>
                        Cancelar Edición
                      </Button>
                    )}
                    <Button
                      size="small"
                      variant="contained"
                      startIcon={editCategoriaId ? <EditIcon /> : <AddIcon />}
                      onClick={handleSaveCategoria}
                      disabled={savingCategoria}
                    >
                      {savingCategoria
                        ? "Guardando..."
                        : editCategoriaId
                        ? "Guardar Cambios"
                        : "Agregar Categoría"}
                    </Button>
                  </Stack>
                </Stack>
              </Paper>
            )}

            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell><strong>Categoría</strong></TableCell>
                  <TableCell><strong>Descripción</strong></TableCell>
                  <TableCell align="center" width={110}><strong>Snippets</strong></TableCell>
                  <TableCell align="right" width={110}><strong>Acciones</strong></TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {snippetCategorias.map((cat) => (
                  <TableRow key={cat.id} hover selected={editCategoriaId === cat.id}>
                    <TableCell>
                      <Typography variant="body2" fontWeight={700}>
                        {cat.nombre}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="caption" color="text.secondary">
                        {cat.descripcion || "—"}
                      </Typography>
                    </TableCell>
                    <TableCell align="center">
                      <Chip
                        label={cat.cantidad_snippets ?? 0}
                        size="small"
                        color={(cat.cantidad_snippets ?? 0) > 0 ? "primary" : "default"}
                        variant="outlined"
                      />
                    </TableCell>
                    <TableCell align="right">
                      <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                        {puedeEditarSnippet && (
                          <Tooltip title="Renombrar / Editar categoría" TransitionComponent={Zoom}>
                            <IconButton size="small" color="primary" onClick={() => handleEditCategoriaClick(cat)}>
                              <EditIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                        {puedeEliminarSnippet && (
                          <Tooltip
                            title={
                              (cat.cantidad_snippets ?? 0) > 0
                                ? `En uso por ${cat.cantidad_snippets} snippet(s): reasigná o eliminá esos snippets antes de borrarla`
                                : "Eliminar categoría"
                            }
                            TransitionComponent={Zoom}
                          >
                            <span>
                              <IconButton
                                size="small"
                                color="error"
                                disabled={(cat.cantidad_snippets ?? 0) > 0}
                                onClick={() => handleDeleteCategoria(cat)}
                              >
                                <DeleteIcon fontSize="small" />
                              </IconButton>
                            </span>
                          </Tooltip>
                        )}
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))}
                {snippetCategorias.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={4} align="center" sx={{ py: 3, opacity: 0.7 }}>
                      No hay categorías registradas todavía.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setOpenCategoriasModal(false)}>Cerrar</Button>
        </DialogActions>
      </Dialog>

      {/* MODAL DE AYUDA CONTEXTUAL INTERACTIVO */}
      <HelpGuideModal
        open={openHelpGuide}
        onClose={() => setOpenHelpGuide(false)}
        title={activeHelp.title}
        subtitle={activeHelp.subtitle}
        icon={activeHelp.icon}
        data={activeHelp.data}
      />

      {/* MODAL DE AYUDA CONTEXTUAL PARA CATEGORÍAS DE SNIPPETS */}
      <HelpGuideModal
        open={openCategoriasHelp}
        onClose={() => setOpenCategoriasHelp(false)}
        title={AYUDA_CATEGORIAS_SNIPPETS.title}
        subtitle={AYUDA_CATEGORIAS_SNIPPETS.subtitle}
        icon={AYUDA_CATEGORIAS_SNIPPETS.icon}
        data={AYUDA_CATEGORIAS_SNIPPETS.data}
      />
    </Box>
  );
}
