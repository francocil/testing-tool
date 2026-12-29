// cod: frontend/src/pages/casos/CaseDetail.jsx

import React, {
  useCallback,
  useEffect,
  useRef,
  useState
} from "react";

import {
  Link as RouterLink,
  useNavigate,
  useParams
} from "react-router-dom";

import {
  Alert,
  Box,
  Breadcrumbs,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Collapse,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  Grid,
  IconButton,
  InputLabel,
  Link,
  MenuItem,
  Paper,
  Radio,
  RadioGroup,
  FormControlLabel,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  Tab,
  Tabs,
  TableRow,
  TextField,
  Tooltip,
  Typography,
  useTheme
} from "@mui/material";

import AttachFileIcon from "@mui/icons-material/AttachFile";
import PlayIcon from "@mui/icons-material/PlayArrow";
import RefreshIcon from "@mui/icons-material/Refresh";
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf";
import EnvironmentIcon from "@mui/icons-material/Dns";
import CheckIcon from "@mui/icons-material/Check";
import ErrorIcon from "@mui/icons-material/Error";
import ManualIcon from "@mui/icons-material/TouchApp";
import CloseIcon from "@mui/icons-material/Close";
import AddIcon from "@mui/icons-material/Add";
import VisibilityIcon from "@mui/icons-material/Visibility";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";
import ScheduleIcon from "@mui/icons-material/Schedule";
import ExploreIcon from "@mui/icons-material/Explore";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import FactCheckIcon from "@mui/icons-material/FactCheck";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import ContentPasteIcon from "@mui/icons-material/ContentPaste";
import DescriptionIcon from "@mui/icons-material/Description";
import TerminalIcon from "@mui/icons-material/Terminal";
import EditIcon from "@mui/icons-material/Edit";

import axiosClient from "../../api/axiosClient";
import { getModulosPorProyecto } from "../../api/modulos";

import StepList from "../../components/steps/StepList";
import StepForm from "../../components/steps/StepForm";
import CommentSection from "../../components/comments/CommentSection";
import CaseVersionDiff from "./components/CaseVersionDiff";
import HelpGuideModal from "../../components/HelpGuideModal";
import PerformanceComparatorModal from "../../components/casos/PerformanceComparatorModal";
import BotSwarmModal from "../../components/casos/BotSwarmModal";
import SpeedIcon from "@mui/icons-material/Speed";
import SmartToyIcon from "@mui/icons-material/SmartToy";
import RequestConsoleModal from "../../components/common/RequestConsoleModal";
import ImageAnnotatorModal from "../../components/common/ImageAnnotatorModal";
import usePermission from "/src/hooks/usePermission";
import {
  buildCurlCommand,
  copyTextToClipboard,
  hasNetworkRequest,
} from "../../utils/curlBuilder";

const AYUDA_CASO_DETALLE = {
  title: "Centro de Diseño y Ejecución del Caso de Prueba",
  subtitle: "Guía paso a paso para armar pruebas (Laravel, FastAPI/React/Angular, captura de variables), asserts y ejecuciones",
  icon: <FactCheckIcon color="primary" fontSize="large" />,
  data: {
    significado:
      "Esta pantalla centraliza todo el ciclo de vida de un Caso de Prueba. Un caso se compone de uno o varios PASOS ordenados (1, 2, 3...) que se ejecutan en secuencia. Cada paso puede hacer una llamada HTTP/API, una consulta SQL, un script Python o una verificación Manual. Además, un paso puede CAPTURAR datos de la respuesta del servidor (como un token CSRF, una cookie, un JWT o un ID creado) y guardarlos en variables {{nombre}} para que los pasos siguientes los reutilicen automáticamente, validando el resultado final con ASSERTS (reglas automáticas de éxito o error).",
    uso: [
      "1. CREAR CADA PASO ('+ Nuevo Paso'): Elegí la 'Naturaleza del Paso' (por ejemplo, 'Llamada API' para pruebas automáticas o 'Verificación Manual' para pruebas visuales). Completá 'Nombre del Paso', 'Orden de Ejecución' (1, 2, 3...) y 'Descripción u Objetivo QA'.",
      "2. COMPLETAR REQUEST (Headers y Body): En un paso API, seleccioná la API configurada y usá las pestañas internas: 'HEADERS HTTP' (cabeceras como Content-Type, Accept, Authorization, Cookie, X-CSRF-TOKEN), 'QUERY PARAMS' (parámetros de URL) y 'BODY RAW / JSON' (los datos que enviás, ej: email y password).",
      "3. CAPTURAR VARIABLES ('EXTRACCIÓN DE CONTEXTO'): Si un paso devuelve un dato que vas a necesitar en el paso siguiente (ej: token JWT, token CSRF, Cookie o ID), abrí la pestaña amarilla 'EXTRACCIÓN DE CONTEXTO', poné un nombre a la variable (ej: token_jwt) y la expresión para extraerlo (JSONPath como $.access_token, Header como set-cookie o RegEx sobre HTML). Luego en pasos posteriores solo escribís {{token_jwt}}.",
      "4. AGREGAR VALIDACIONES ('Validaciones Automáticas (Asserts)'): Al final del formulario del paso, hacé clic en '+ Nuevo Assert' o en el botón 'QA Snippets' para cargar plantillas listas (ej: Status Code 200, Laravel sin error 419, validar JSONPath, etc.). Si un assert no se cumple, el paso se marca como FALLIDO.",
      "5. SELECCIONAR PERFIL DE ENTORNO Y EJECUTAR: En la barra superior elegí el entorno (Desarrollo, Homologación, Producción) para inyectar {{base_url}} y variables globales, y presioná '▶️ Ejecutar Ahora'. Si hay pasos Manuales, el sistema pausa en 'PENDIENTE' para que cargues observación y captura (Ctrl+V o arrastrar).",
      "6. INSPECCIONAR, COPIAR cURL Y CONSOLA EN VIVO: Al desplegar un paso ejecutado podés ver el REQUEST ENVIADO, el RESPONSE RECIBIDO, usar 'Copiar cURL' o 'Abrir Consola' para probar ajustes en vivo, y generar el Reporte PDF forense para el desarrollador.",
      "7. PROGRAMAR EJECUCIÓN AUTOMÁTICA ('⏰ Programar Ejecución'): Configurá cada cuánto repetir el caso (Minutos, Horas, Días o Meses) y el Perfil de Entorno para que corra de forma desatendida."
    ],
    donde: [
      "Sistemas Web Laravel / PHP (Blade, Livewire, Fortify): Requieren 2 pasos para login porque primero hay que pedir la página GET /login para obtener el token CSRF y la cookie de sesión, y recién en el Paso 2 hacer POST /login.",
      "Sistemas API REST (FastAPI, Node, .NET + Frontend React / Angular): El login se resuelve en 1 paso POST que devuelve un token JWT en JSON, y los pasos siguientes lo envían en el header Authorization: Bearer {{token_jwt}}.",
      "Flujos Encadenados de Negocio: Podés encadenar N pasos (Login -> Crear registro -> Consultar por ID -> Editar -> Eliminar) pasando variables {{...}} de un paso al siguiente sin tocar nada a mano.",
      "Auditoría y Reporte PDF: Cada paso ejecutado guarda request, response, asserts evaluados y capturas anotadas para compartir directamente con Desarrollo."
    ],
    ejemplos: [
      {
        titulo: "EJEMPLO 1: Login en Sistema Web LARAVEL / PHP (Fortify / Blade)",
        categoria: "Laravel / PHP (2 Pasos)",
        desc: "En Laravel NO alcanza con un solo POST porque protege los formularios con CSRF y Cookie de sesión. Por eso se arma en 2 pasos (más un Paso 3 opcional para probar una pantalla interna).",
        valor:
`── PASO 1 (Orden 1): "Obtener CSRF y Cookie de Login" ──
• Naturaleza: Llamada API -> API: GET /login
• Headers / Body: Vacíos (solo pedimos la pantalla HTML de login).
• Pestaña [EXTRACCIÓN DE CONTEXTO] (acá capturamos los 2 datos clave):
    1) Variable: csrf_token
       Origen/Expresión: regex -> name="csrf-token" content="([^"]+)"
    2) Variable: session_cookie
       Origen/Expresión: header -> set-cookie
• Sección [Validaciones Automáticas (Asserts)] (podés usar botón "QA Snippets"):
    1) Tipo: status_code  | Operador: equals   | Valor: 200
    2) Tipo: body_contains| Operador: contains | Valor: name="csrf-token"   (Snippet: laravel_csrf_en_html)
    3) Tipo: header       | Expr: set-cookie   | Op: contains | Valor: XSRF-TOKEN= (Snippet: laravel_cookie_sesion)

── PASO 2 (Orden 2): "Enviar Credenciales POST /login" ──
• Naturaleza: Llamada API -> API: POST /login
• Pestaña [HEADERS HTTP] (usamos las variables capturadas en el Paso 1):
    - X-CSRF-TOKEN : {{csrf_token}}
    - Cookie       : {{session_cookie}}
    - Content-Type : application/json
    - Accept       : application/json
• Pestaña [BODY RAW / JSON]:
    {
      "email": "admin@sistema.gob.ar",
      "password": "TuPassword123!"
    }
• Pestaña [EXTRACCIÓN DE CONTEXTO] (opcional, si seguís navegando en Paso 3):
    - Variable: auth_cookie | Origen: header -> set-cookie
• Sección [Validaciones Automáticas (Asserts)]:
    1) Tipo: status_code  | Operador: equals       | Valor: 200
    2) Tipo: status_code  | Operador: not_equals   | Valor: 419            (Snippet: laravel_sin_error_csrf_419)
    3) Tipo: jsonpath     | Expr: $.two_factor     | Op: equals | Valor: false (Snippet: laravel_login_fortify_ok)
    4) Tipo: body_contains| Op: not_contains       | Valor: Illuminate\\   (Snippet: laravel_sin_excepcion_php)`
      },
      {
        titulo: "EJEMPLO 1B: Login en LARAVEL + FILAMENT / LIVEWIRE 3 (ej. SAG)",
        categoria: "Filament / Livewire 3",
        desc: "En Filament (/admin/login solo acepta GET), el login real se envía por POST a /livewire-XXXXXXXX/update con el header obligatorio X-Livewire: 1 y el wire:snapshot.",
        valor:
`── PASO 1 (Orden 1): "Obtener CSRF, Cookie y Snapshot" ──
• API: GET https://sistema.gob.ar/admin/login
• Pestaña [EXTRACCIÓN DE CONTEXTO] (3 reglas):
    1) csrf_token        <-  csrf-token
    2) session_cookie    <-  set-cookie
    3) livewire_snapshot <-  wire:snapshot  (el motor lo escapa automáticamente en JSON)
• Assert: status_code equals 200

── PASO 2 (Orden 2): "Autenticar vía Livewire Update" ──
• API: POST https://sistema.gob.ar/livewire-XXXXXXXX/update  (ver data-update-uri en HTML del Paso 1)
• Pestaña [HEADERS HTTP] (5 headers):
    - X-Livewire   : 1   (OBLIGATORIO, sin esto Livewire devuelve 404)
    - X-CSRF-TOKEN : {{csrf_token}}
    - Cookie       : {{session_cookie}}
    - Content-Type : application/json
    - Accept       : application/json
• Pestaña [BODY RAW / JSON] (sin comillas alrededor de {{livewire_snapshot}}):
    {
      "_token": "{{csrf_token}}",
      "components": [{
        "snapshot": {{livewire_snapshot}},
        "updates": { "data.email": "usuario@gob.ar", "data.password": "Clave123!" },
        "calls": [{ "path": "", "method": "authenticate", "params": [] }]
      }]
    }
• Asserts:
    1) status_code equals 200
    2) body_contains contains redirect

💡 CHECKLIST PARA CONSULTAR AL DESARROLLADOR (o ver en F12 → Red):
  1. ¿Framework? (REST JWT, Laravel Blade/Fortify, Filament/Livewire, Inertia, SSO)
  2. ¿URL y método exactos del POST en F12 → Network?
  3. ¿Headers obligatorios? (X-Livewire: 1, X-CSRF-TOKEN, Cookie, Authorization)
  4. ¿Formato del Body? (plano vs anidado, JSON vs Form-Data)
  5. ¿Qué indica éxito real? (200 + access_token, 200 + redirect, 302 + Location)
  6. ¿Hay Rate Limit, CAPTCHA o 2FA activo en el entorno de pruebas?`
      },
      {
        titulo: "EJEMPLO 2: Login en API REST (FastAPI + React / Angular con JWT)",
        categoria: "FastAPI + React/Angular",
        desc: "En aplicaciones modernas desacopladas (React/Angular consumiendo FastAPI), el backend no usa CSRF ni cookies HTML: se autentica en 1 paso POST y devuelve un token JWT.",
        valor:
`── PASO 1 (Orden 1): "Login API FastAPI y Captura de JWT" ──
• Naturaleza: Llamada API -> API: POST /api/v1/auth/login
• Pestaña [HEADERS HTTP]:
    - Content-Type : application/json
    - Accept       : application/json
• Pestaña [BODY RAW / JSON]:
    {
      "email": "tester@organismo.gob.ar",
      "password": "MiPasswordSeguro"
    }
• Pestaña [EXTRACCIÓN DE CONTEXTO] (guardamos el JWT para los pasos siguientes):
    - Variable: token_jwt
      Origen/Expresión: jsonpath -> $.access_token
• Sección [Validaciones Automáticas (Asserts)]:
    1) Tipo: status_code | Operador: equals     | Valor: 200          (Snippet: validar_login_correcto)
    2) Tipo: jsonpath    | Expr: $.access_token | Op: len_gt | Val: 20
    3) Tipo: jsonpath    | Expr: $.token_type   | Op: equals | Val: bearer

── PASO 2 (Orden 2): "Consultar Perfil Autenticado (/me)" ──
• Naturaleza: Llamada API -> API: GET /api/v1/usuarios/me
• Pestaña [HEADERS HTTP] (inyectamos el token capturado en el Paso 1):
    - Authorization : Bearer {{token_jwt}}
    - Accept        : application/json
• Sección [Validaciones Automáticas (Asserts)]:
    1) Tipo: status_code | Operador: equals | Valor: 200
    2) Tipo: jsonpath    | Expr: $.email    | Op: equals | Valor: tester@organismo.gob.ar
    3) Tipo: jsonpath    | Expr: $.activo   | Op: equals | Valor: true`
      },
      {
        titulo: "EJEMPLO 3: Flujo Completo con Captura y Encadenamiento de Variables",
        categoria: "Captura de Variables {{...}}",
        desc: "Cómo encadenar 3 pasos reales: 1) Login -> captura token, 2) Crear un recurso -> captura su ID y código generado, 3) Consultar ese recurso recién creado usando las variables capturadas.",
        valor:
`── PASO 1 (Orden 1): "Autenticación" ──
• API: POST /api/v1/auth/login  (Body con email y password)
• [EXTRACCIÓN DE CONTEXTO]:
    - Variable: token_jwt   <-  $.access_token
• [Asserts]:
    - status_code equals 200

── PASO 2 (Orden 2): "Crear Nuevo Trámite" ──
• API: POST /api/v1/tramites
• [HEADERS HTTP]:
    - Authorization : Bearer {{token_jwt}}
    - Content-Type  : application/json
• [BODY RAW / JSON]:
    {
      "asunto": "Prueba QA automática",
      "reparticion_id": 5
    }
• [EXTRACCIÓN DE CONTEXTO] (capturamos lo que el servidor acaba de crear):
    1) Variable: tramite_id     <-  $.id
    2) Variable: tramite_codigo <-  $.codigo
• [Asserts]:
    1) status_code equals 201
    2) jsonpath $.id gt 0

── PASO 3 (Orden 3): "Verificar que el Trámite Existe y Coincide" ──
• API: GET /api/v1/tramites/{{tramite_id}}   <-- Usa el ID del Paso 2 en la URL
• [HEADERS HTTP]:
    - Authorization : Bearer {{token_jwt}}   <-- Usa el token del Paso 1
• [Asserts]:
    1) status_code equals 200
    2) jsonpath $.id     equals {{tramite_id}}
    3) jsonpath $.codigo equals {{tramite_codigo}}

💡 REGLA DE ORO: Todo lo que guardes en [EXTRACCIÓN DE CONTEXTO] con nombre "mi_var"
   se puede usar en CUALQUIER paso posterior escribiendo {{mi_var}} en URL, Headers, Body o Asserts.`
      },
      {
        titulo: "EJEMPLO 4: Pruebas de Rendimiento HTTP (SLA y Modo Benchmark P95)",
        categoria: "Performance HTTP",
        desc: "Dos formas de medir rendimiento sin scripts: validar SLA en una llamada única o lanzar N peticiones concurrentes para obtener Min, Promedio, P50, P95, Máx y RPS.",
        valor:
`── MODO A: SLA en Llamada Simple (Iteraciones = 1) ──
• Paso API normal + Assert:
    Tipo: response_time_ms | Métrica: (vacío) | Operador: less_than | Valor: 500

── MODO B: Benchmark de Carga (ej. Búsqueda Incremental 30 req x 5 hilos) ──
• Paso API -> sección "Modo Benchmark / Prueba de Carga HTTP":
    Iteraciones: 30  |  Concurrencia: 5
• Asserts automáticos:
    1) Tipo: response_time_ms | Métrica: p95        | less_than | 800
    2) Tipo: response_time_ms | Métrica: max        | less_than | 1500
    3) Tipo: response_time_ms | Métrica: error_rate | equals    | 0
• El Reporte PDF incluirá la tabla con Min, Promedio, P50, P95, Máx, RPS y % Error.`
      },
      {
        titulo: "EJEMPLO 5: Auditoría SQL en PostgreSQL (EXPLAIN ANALYZE y Conexiones)",
        categoria: "Performance SQL",
        desc: "Detecta automáticamente Sequential Scan y tiempo real de ejecución en consultas ILIKE/paginación, o controla conexiones activas en PostgreSQL.",
        valor:
`── USO A: Detectar Sequential Scan con EXPLAIN ANALYZE ──
• Naturaleza: Consulta / Comando SQL BD
• Activar switch: "Activar Asistente EXPLAIN ANALYZE (PostgreSQL)"
• SQL: SELECT id, apellido_nombre FROM agente WHERE apellido_nombre ILIKE '%gomez%' LIMIT 25
• Asserts:
    1) Tipo: jsonpath         | Expr: $.explain_analyze.has_seq_scan | equals    | false
    2) Tipo: response_time_ms | Métrica: sql                         | less_than | 200

── USO B: Controlar Volumen o Conexiones Activas de PostgreSQL ──
• SQL: SELECT count(*) AS activas FROM pg_stat_activity WHERE state = 'active'
• Assert:
    Tipo: sql_equals | Expr: activas | less_than | 50`
      },
      {
        titulo: "EJEMPLO 6: Automatización de UI Real con Playwright (Debounce, Consistencia y Login)",
        categoria: "UI Playwright",
        desc: "Ejecuta Chromium real en segundo plano para contar peticiones HTTP de búsqueda incremental, detectar race conditions en tabla y sacar captura automática para el PDF.",
        valor:
`── USO A: Validación B (Debounce en Búsqueda Incremental Filament/Livewire) ──
• Naturaleza: Navegador / UI Real (Playwright)
• URL Inicial: https://sag.mecontuc.gob.ar/admin/agentes | Filtro Red: /livewire
• Acciones UI:
    1) wait_selector -> input[type='search']
    2) reset_network_counter
    3) type          -> input[type='search'] | Valor: administrac | Delay: 40 ms
    4) wait_ms       -> 1000
• Asserts:
    1) jsonpath $.ui_metrics.network_requests_count lte 3
    2) jsonpath $.ui_metrics.network_errors equals 0

── USO B: Validación D (Race Condition — término 1 reemplazado por término 2) ──
• Acciones UI:
    type('perez', 30ms) -> clear -> type('gomez', 30ms) -> wait_ms(1200) -> assert_text('table tbody', 'gomez')

── USO C: Login Visual Completo en cualquier sistema web ──
• Acciones UI: fill(email) -> fill(password) -> click(submit) -> wait_ms(1500) -> assert_text('body', 'Panel')`
      },
      {
        titulo: "EJEMPLO 7: Telemetría (CPU/RAM/PG) y Comparador Multi-Escenario (Línea Base vs Optimizado)",
        categoria: "Etapa 3 — Telemetría",
        desc: "Cada ejecución guarda automáticamente CPU %, RAM % y conexiones PostgreSQL. Desde el botón 'Comparador Rendimiento' podés contrastar Línea Base vs Optimizado y ver la curva 1k → 1M.",
        valor:
`1) En Perfiles de Entorno definí la variable 'escenario' (ej: "E01 - 1.000 reg", "E06 - 1.000.000 reg").
2) Ejecutá el caso para cada volumen y luego optimizá (ej: índice pg_trgm + debounce).
3) Presioná 'Comparador Rendimiento' en esta barra superior para comparar:
   • Delta % de Promedio, P95, Peticiones HTTP y CPU Máxima
   • Gráfico de barras comparativo Multi-Escenario
   • Tabla completa con SQL ms, Seq Scan / Index OK y Conexiones PostgreSQL`
      },
      {
        titulo: "Cómo llenar un Paso Manual con Evidencia Visual",
        categoria: "Paso Manual",
        valor: "Naturaleza: Verificación Manual | Nombre: Verificar cartel de confirmación\nDetalle Adicional: El modal debe mostrar el código de trámite generado.\nAl ejecutar -> Observación: 'Se visualiza código #4592 correctamente' + Captura PNG pegada (Ctrl+V o arrastrar) + Anotar Imagen -> Botón EXITOSO.",
        desc: "La observación y la captura anotada quedan visibles en la tabla de ejecución y embebidas en el PDF."
      },
      {
        titulo: "Cómo llenar la Programación Recurrente (Scheduler)",
        categoria: "Scheduler",
        valor: "Valor del intervalo: 30 | Unidad: Minutos | Estado: Activo | Perfil de Entorno: Homologación",
        desc: "El worker de fondo ejecutará el caso cada 30 minutos de forma desatendida y actualizará el historial."
      }
    ]
  }
};


const API_BASE_URL = (
  import.meta.env.VITE_API_URL ||
  "http://localhost:8000/api/v1"
).replace(/\/api\/v1\/?$/, "");


const ALLOWED_IMAGE_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp"
];


const MAX_IMAGE_SIZE_BYTES =
  10 * 1024 * 1024;


const prettyJson = (value) => {
  if (!value) {
    return "";
  }

  if (typeof value === "string") {
    try {
      return JSON.stringify(
        JSON.parse(value),
        null,
        2
      );
    } catch {
      return value;
    }
  }

  try {
    return JSON.stringify(
      value,
      null,
      2
    );
  } catch {
    return String(value);
  }
};



function CollapsibleDetallePaso({ texto, tipoResultado, isDark }) {
  const [abierto, setAbierto] = useState(false);
  const [copiado, setCopiado] = useState(false);

  if (!texto) return null;

  const isError = tipoResultado === "manual_error" || tipoResultado === "error";
  const trimmed = texto.trim();
  const isHtml = trimmed.startsWith("<!DOCTYPE") || trimmed.startsWith("<html") || (trimmed.startsWith("<") && trimmed.includes("</"));
  const isChecklist = texto.includes(" | ") && texto.toLowerCase().includes("paso:");

  // Determinamos el título según la naturaleza del contenido
  let titulo = "💬 Comentario del Operador";
  if (isHtml) {
    const kb = (texto.length / 1024).toFixed(1);
    titulo = `🌐 Respuesta HTML / Servidor (${kb} KB)`;
  } else if (isChecklist) {
    const cant = texto.split(" | ").length;
    titulo = `📋 Checklist de Verificación (${cant} pasos)`;
  } else if (texto.length > 120) {
    titulo = `💬 Comentario del Operador (${texto.length} caracteres)`;
  }

  const handleCopiar = (e) => {
    e.stopPropagation();
    navigator.clipboard.writeText(texto);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  };

  return (
    <Box
      sx={{
        mt: 0.75,
        borderRadius: 1.5,
        overflow: "hidden",
        border: "1px solid",
        borderColor: isDark
          ? (isError ? "rgba(244, 67, 54, 0.4)" : "rgba(255, 255, 255, 0.12)")
          : (isError ? "rgba(211, 47, 47, 0.3)" : "rgba(0, 92, 162, 0.25)"),
        bgcolor: isDark
          ? (isError ? "rgba(244, 67, 54, 0.08)" : "rgba(255, 255, 255, 0.04)")
          : (isError ? "rgba(211, 47, 47, 0.05)" : "rgba(0, 92, 162, 0.04)"),
      }}
      onClick={(e) => e.stopPropagation()}
    >
      {/* BARRA DE ENCABEZADO / TOGGLE (COLAPSADO POR DEFECTO) */}
      <Box
        onClick={() => setAbierto(!abierto)}
        sx={{
          p: 0.75,
          px: 1.25,
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          userSelect: "none",
          transition: "background-color 0.15s ease",
          "&:hover": {
            bgcolor: isDark
              ? "rgba(255, 255, 255, 0.08)"
              : (isError ? "rgba(211, 47, 47, 0.1)" : "rgba(0, 92, 162, 0.1)"),
          }
        }}
      >
        <Stack direction="row" spacing={1} alignItems="center" sx={{ minWidth: 0, overflow: "hidden" }}>
          <Typography
            variant="caption"
            sx={{
              fontWeight: 700,
              color: isError ? "error.main" : (isDark ? "#84CFED" : "#005CA2"),
              whiteSpace: "nowrap",
              fontSize: "0.78rem"
            }}
          >
            {titulo}
          </Typography>
          {!abierto && (
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{
                fontSize: "0.72rem",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                opacity: 0.75
              }}
            >
              — Click para desplegar
            </Typography>
          )}
        </Stack>

        <Stack direction="row" spacing={0.5} alignItems="center">
          <Button
            size="small"
            variant="text"
            endIcon={abierto ? <ExpandLessIcon fontSize="small" /> : <ExpandMoreIcon fontSize="small" />}
            sx={{
              py: 0.1,
              px: 0.8,
              minWidth: "auto",
              fontSize: "0.72rem",
              textTransform: "none",
              fontWeight: 600,
              color: isError ? "error.main" : "primary.main"
            }}
          >
            {abierto ? "Ocultar" : "Ver detalle"}
          </Button>
        </Stack>
      </Box>

      {/* CONTENIDO DESPLEGABLE CON SCROLLBAR */}
      <Collapse in={abierto} timeout="auto" unmountOnExit>
        <Divider sx={{ opacity: 0.5 }} />
        <Box sx={{ p: 1.25 }}>
          <Stack direction="row" justifyContent="flex-end" spacing={1} sx={{ mb: 0.75 }}>
            <Button
              size="small"
              variant="outlined"
              startIcon={<ContentCopyIcon sx={{ fontSize: "0.85rem" }} />}
              onClick={handleCopiar}
              sx={{
                py: 0.2,
                px: 1,
                fontSize: "0.7rem",
                textTransform: "none",
                borderRadius: 1
              }}
            >
              {copiado ? "¡Copiado!" : "Copiar"}
            </Button>
            <Button
              size="small"
              variant="outlined"
              startIcon={<ExpandLessIcon sx={{ fontSize: "0.85rem" }} />}
              onClick={() => setAbierto(false)}
              sx={{
                py: 0.2,
                px: 1,
                fontSize: "0.7rem",
                textTransform: "none",
                borderRadius: 1
              }}
            >
              Colapsar
            </Button>
          </Stack>

          {isChecklist ? (
            <Stack spacing={0.3} sx={{ maxHeight: "280px", overflowY: "auto" }}>
              {texto.split(" | ").map((p, idx) => {
                const item = p.trim();
                const esPaso = item.toLowerCase().startsWith("paso:");
                const esNo = item.toUpperCase().includes("NO");
                return (
                  <Typography
                    key={idx}
                    variant="caption"
                    sx={{
                      fontWeight: esPaso ? 700 : 500,
                      color: esPaso
                        ? esNo
                          ? "error.main"
                          : "success.main"
                        : "text.primary",
                      display: "block",
                    }}
                  >
                    {esPaso ? item : `- ${item.replace(/^- /, "")}`}
                  </Typography>
                );
              })}
            </Stack>
          ) : isHtml ? (
            <Box
              sx={{
                p: 1.25,
                borderRadius: 1,
                bgcolor: isDark ? "#121212" : "#f8fafc",
                border: isDark ? "1px solid rgba(255,255,255,0.08)" : "1px solid rgba(0,0,0,0.08)",
                maxHeight: "300px",
                overflow: "auto"
              }}
            >
              <pre
                style={{
                  margin: 0,
                  fontSize: "0.75rem",
                  fontFamily: "monospace",
                  color: isDark ? "#ce9178" : "#881337",
                  whiteSpace: "pre-wrap",
                  wordBreak: "break-all"
                }}
              >
                {texto}
              </pre>
            </Box>
          ) : (
            <Box sx={{ maxHeight: "280px", overflowY: "auto" }}>
              <Typography
                variant="caption"
                sx={{
                  display: "block",
                  wordBreak: "break-word",
                  whiteSpace: "pre-wrap",
                  color: "text.primary",
                  lineHeight: 1.6
                }}
              >
                {texto}
              </Typography>
            </Box>
          )}
        </Box>
      </Collapse>
    </Box>
  );
}

export default function CaseDetail() {
  const theme = useTheme();

  const isDark =
    theme.palette.mode === "dark";

  const {
    id: proyectoId,
    moduloId,
    casoId: casoIdParam,
    id: rawId
  } = useParams();

  const casoId =
    casoIdParam || rawId;

  const navigate =
    useNavigate();


  // ============================================================
  // ESTADOS PRINCIPALES
  // ============================================================

  const [
    caso,
    setCaso
  ] = useState(null);

  const { can } = usePermission();

  const pId = (moduloId ? proyectoId : null) || caso?.proyecto_id || caso?.modulo?.proyecto_id || proyectoId;
  const mId = moduloId || caso?.modulo_id;
  const cId = casoId || caso?.id;

  const [
    pasos,
    setPasos
  ] = useState([]);

  const [
    loading,
    setLoading
  ] = useState(true);

  const [
    errorMsg,
    setErrorMsg
  ] = useState("");

  const [
    successMsg,
    setSuccessMsg
  ] = useState("");


  // ============================================================
  // ENTORNOS
  // ============================================================

  const [
    entornos,
    setEntornos
  ] = useState([]);

  const [
    entornoSeleccionado,
    setEntornoSeleccionado
  ] = useState("");


  // ============================================================
  // EJECUCIONES
  // ============================================================

  const [
    ejecuciones,
    setEjecuciones
  ] = useState([]);

  const [pageEjecuciones, setPageEjecuciones] = useState(0);
  const [rowsPerPageEjecuciones, setRowsPerPageEjecuciones] = useState(10);

  const [
    ejecucionSeleccionada,
    setEjecucionSeleccionada
  ] = useState(null);

  const [
    pasosEjecucion,
    setPasosEjecucion
  ] = useState([]);

  const [
    pasoEjecucionSeleccionado,
    setPasoEjecucionSeleccionado
  ] = useState(null);

  const [
    ejecutando,
    setEjecutando
  ] = useState(false);


  // ============================================================
  // RESOLUCIÓN MANUAL
  // TASK 189
  // ============================================================

  const [
    openManualModal,
    setOpenManualModal
  ] = useState(false);

  const [
    pasoManualActual,
    setPasoManualActual
  ] = useState(null);

  const [
    observacionesManual,
    setObservacionesManual
  ] = useState("");

  const [
    datoPruebaManual,
    setDatoPruebaManual
  ] = useState("");

  const [
    resultadoEsperadoManual,
    setResultadoEsperadoManual
  ] = useState("");

  const [
    pasoManualAprobado,
    setPasoManualAprobado
  ] = useState("SI");

  const [
    imagenManualFile,
    setImagenManualFile
  ] = useState(null);

  const [
    imagenPreviewUrl,
    setImagenPreviewUrl
  ] = useState("");

  const [
    guardandoManual,
    setGuardandoManual
  ] = useState(false);


  // ============================================================
  // PREVIEW GENERAL DE IMAGEN
  // ============================================================

  const [
    previewImagenModalOpen,
    setPreviewImagenModalOpen
  ] = useState(false);

  const [
    previewImagenSrc,
    setPreviewImagenSrc
  ] = useState("");


  // ============================================================
  // STEP FORM
  // ============================================================

  const [
    openStepForm,
    setOpenStepForm
  ] = useState(false);

  const [
    editingStep,
    setEditingStep
  ] = useState(null);


  // ============================================================
  // SCHEDULER
  // ============================================================

  const [
    openSchedulerModal,
    setOpenSchedulerModal
  ] = useState(false);

  // ============================================================
  // CLONAR CASO
  // ============================================================
  const [cloneModalOpen, setCloneModalOpen] = useState(false);
  const [openCasoDescModal, setOpenCasoDescModal] = useState(false);
  const [consoleModalOpen, setConsoleModalOpen] = useState(false);
  const [curlCopied, setCurlCopied] = useState(false);

  const handleEliminarEjecucion = async (ejecucionId, event) => {
    if (event) event.stopPropagation();
    if (!can("ejecucion_eliminar")) return;
    if (
      !window.confirm(
        `¿Estás seguro de eliminar la ejecución #${ejecucionId}? Esta acción eliminará sus pasos y evidencias asociadas.`
      )
    ) {
      return;
    }
    try {
      await axiosClient.delete(`/ejecuciones/${ejecucionId}`);
      if (ejecucionSeleccionada?.id === ejecucionId) {
        setEjecucionSeleccionada(null);
        setPasosEjecucion([]);
      }
      setSuccessMsg(`Ejecución #${ejecucionId} eliminada correctamente.`);
      await cargarEjecuciones();
    } catch (err) {
      console.error("Error eliminando ejecución:", err);
      setErrorMsg(
        err.response?.data?.detail || "No se pudo eliminar la ejecución."
      );
    }
  };
  const [nuevoNombreClon, setNuevoNombreClon] = useState("");
  const [modulosProyecto, setModulosProyecto] = useState([]);
  const [moduloDestinoId, setModuloDestinoId] = useState("");
  const [loadingModulos, setLoadingModulos] = useState(false);
  const [cloningLoading, setCloningLoading] = useState(false);
  const [cloneError, setCloneError] = useState("");
  const [cloneSuccessMsg, setCloneSuccessMsg] = useState("");

  const handleOpenCloneModal = async () => {
    const currentModId = Number(mId || caso?.modulo_id || 0);
    const currentProjId = Number(pId || caso?.proyecto_id || 0);
    setNuevoNombreClon(caso?.nombre ? `${caso.nombre} (Copia)` : "");
    setModuloDestinoId(currentModId || "");
    setCloneError("");
    setCloneSuccessMsg("");
    setCloneModalOpen(true);

    if (currentProjId) {
      try {
        setLoadingModulos(true);
        const mods = await getModulosPorProyecto(currentProjId);
        setModulosProyecto(Array.isArray(mods) ? mods : []);
      } catch (err) {
        console.error("Error cargando módulos del proyecto:", err);
        setModulosProyecto([]);
      } finally {
        setLoadingModulos(false);
      }
    }
  };

  const handleConfirmClone = async () => {
    const trimmed = nuevoNombreClon.trim();
    const currentModId = Number(mId || caso?.modulo_id || 0);
    const targetModuloId = Number(moduloDestinoId) || currentModId;
    if (!trimmed) {
      setCloneError("El nombre del nuevo caso es obligatorio.");
      return;
    }
    if (
      targetModuloId === currentModId &&
      trimmed.toLowerCase() === (caso?.nombre || "").toLowerCase()
    ) {
      setCloneError("Debes especificar un nombre diferente al caso original en el mismo módulo.");
      return;
    }
    try {
      setCloningLoading(true);
      setCloneError("");
      const res = await axiosClient.post(`/casos-prueba/${cId}/clonar`, {
        nombre: trimmed,
        modulo_id: targetModuloId || undefined,
      });
      const modDest = modulosProyecto.find((m) => Number(m.id) === targetModuloId);
      setCloneSuccessMsg(
        targetModuloId !== currentModId
          ? `¡Caso "${res.data.nombre}" clonado en "${modDest?.nombre || `Módulo #${targetModuloId}`}"! Redirigiendo...`
          : `¡Caso "${res.data.nombre}" clonado exitosamente con todos sus pasos! Redirigiendo...`
      );
      setTimeout(() => {
        setCloneModalOpen(false);
        navigate(`/proyectos/${pId || (caso ? caso.proyecto_id : "")}/modulos/${targetModuloId || mId || (caso ? caso.modulo_id : "")}/casos/${res.data.id}`);
      }, 1200);
    } catch (err) {
      const msg = err.response?.data?.detail || "Error al clonar el caso de prueba.";
      setCloneError(msg);
    } finally {
      setCloningLoading(false);
    }
  };

  const [
    schedulerConfig,
    setSchedulerConfig
  ] = useState({
    intervalo_valor: 1,
    intervalo_unidad: "minutos",
    activo: true
  });

  const [
    schedulerJob,
    setSchedulerJob
  ] = useState(null);

  const [
    guardandoScheduler,
    setGuardandoScheduler
  ] = useState(false);

  const [
    openHelpGuide,
    setOpenHelpGuide
  ] = useState(false);

  const [
    openPerfComparator,
    setOpenPerfComparator
  ] = useState(false);

  const [
    openBotSwarm,
    setOpenBotSwarm
  ] = useState(false);

  const [
    vistaSeccion,
    setVistaSeccion
  ] = useState("todo");


  // ============================================================
  // LIMPIEZA DE OBJECT URL
  // ============================================================

  useEffect(() => {
    return () => {
      if (imagenPreviewUrl) {
        URL.revokeObjectURL(
          imagenPreviewUrl
        );
      }
    };
  }, [imagenPreviewUrl]);


  // ============================================================
  // CARGAR CASO
  // ============================================================

  const cargarCaso =
    useCallback(async () => {
      if (!casoId) {
        return;
      }

      try {
        const response =
          await axiosClient.get(
            `/casos-prueba/${casoId}`
          );

        setCaso(
          response.data
        );
      } catch (error) {
        console.error(
          "Error al cargar detalle del caso:",
          error
        );

        setErrorMsg(
          "No se pudo cargar la información del Caso de Prueba. " +
          "Verifique si el ID existe."
        );
      }
    }, [casoId]);


  // ============================================================
  // CARGAR PASOS DEL CASO
  // ============================================================

  const cargarPasosCaso =
    useCallback(async () => {
      if (!casoId) {
        return;
      }

      try {
        const response =
          await axiosClient.get(
            `/pasos/?caso_id=${casoId}`
          );

        const responseData =
          Array.isArray(response.data)
            ? response.data
            : [];

        const pasosOrdenados =
          [...responseData].sort(
            (a, b) =>
              (a.orden || 0) -
              (b.orden || 0)
          );

        setPasos(
          pasosOrdenados
        );
      } catch (error) {
        console.error(
          "Error al cargar pasos del caso:",
          error
        );
      }
    }, [casoId]);


  // ============================================================
  // CARGAR ENTORNOS
  // ============================================================

  const cargarEntornos =
    useCallback(async () => {
      try {
        const response =
          await axiosClient.get(
            "/entornos/",
            { params: proyectoId ? { proyecto_id: proyectoId } : {} }
          );

        const responseData =
          Array.isArray(response.data)
            ? response.data
            : [];

        setEntornos(
          responseData
        );

        const pIdNum = proyectoId ? Number(proyectoId) : null;
        const entornoDefault =
          (pIdNum && responseData.find((e) => Number(e.proyecto_id) === pIdNum && e.es_default)) ||
          (pIdNum && responseData.find((e) => Number(e.proyecto_id) === pIdNum)) ||
          responseData.find((e) => e.es_default) ||
          responseData[0];

        if (entornoDefault) {
          setEntornoSeleccionado(
            entornoDefault.id
          );
        }
      } catch (error) {
        console.error(
          "Error al cargar entornos:",
          error
        );
      }
    }, [proyectoId]);


  // ============================================================
  // CARGAR EJECUCIONES
  // ============================================================

  const cargarEjecuciones =
    useCallback(async () => {
      if (!casoId) {
        return [];
      }

      try {
        const response =
          await axiosClient.get(
            `/ejecuciones/by-caso/${casoId}`
          );

        const responseData =
          Array.isArray(response.data)
            ? response.data
            : [];

        setEjecuciones(
          responseData
        );

        return responseData;
      } catch (error) {
        console.error(
          "Error al cargar ejecuciones del caso:",
          error
        );

        return [];
      }
    }, [casoId]);


  // ============================================================
  // CARGAR DETALLE DE EJECUCIÓN
  // ============================================================

  const cargarDetalleEjecucion =
    useCallback(
      async (ejecucionId, preferredPasoEjecId = null) => {
        if (!ejecucionId) {
          return;
        }

        try {
          const [
            responseEjecucion,
            responsePasos
          ] = await Promise.all([
            axiosClient.get(
              `/ejecuciones/${ejecucionId}`
            ),

            axiosClient.get(
              `/ejecuciones-pasos/ejecucion/${ejecucionId}`
            )
          ]);

          setEjecucionSeleccionada(
            responseEjecucion.data
          );

          const pasosData =
            Array.isArray(
              responsePasos.data
            )
              ? responsePasos.data
              : [];

          setPasosEjecucion(
            pasosData
          );

          setPasoEjecucionSeleccionado((prev) => {
            if (pasosData.length === 0) {
              return null;
            }
            const targetId = preferredPasoEjecId || prev?.id;
            if (targetId) {
              const encontrado = pasosData.find((p) => p.id === targetId);
              if (encontrado) {
                return encontrado;
              }
            }
            return pasosData[0];
          });

          setPasoManualActual((prev) => {
            if (!prev?.id) {
              return prev;
            }
            return pasosData.find((p) => p.id === prev.id) || prev;
          });
        } catch (error) {
          console.error(
            "Error al cargar detalle de la ejecución:",
            error
          );

          setErrorMsg(
            error.response?.data?.detail ||
            "No se pudo cargar el detalle de la ejecución."
          );
        }
      },
      []
    );


  // ============================================================
  // CARGAR SCHEDULER
  //
  // Se mantienen las rutas que ya tienes en tu proyecto.
  // ============================================================

  const cargarSchedulerJob =
    useCallback(async () => {
      if (!casoId) {
        return;
      }

      try {
        const response =
          await axiosClient.get(
            `/scheduler/by-caso/${casoId}`
          );

        if (response.data) {
          setSchedulerJob(
            response.data
          );

          setSchedulerConfig({
            intervalo_valor:
              response.data
                .intervalo_valor ||
              1,

            intervalo_unidad:
              response.data
                .intervalo_unidad ||
              "minutos",

            activo:
              response.data
                .activo ??
              true
          });
        } else {
          setSchedulerJob(null);
        }
      } catch (error) {
        console.warn(
          "Sin trabajo scheduler asociado:",
          error
        );
      }
    }, [casoId]);


  // ============================================================
  // INICIALIZACIÓN
  // ============================================================

  useEffect(() => {
    let componentMounted =
      true;

    const inicializar =
      async () => {
        setLoading(true);

        try {
          await Promise.all([
            cargarCaso(),
            cargarPasosCaso(),
            cargarEntornos(),
            cargarSchedulerJob()
          ]);

          const ejecucionesData =
            await cargarEjecuciones();

          if (
            ejecucionesData.length > 0
          ) {
            await cargarDetalleEjecucion(
              ejecucionesData[0].id
            );
          }
        } catch (error) {
          console.error(
            "Error al inicializar la pantalla:",
            error
          );
        } finally {
          if (componentMounted) {
            setLoading(false);
          }
        }
      };

    inicializar();

    return () => {
      componentMounted =
        false;
    };
  }, [
    cargarCaso,
    cargarPasosCaso,
    cargarEntornos,
    cargarSchedulerJob,
    cargarEjecuciones,
    cargarDetalleEjecucion
  ]);

  useEffect(() => {
    if (!schedulerJob?.activo) {
      return undefined;
    }

    const timer = setInterval(async () => {
      await cargarSchedulerJob();
      const lista = await cargarEjecuciones();
      if (lista.length > 0 && (!ejecucionSeleccionada || lista[0].id !== ejecucionSeleccionada.id)) {
        await cargarDetalleEjecucion(lista[0].id);
      }
    }, 10000);

    return () => clearInterval(timer);
  }, [
    schedulerJob?.activo,
    cargarSchedulerJob,
    cargarEjecuciones,
    cargarDetalleEjecucion,
    ejecucionSeleccionada
  ]);


  // ============================================================
  // LIMPIAR MODAL MANUAL
  //
  // Esta función puede ejecutarse después de guardar aunque
  // guardandoManual todavía sea true.
  // ============================================================

  const limpiarManualModal =
    () => {
      if (imagenPreviewUrl) {
        URL.revokeObjectURL(
          imagenPreviewUrl
        );
      }

      setImagenManualFile(
        null
      );

      setImagenPreviewUrl(
        ""
      );

      setObservacionesManual("");
      setDatoPruebaManual("");
      setResultadoEsperadoManual("");
      setPasoManualAprobado("SI");

      setPasoManualActual(
        null
      );

      setOpenManualModal(
        false
      );
    };


  // ============================================================
  // CERRAR MODAL SOLICITADO POR EL USUARIO
  // ============================================================

  const handleCerrarManualModal =
    () => {
      if (guardandoManual) {
        return;
      }

      limpiarManualModal();
    };


  // ============================================================
  // ABRIR MODAL MANUAL
  // ============================================================

  const handleAbrirManualModal =
    (paso) => {
      if (!paso) {
        return;
      }

      const valorActual =
        paso.valor_obtenido ||
        "";

      const observacionActual =
        valorActual.includes(
          "[EVIDENCIA_IMAGEN]"
        )
          ? valorActual
              .split(
                "[EVIDENCIA_IMAGEN]"
              )[0]
              .trim()
          : valorActual;

      if (imagenPreviewUrl) {
        URL.revokeObjectURL(
          imagenPreviewUrl
        );
      }

      setPasoManualActual(
        paso
      );

      let dp = "";
      let re = "";
      let obs = "";
      let pa = (paso.tipo_resultado === "manual_error" || paso.resultado === "error") ? "NO" : "SI";

      if (observacionActual) {
        const segmentos = observacionActual.split(/\s*\|\s*/).filter(Boolean);
        let matchedAny = false;
        segmentos.forEach((seg) => {
          const s = seg.trim();
          if (/^Dato de prueba:/i.test(s)) {
            dp = s.replace(/^Dato de prueba:\s*/i, "").trim();
            matchedAny = true;
          } else if (/^Resultado esperado:/i.test(s)) {
            re = s.replace(/^Resultado esperado:\s*/i, "").trim();
            matchedAny = true;
          } else if (/^Resultado obtenido:/i.test(s)) {
            obs = s.replace(/^Resultado obtenido:\s*/i, "").trim();
            matchedAny = true;
          } else if (/^Observaci(?:ó|o)n(?:es)?:/i.test(s)) {
            obs = s.replace(/^Observaci(?:ó|o)n(?:es)?:\s*/i, "").trim();
            matchedAny = true;
          } else if (/^Paso:\s*(SI|NO)/i.test(s)) {
            const m = s.match(/^Paso:\s*(SI|NO)/i);
            if (m) pa = m[1].toUpperCase().trim();
            matchedAny = true;
          }
        });
        if (!matchedAny) {
          obs = observacionActual;
        }
      }

      setDatoPruebaManual(dp);
      setResultadoEsperadoManual(re);
      setPasoManualAprobado(pa);
      setObservacionesManual(obs);

      setImagenManualFile(
        null
      );

      setImagenPreviewUrl(
        ""
      );

      setOpenManualModal(
        true
      );
    };


  // ============================================================
  // SELECCIONAR IMAGEN
  // TASK 189
  // ============================================================

  const handleImageFileChange =
    (event) => {
      const inputElement =
        event.target;

      const file =
        inputElement.files?.[0];

      if (!file) {
        return;
      }

      setErrorMsg("");

      if (
        !ALLOWED_IMAGE_TYPES.includes(
          file.type
        )
      ) {
        setErrorMsg(
          "Solo se permiten imágenes PNG, JPEG o WebP."
        );

        inputElement.value =
          "";

        return;
      }

      if (
        file.size >
        MAX_IMAGE_SIZE_BYTES
      ) {
        setErrorMsg(
          "La imagen supera el tamaño máximo permitido de 10 MB."
        );

        inputElement.value =
          "";

        return;
      }

      if (imagenPreviewUrl) {
        URL.revokeObjectURL(
          imagenPreviewUrl
        );
      }

      const nextPreviewUrl =
        URL.createObjectURL(
          file
        );

      setImagenManualFile(
        file
      );

      setImagenPreviewUrl(
        nextPreviewUrl
      );

      /*
       * Permite seleccionar otra vez el mismo archivo después
       * de eliminarlo.
       */
      inputElement.value =
        "";
    };


  // ============================================================
  // ELIMINAR IMAGEN SELECCIONADA
  // ============================================================

  const handleRemoveImagenManual =
    () => {
      if (imagenPreviewUrl) {
        URL.revokeObjectURL(
          imagenPreviewUrl
        );
      }

      setImagenManualFile(
        null
      );

      setImagenPreviewUrl(
        ""
      );
    };

  const sanitizePasoNombre = (nombre) => {
    if (!nombre) return "paso";
    return nombre
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9_-]/g, "_")
      .replace(/_+/g, "_")
      .replace(/^_|_$/g, "")
      .toLowerCase();
  };

  const procesarBlobImagenManual = (blob) => {
    if (!blob) return;
    if (!ALLOWED_IMAGE_TYPES.includes(blob.type) && blob.type !== "image/png") {
      setErrorMsg("Solo se permiten imágenes PNG, JPEG o WebP.");
      return;
    }
    if (blob.size > MAX_IMAGE_SIZE_BYTES) {
      setErrorMsg("La captura supera el tamaño máximo permitido de 10 MB.");
      return;
    }

    const rawNombre =
      pasoManualActual?.paso_nombre ||
      pasoManualActual?.nombre ||
      pasoManualActual?.paso?.nombre ||
      "paso";

    const cleanFileName = `evidencia_${sanitizePasoNombre(rawNombre)}.png`;
    const file = new File([blob], cleanFileName, { type: blob.type || "image/png" });

    if (imagenPreviewUrl) {
      URL.revokeObjectURL(imagenPreviewUrl);
    }
    setImagenManualFile(file);
    setImagenPreviewUrl(URL.createObjectURL(file));
  };

  const pasteZoneManualRef = useRef(null);
  const [pasteHintManual, setPasteHintManual] = useState("");
  const [annotatorManualOpen, setAnnotatorManualOpen] = useState(false);

  const extraerImagenManualDeClipboard = (clipboardData) => {
    if (!clipboardData) return null;
    if (clipboardData.files && clipboardData.files.length > 0) {
      for (let i = 0; i < clipboardData.files.length; i++) {
        const file = clipboardData.files[i];
        if (file && (!file.type || file.type.startsWith("image/"))) {
          return file;
        }
      }
    }
    if (clipboardData.items && clipboardData.items.length > 0) {
      for (let i = 0; i < clipboardData.items.length; i++) {
        const item = clipboardData.items[i];
        if (item.kind === "file" && (!item.type || item.type.startsWith("image/"))) {
          const blob = item.getAsFile();
          if (blob) return blob;
        }
      }
    }
    return null;
  };

  const handlePegarCapturaManual = async () => {
    setPasteHintManual("");
    if (!navigator.clipboard?.read) {
      if (pasteZoneManualRef.current) {
        pasteZoneManualRef.current.focus();
      }
      setPasteHintManual(
        "Listo para pegar: presioná Ctrl + V ahora (en sitios HTTP por IP el navegador no permite lectura automática por botón, pero sí Ctrl + V / Win + V)."
      );
      return;
    }

    try {
      const items = await navigator.clipboard.read();
      for (const item of items) {
        const imageType = item.types.find((t) => t.startsWith("image/"));
        if (imageType) {
          const blob = await item.getType(imageType);
          procesarBlobImagenManual(blob);
          setPasteHintManual("");
          return;
        }
      }
      setPasteHintManual(
        "No se detectó una imagen en el portapapeles. Tomá la captura (Win + Shift + S) y presioná Ctrl + V aquí."
      );
      if (pasteZoneManualRef.current) pasteZoneManualRef.current.focus();
    } catch (err) {
      console.warn("Clipboard read error:", err);
      if (pasteZoneManualRef.current) pasteZoneManualRef.current.focus();
      setPasteHintManual(
        "El navegador restringió el acceso directo al portapapeles. Presioná Ctrl + V ahora para pegar tu captura."
      );
    }
  };

  useEffect(() => {
    if (!openManualModal) {
      setPasteHintManual("");
      return;
    }

    const handleDocumentPaste = (e) => {
      const blob = extraerImagenManualDeClipboard(e.clipboardData);
      if (blob) {
        procesarBlobImagenManual(blob);
        setPasteHintManual("");
        e.preventDefault();
        e.stopPropagation();
      }
    };

    document.addEventListener("paste", handleDocumentPaste, true);
    return () => document.removeEventListener("paste", handleDocumentPaste, true);
  }, [openManualModal, pasoManualActual]);
	
	  // ============================================================
  // EJECUTAR CASO
  // ============================================================

  const handleEjecutarCaso =
    async () => {
      setEjecutando(true);
      setErrorMsg("");
      setSuccessMsg("");

      try {
        const payload = {
          caso_id: parseInt(
            casoId,
            10
          ),

          usuario_id: 1,

          modo: "automatico",

          entorno_id:
            entornoSeleccionado
              ? parseInt(
                  entornoSeleccionado,
                  10
                )
              : null
        };

        const responseCrear =
          await axiosClient.post(
            "/ejecuciones",
            payload
          );

        const nuevaEjecucion =
          responseCrear.data;

        const responseEjecutar =
          await axiosClient.post(
            `/ejecuciones/${nuevaEjecucion.id}/ejecutar`
          );

        const ejecucionFinal =
          responseEjecutar.data;

        const resGlobalLower = (
          ejecucionFinal.resultado_global ||
          ejecucionFinal.estado ||
          "finalizado"
        ).toLowerCase();

        if (resGlobalLower === "pendiente") {
          setSuccessMsg(
            `⏸️ Ejecución #${ejecucionFinal.id} en curso: los pasos automáticos iniciales finalizaron y la corrida espera intervención del operador en el paso manual pendiente.`
          );
        } else {
          setSuccessMsg(
            `Ejecución #${ejecucionFinal.id} procesada exitosamente con resultado: ${resGlobalLower.toUpperCase()}.`
          );
        }

        await cargarEjecuciones();

        await cargarDetalleEjecucion(
          ejecucionFinal.id
        );
      } catch (error) {
        console.error(
          "Error al ejecutar el caso:",
          error
        );

        setErrorMsg(
          error.response?.data?.detail ||
          "Error al iniciar la ejecución del caso."
        );
      } finally {
        setEjecutando(false);
      }
    };


  // ============================================================
  // DESCARGAR REPORTE PDF
  // ============================================================

  const handleDescargarPdf =
    async (
      ejecucionId,
      event
    ) => {
      if (event) {
        event.preventDefault();
        event.stopPropagation();
      }

      setErrorMsg("");
      setSuccessMsg("");

      try {
        const response =
          await axiosClient.get(
            `/ejecuciones/${ejecucionId}/pdf`,
            {
              responseType: "blob",

              headers: {
                Accept:
                  "application/pdf"
              }
            }
          );

        if (
          !response.data ||
          response.data.size === 0
        ) {
          throw new Error(
            "El archivo PDF recibido está vacío."
          );
        }

        const contentType =
          response.headers?.[
            "content-type"
          ] || "";

        if (
          !contentType
            .toLowerCase()
            .includes(
              "application/pdf"
            )
        ) {
          const contenido =
            await response.data.text();

          console.error(
            "El backend devolvió contenido que no es PDF:",
            contenido
          );

          throw new Error(
            "El servidor no devolvió un archivo PDF válido."
          );
        }

        const pdfBlob =
          new Blob(
            [response.data],
            {
              type:
                "application/pdf"
            }
          );

        const downloadUrl =
          window.URL.createObjectURL(
            pdfBlob
          );

        const link =
          document.createElement(
            "a"
          );

        link.href =
          downloadUrl;

        let downloadFileName = `reporte-ejecucion-${ejecucionId}.pdf`;
        const disposition = response.headers?.["content-disposition"];
        if (disposition) {
          const utf8Match = disposition.match(/filename\*=(?:UTF-8|utf-8)''([^;]+)/i);
          if (utf8Match && utf8Match[1]) {
            try {
              downloadFileName = decodeURIComponent(utf8Match[1].replace(/["']/g, "").trim());
            } catch (_) {
              downloadFileName = utf8Match[1].replace(/["']/g, "").trim();
            }
          } else {
            const asciiMatch = disposition.match(/filename="?([^";]+)"?/i);
            if (asciiMatch && asciiMatch[1]) {
              downloadFileName = asciiMatch[1].trim();
            }
          }
        } else if (caso) {
          const pNombre = caso.modulo?.proyecto?.nombre || "PROYECTO";
          const mNombre = caso.modulo?.nombre || "";
          let mAcronimo = `MOD-${String(caso.modulo_id || 0).padStart(2, "0")}`;
          const mMatch = mNombre.match(/^(MOD[-\s_]?\d+[A-Za-z]?|[A-Z]{2,6}[-\s_]?\d*)\s*[-:]/i);
          if (mMatch) {
            mAcronimo = mMatch[1].trim().replace(/\s+/g, "-").toUpperCase();
          }
          const cNombre = caso.nombre || "";
          let cPart = `C${String(caso.id || 0).padStart(2, "0")}`;
          const cMatch = cNombre.match(/^(C\d+|CP[-\s_]?\d+)\s*[-:]\s*(.+)$/i);
          if (cMatch) {
            cPart = `${cMatch[1].toUpperCase()}: ${cMatch[2].trim()}`;
          } else if (cNombre) {
            cPart = `C${String(caso.id || 0).padStart(2, "0")}: ${cNombre.trim()}`;
          }
          downloadFileName = `${pNombre}_${mAcronimo}_${cPart}.pdf`;
        }

        link.download = downloadFileName;

        document.body.appendChild(
          link
        );

        link.click();

        link.remove();

        window.setTimeout(
          () => {
            window.URL.revokeObjectURL(
              downloadUrl
            );
          },
          1000
        );

        setSuccessMsg(
          `Reporte PDF de la ejecución #${ejecucionId} descargado correctamente.`
        );
      } catch (error) {
        console.error(
          "Error al descargar PDF:",
          error
        );

        let mensaje =
          "No se pudo descargar el reporte PDF de la ejecución.";

        if (
          error.response?.data instanceof
          Blob
        ) {
          try {
            const textoError =
              await error.response.data.text();

            try {
              const jsonError =
                JSON.parse(
                  textoError
                );

              mensaje =
                jsonError.detail ||
                jsonError.message ||
                mensaje;
            } catch {
              if (
                textoError
              ) {
                mensaje =
                  textoError;
              }
            }
          } catch {
            // Se mantiene el mensaje genérico.
          }
        } else if (
          error.response?.data
            ?.detail
        ) {
          mensaje =
            error.response.data.detail;
        } else if (
          error.message
        ) {
          mensaje =
            error.message;
        }

        setErrorMsg(
          mensaje
        );
      }
    };


  // ============================================================
  // GUARDAR / CREAR PASO
  // ============================================================

  const handleSavePaso =
    async (pasoPayload) => {
      setErrorMsg("");
      setSuccessMsg("");

      try {
        if (
          editingStep &&
          editingStep.id
        ) {
          await axiosClient.put(
            `/pasos/${editingStep.id}`,
            pasoPayload
          );

          setSuccessMsg(
            "Paso actualizado exitosamente."
          );
        } else {
          await axiosClient.post(
            "/pasos/",
            {
              ...pasoPayload,

              caso_id:
                parseInt(
                  casoId,
                  10
                )
            }
          );

          setSuccessMsg(
            "Nuevo paso creado exitosamente."
          );
        }

        setOpenStepForm(
          false
        );

        setEditingStep(
          null
        );

        await cargarPasosCaso();
        await cargarCaso();
      } catch (error) {
        console.error(
          "Error al guardar el paso:",
          error
        );

        setErrorMsg(
          error.response?.data?.detail ||
          "Error al guardar el paso."
        );
      }
    };


  const handleDeletePaso =
    async (pasoIdDel) => {
      const confirmar =
        window.confirm(
          "¿Está seguro de eliminar este paso?"
        );

      if (!confirmar) {
        return;
      }

      try {
        await axiosClient.delete(
          `/pasos/${pasoIdDel}`
        );

        setSuccessMsg(
          "Paso eliminado correctamente."
        );

        await cargarPasosCaso();
        await cargarCaso();
      } catch (error) {
        console.error(
          "Error al eliminar el paso:",
          error
        );

        setErrorMsg(
          error.response?.data?.detail ||
          "No se pudo eliminar el paso."
        );
      }
    };


  // ============================================================
  // CONFIRMAR PASO MANUAL
  //
  // TASK 189:
  // El archivo permanece como objeto File.
  //
  // TASK 190:
  // Todavía NO se envía mediante FormData.
  // ============================================================

  const handleConfirmarPasoManual =
    async (resultado) => {
      if (
        !ejecucionSeleccionada ||
        !pasoManualActual
      ) {
        return;
      }

      setGuardandoManual(
        true
      );

      setErrorMsg("");
      setSuccessMsg("");

      try {
        const pasoIdTarget =
          pasoManualActual.paso_id ||
          pasoManualActual.paso?.id ||
          pasoManualActual.id;

        if (!pasoIdTarget) {
          throw new Error(
            "No se pudo determinar el ID del paso manual."
          );
        }

        const esOk = resultado ? resultado === "manual_ok" : pasoManualAprobado === "SI";
        const estadoValor = esOk ? "ok" : "error";
        const pasoSiNo = esOk ? "SI" : "NO";

        const partes = [];
        if (datoPruebaManual.trim()) {
          partes.push(`Dato de prueba: ${datoPruebaManual.trim()}`);
        }
        if (resultadoEsperadoManual.trim()) {
          partes.push(`Resultado esperado: ${resultadoEsperadoManual.trim()}`);
        }
        if (observacionesManual.trim()) {
          partes.push(`Resultado obtenido: ${observacionesManual.trim()}`);
        }
        partes.push(`Paso: ${pasoSiNo}`);

        const resultadoTextoFinal = partes.join(" | ");

        /*
         * IMPORTANTE:
         *
         * Ya no agregamos la imagen a resultado_texto.
         *
         * La imagen queda representada por imagenManualFile
         * y será enviada al endpoint multipart en Task 190.
         */
        await axiosClient.post(
          `/ejecuciones/${ejecucionSeleccionada.id}` +
          `/pasos/${pasoIdTarget}/manual`,
          {
            estado:
              estadoValor,

            resultado_texto:
              resultadoTextoFinal
          }
        );

        const ejecucionPasoId =
          pasoManualActual.id;

        let evidenciaSubidaOk = false;
        let errorEvidenciaMsg = "";

        if (imagenManualFile && ejecucionPasoId) {
          const formData = new FormData();
          formData.append("archivo", imagenManualFile);

          try {
            await axiosClient.post(
              `/ejecuciones-pasos/${ejecucionPasoId}/evidencia`,
              formData,
              {
                headers: {
                  "Content-Type": "multipart/form-data"
                }
              }
            );
            evidenciaSubidaOk = true;
          } catch (uploadError) {
            console.error(
              "Error al subir la evidencia del paso manual:",
              uploadError
            );
            const status = uploadError.response?.status;
            const detail = uploadError.response?.data?.detail;
            if (status === 404 && (!detail || detail === "Not Found")) {
              errorEvidenciaMsg =
                "El estado del paso se guardó, pero el backend en puerto 8000 devolvió 404 Not Found en '/ejecuciones-pasos/{id}/evidencia'. Reiniciá el servidor FastAPI (Ctrl+C y 'uvicorn main:app --reload') para activar los nuevos endpoints de evidencias y PDF.";
            } else {
              errorEvidenciaMsg =
                detail ||
                uploadError.message ||
                "El estado del paso se guardó, pero no se pudo subir la imagen de evidencia.";
            }
          }
        }

        await Promise.all([
          cargarDetalleEjecucion(
            ejecucionSeleccionada.id,
            ejecucionPasoId
          ),

          cargarEjecuciones()
        ]);

        if (errorEvidenciaMsg) {
          setErrorMsg(errorEvidenciaMsg);
          return;
        }

        setSuccessMsg(
          evidenciaSubidaOk && imagenManualFile
            ? `Paso manual y evidencia (${imagenManualFile.name}) registrados exitosamente como ${estadoValor.toUpperCase()}.`
            : `Paso manual registrado exitosamente como ${estadoValor.toUpperCase()}.`
        );

        /*
         * No usamos handleCerrarManualModal() aquí porque
         * guardandoManual sigue true durante este bloque.
         *
         * limpiarManualModal() está diseñado específicamente
         * para la limpieza posterior a un guardado exitoso.
         */
        limpiarManualModal();
      } catch (error) {
        console.error(
          "Error al registrar resultado del paso manual:",
          error
        );

        setErrorMsg(
          error.response?.data?.detail ||
          error.message ||
          "Error al actualizar el paso manual."
        );
      } finally {
        setGuardandoManual(
          false
        );
      }
    };


  // ============================================================
  // GUARDAR CONFIGURACIÓN DEL SCHEDULER
  //
  // Se conserva el endpoint que tenía tu archivo.
  // ============================================================

  const handleGuardarScheduler =
    async () => {
      setGuardandoScheduler(
        true
      );

      setErrorMsg("");
      setSuccessMsg("");

      try {
        const respSched = await axiosClient.post(
          "/scheduler/jobs",
          {
            caso_id:
              parseInt(
                casoId,
                10
              ),

            intervalo_valor:
              parseInt(
                schedulerConfig
                  .intervalo_valor,
                10
              ),

            intervalo_unidad:
              schedulerConfig
                .intervalo_unidad,

            activo:
              schedulerConfig.activo,

            entorno_id:
              entornoSeleccionado
                ? parseInt(
                    entornoSeleccionado,
                    10
                  )
                : null
          }
        );

        const avisoTg = respSched.data?.aviso_telegram;
        setSuccessMsg(
          avisoTg
            ? `Programación guardada. Nota: ${avisoTg}`
            : "Programación de ejecución automática guardada exitosamente."
        );

        setOpenSchedulerModal(
          false
        );

        await cargarSchedulerJob();
      } catch (error) {
        console.error(
          "Error al guardar programación del scheduler:",
          error
        );

        setErrorMsg(
          error.response?.data?.detail ||
          "No se pudo guardar la programación recurrente."
        );
      } finally {
        setGuardandoScheduler(
          false
        );
      }
    };

  const handleProbarSchedulerAhora = async () => {
    setGuardandoScheduler(true);
    setErrorMsg("");
    setSuccessMsg("");
    try {
      const resp = await axiosClient.post(`/scheduler/jobs/ejecutar/${casoId}`);
      const resData = resp.data || {};
      await cargarSchedulerJob();
      const lista = await cargarEjecuciones();
      if (resData.ejecucion_id) {
        await cargarDetalleEjecucion(resData.ejecucion_id);
      } else if (lista.length > 0) {
        await cargarDetalleEjecucion(lista[0].id);
      }
      setSuccessMsg(
        `⚡ Ciclo de prueba automática ejecutado correctamente (Ejecución #${
          resData.ejecucion_id || "-"
        } · Resultado: ${(resData.resultado_global || "ok").toUpperCase()}).`
      );
    } catch (error) {
      console.error("Error al probar ciclo automático:", error);
      setErrorMsg(
        error.response?.data?.detail ||
          "Error al ejecutar la prueba automática programada."
      );
    } finally {
      setGuardandoScheduler(false);
    }
  };

  const handleToggleSchedulerActivo = async () => {
    const nuevoEstado = !(schedulerJob?.activo ?? false);
    const valorIntervalo = schedulerJob?.intervalo_valor || schedulerConfig.intervalo_valor || 15;
    const unidadIntervalo = schedulerJob?.intervalo_unidad || schedulerConfig.intervalo_unidad || "minutos";
    setGuardandoScheduler(true);
    setErrorMsg("");
    setSuccessMsg("");
    try {
      await axiosClient.post("/scheduler/jobs", {
        caso_id: parseInt(casoId, 10),
        intervalo_valor: parseInt(valorIntervalo, 10),
        intervalo_unidad: unidadIntervalo,
        activo: nuevoEstado,
        entorno_id: entornoSeleccionado ? parseInt(entornoSeleccionado, 10) : null
      });
      await cargarSchedulerJob();
      setSuccessMsg(
        nuevoEstado
          ? `🟢 Prueba automática ACTIVADA (cada ${valorIntervalo} ${unidadIntervalo}).`
          : "⏸️ Prueba automática PAUSADA."
      );
    } catch (error) {
      console.error("Error cambiando estado del scheduler:", error);
      setErrorMsg(
        error.response?.data?.detail ||
          "No se pudo cambiar el estado de la prueba automática."
      );
    } finally {
      setGuardandoScheduler(false);
    }
  };

  const handleEliminarScheduler = async () => {
    if (!window.confirm("¿Deseas eliminar la programación automática de este caso de prueba?")) {
      return;
    }
    setGuardandoScheduler(true);
    setErrorMsg("");
    setSuccessMsg("");
    try {
      await axiosClient.delete(`/scheduler/jobs/${casoId}`);
      setSchedulerJob(null);
      setOpenSchedulerModal(false);
      setSuccessMsg("Programación automática eliminada correctamente.");
    } catch (error) {
      console.error("Error al eliminar programación del scheduler:", error);
      setErrorMsg("No se pudo eliminar la programación automática.");
    } finally {
      setGuardandoScheduler(false);
    }
  };


  // ============================================================
  // COLOR DEL RESULTADO
  // ============================================================

  const getChipColorResultado =
    (resultado) => {
      const resultadoNormalizado =
        (
          resultado ||
          ""
        ).toLowerCase();

      if (
        resultadoNormalizado ===
          "ok" ||
        resultadoNormalizado ===
          "exitoso" ||
        resultadoNormalizado ===
          "manual_ok"
      ) {
        return "success";
      }

      if (
        resultadoNormalizado.includes(
          "error"
        ) ||
        resultadoNormalizado.includes(
          "fallo"
        ) ||
        resultadoNormalizado ===
          "manual_error"
      ) {
        return "error";
      }

      if (
        resultadoNormalizado ===
          "en_proceso" ||
        resultadoNormalizado ===
          "ejecutando"
      ) {
        return "info";
      }

      return "warning";
    };


  // ============================================================
  // EVIDENCIAS HÍBRIDAS
  // TASK 187
  // ============================================================

  const renderEvidenciasHibridas =
    (paso) => {
      if (!paso) {
        return null;
      }

      const tieneEvidenciasNuevas =
        Array.isArray(
          paso.evidencias
        ) &&
        paso.evidencias.length >
          0;

      const valorObtenido =
        paso.valor_obtenido ||
        "";

      const tieneMarcadorLegacy =
        valorObtenido.includes(
          "[EVIDENCIA_IMAGEN]"
        );

      const tieneDataImageLegacy =
        valorObtenido.includes(
          "data:image/"
        );

      let observacionTexto =
        valorObtenido;

      let legacySrc =
        "";

      /*
       * Formato histórico principal:
       *
       * texto [EVIDENCIA_IMAGEN]:data:image/...
       */
      if (
        tieneMarcadorLegacy
      ) {
        const partes =
          valorObtenido.split(
            "[EVIDENCIA_IMAGEN]",
            2
          );

        observacionTexto =
          (
            partes[0] ||
            ""
          ).trim();

        if (
          !tieneEvidenciasNuevas &&
          partes.length > 1
        ) {
          legacySrc =
            (
              partes[1] ||
              ""
            )
              .replace(
                /^:/,
                ""
              )
              .trim();
        }
      } else if (
        tieneDataImageLegacy
      ) {
        /*
         * Compatibilidad adicional con registros que pudieron
         * guardar el data:image directamente sin marcador.
         */
        const posicionDataImage =
          valorObtenido.indexOf(
            "data:image/"
          );

        if (
          posicionDataImage >= 0
        ) {
          observacionTexto =
            valorObtenido
              .substring(
                0,
                posicionDataImage
              )
              .trim();

          if (
            !tieneEvidenciasNuevas
          ) {
            legacySrc =
              valorObtenido
                .substring(
                  posicionDataImage
                )
                .trim();
          }
        }
      }

      return (
        <Box
          sx={{
            mb: 2,
            maxWidth: "100%"
          }}
        >
          {observacionTexto && (
            <Box
              sx={{
                mb: 1.5
              }}
            >
              <Typography
                variant="caption"
                fontWeight={700}
                color="primary"
                display="block"
              >
                💬 Observación / Evidencia Registrada:
              </Typography>

              <Typography
                variant="body2"
                sx={{
                  whiteSpace:
                    "pre-wrap",
                  wordBreak:
                    "break-word",
                  mt: 0.5
                }}
              >
                {observacionTexto}
              </Typography>
            </Box>
          )}


          {/* ==================================================
              SISTEMA NUEVO
          ================================================== */}

          {tieneEvidenciasNuevas && (
            <Box
              sx={{
                mt: 1
              }}
            >
              <Typography
                variant="caption"
                fontWeight={700}
                color="primary"
                display="block"
                mb={0.5}
              >
                📸 Capturas y Evidencias Físicas (
                {paso.evidencias.length})
              </Typography>

              <Stack
                direction="row"
                spacing={1.5}
                flexWrap="wrap"
                useFlexGap
              >
                {paso.evidencias.map(
                  (evidencia) => {
                    const archivoPath =
                      evidencia
                        ?.archivo_path ||
                      "";

                    if (
                      !archivoPath
                    ) {
                      return null;
                    }

                    const pathNormalizado =
                      archivoPath
                        .replace(
                          /\\/g,
                          "/"
                        )
                        .replace(
                          /^\/+/,
                          ""
                        );

                    const fullUrl =
                      `${API_BASE_URL}/${pathNormalizado}`;

                    const esImagen =
                      evidencia
                        .mime_type
                        ?.startsWith(
                          "image/"
                        ) ||
                      /\.(png|jpe?g|webp)$/i.test(
                        pathNormalizado
                      );

                    return (
                      <Paper
                        key={
                          evidencia.id ||
                          pathNormalizado
                        }
                        variant="outlined"
                        sx={{
                          p: 1,
                          borderRadius:
                            2,
                          display:
                            "flex",
                          flexDirection:
                            "column",
                          alignItems:
                            "center",
                          gap: 0.5,

                          bgcolor:
                            isDark
                              ? "rgba(255,255,255,0.03)"
                              : "rgba(0,92,162,0.03)",

                          borderColor:
                            isDark
                              ? "rgba(255,255,255,0.12)"
                              : "rgba(0,92,162,0.15)"
                        }}
                      >
                        {esImagen ? (
                          <Box
                            component="img"
                            src={fullUrl}
                            alt={evidencia.nombre_original || "Evidencia"}
                            onClick={() => {
                              setPreviewImagenSrc(fullUrl);
                              setPreviewImagenModalOpen(true);
                            }}
                            sx={{
                              width: 140,
                              height: 90,
                              borderRadius: 1.5,
                              objectFit: "cover",
                              cursor: "pointer",
                              border: "1px solid rgba(0,0,0,0.1)", // 👈 CORREGIDO: Se agregó la clave 'border:'
                              transition: "transform 0.2s",
                              "&:hover": {
                                transform: "scale(1.03)"
                              }
                            }}
                          />
                        ) : (
                          <Button
                            size="small"
                            variant="outlined"
                            component="a"
                            href={
                              fullUrl
                            }
                            target="_blank"
                            rel="noopener noreferrer"
                            sx={{
                              fontSize:
                                "0.75rem",
                              textTransform:
                                "none"
                            }}
                          >
                            📄{" "}
                            {evidencia.nombre_original ||
                              "Documento Adjunto"}
                          </Button>
                        )}

                        {evidencia.nombre_original && (
                          <Typography
                            variant="caption"
                            title={
                              evidencia.nombre_original
                            }
                            sx={{
                              fontSize:
                                "0.7rem",
                              maxWidth:
                                140,
                              overflow:
                                "hidden",
                              textOverflow:
                                "ellipsis",
                              whiteSpace:
                                "nowrap"
                            }}
                          >
                            {
                              evidencia.nombre_original
                            }
                          </Typography>
                        )}
                      </Paper>
                    );
                  }
                )}
              </Stack>
            </Box>
          )}


          {/* ==================================================
              FALLBACK HISTÓRICO
          ================================================== */}

          {!tieneEvidenciasNuevas &&
            legacySrc && (
              <Box
                sx={{
                  mt: 1
                }}
              >
                <Typography
                  variant="caption"
                  fontWeight={700}
                  color="secondary"
                  display="block"
                  mb={0.5}
                >
                  📷 Captura Adjunta (Histórica Base64):
                </Typography>

                <Box
                  component="img"
                  src={
                    legacySrc
                  }
                  alt="Captura Evidencia"
                  onClick={() => {
                    setPreviewImagenSrc(
                      legacySrc
                    );

                    setPreviewImagenModalOpen(
                      true
                    );
                  }}
                  sx={{
                    maxWidth:
                      200,
                    maxHeight:
                      120,
                    borderRadius:
                      1.5,
                    border:
                      "1px solid #ccc",
                    cursor:
                      "pointer",
                    objectFit:
                      "cover"
                  }}
                />
              </Box>
            )}
        </Box>
      );
    };


  // ============================================================
  // LOADING INICIAL
  // ============================================================

  if (
    loading &&
    !caso
  ) {
    return (
      <Box
        p={4}
        textAlign="center"
      >
        <CircularProgress />
      </Box>
    );
  }


  // ============================================================
  // RENDER PRINCIPAL
  // ============================================================

  return (
    <Box
      sx={{
        p: 3,
        maxWidth:
          "100%",
        overflowX:
          "hidden",
        boxSizing:
          "border-box"
      }}
    >
      {/* ======================================================
          ALERTAS
      ====================================================== */}

      {errorMsg && (
        <Alert
          severity="error"
          sx={{
            mb: 2
          }}
          onClose={() =>
            setErrorMsg("")
          }
        >
          {errorMsg}
        </Alert>
      )}

      {successMsg && (
        <Alert
          severity="success"
          sx={{
            mb: 2
          }}
          onClose={() =>
            setSuccessMsg("")
          }
        >
          {successMsg}
        </Alert>
      )}


      {/* ======================================================
          BREADCRUMBS
      ====================================================== */}

      <Breadcrumbs
        sx={{
          mb: 2
        }}
      >
        <Link
          color="inherit"
          component={
            RouterLink
          }
          to="/proyectos"
          underline="hover"
        >
          Proyectos
        </Link>

        {pId && (
          <Link
            color="inherit"
            component={RouterLink}
            to={`/proyectos/${pId}`}
            underline="hover"
          >
            Proyecto #{pId}
          </Link>
        )}

        {mId && (
          <Link
            color="inherit"
            component={RouterLink}
            to={pId ? `/proyectos/${pId}/modulos/${mId}` : `/proyectos/${mId}`}
            underline="hover"
          >
            Módulo #{mId}
          </Link>
        )}

        <Typography color="text.primary">
          Caso de Prueba #{cId}
        </Typography>
      </Breadcrumbs>


      {/* ======================================================
          CABECERA DEL CASO
      ====================================================== */}

      <Card
        sx={{
          mb: 3,

          backdropFilter:
            "blur(12px)",

          background:
            isDark
              ? "rgba(15,15,15,0.85)"
              : "rgba(255,255,255,0.85)"
        }}
      >
        <CardContent>
          <Box
            display="flex"
            justifyContent="space-between"
            alignItems="center"
            flexWrap="wrap"
            gap={2}
          >
            <Box
              display="flex"
              alignItems="center"
              gap={2}
            >
              <Box>
                <Stack
                  direction="row"
                  spacing={1}
                  alignItems="center"
                  flexWrap="wrap"
                >
                  <Typography
                    variant="h5"
                    fontWeight={700}
                    color="primary"
                  >
                    {caso?.nombre ||
                      `Caso de Prueba #${casoId}`}
                  </Typography>

                  <Chip
                    label={
                      `Versión ${caso?.version_actual || 1}`
                    }
                    color="primary"
                    size="small"
                    variant="outlined"
                  />

                  <Chip
                    label={
                      (
                        caso?.estado ||
                        "activo"
                      ).toUpperCase()
                    }
                    color={
                      caso?.estado ===
                      "activo"
                        ? "success"
                        : "default"
                    }
                    size="small"
                  />

                  <Tooltip title="Guía de Ayuda: Cómo llenar y usar esta pantalla">
                    <IconButton
                      color="primary"
                      size="small"
                      onClick={() => setOpenHelpGuide(true)}
                      sx={{
                        bgcolor: isDark
                          ? "rgba(255,255,255,0.06)"
                          : "rgba(0,92,162,0.08)",
                        border: isDark
                          ? "1px solid rgba(255,255,255,0.12)"
                          : "1px solid rgba(0,92,162,0.2)",
                        "&:hover": {
                          bgcolor: isDark
                            ? "rgba(255,255,255,0.12)"
                            : "rgba(0,92,162,0.15)",
                        },
                      }}
                    >
                      <HelpOutlineIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </Stack>

                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{
                    mt: 0.5
                  }}
                >
                  {caso?.objetivo ||
                    caso?.descripcion ||
                    "Sin objetivo o descripción asignada."}
                </Typography>

                {(caso?.usuario_prueba || caso?.perfil_prueba) && (
                  <Stack direction="row" spacing={1} sx={{ mt: 1 }} alignItems="center" flexWrap="wrap">
                    {caso.usuario_prueba && (
                      <Chip
                        icon={<span style={{ fontSize: 13, marginLeft: 6 }}>👤</span>}
                        label={`Usuario de Prueba: ${caso.usuario_prueba}`}
                        size="small"
                        variant="outlined"
                        sx={{ fontSize: "0.75rem", bgcolor: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.03)" }}
                      />
                    )}
                    {caso.perfil_prueba && (
                      <Chip
                        icon={<span style={{ fontSize: 13, marginLeft: 6 }}>🛡️</span>}
                        label={`Perfil / Rol: ${caso.perfil_prueba}`}
                        size="small"
                        variant="outlined"
                        color="secondary"
                        sx={{ fontSize: "0.75rem" }}
                      />
                    )}
                  </Stack>
                )}
              </Box>
            </Box>


            <Stack
              direction="row"
              spacing={1.5}
              alignItems="center"
              flexWrap="wrap"
            >
              <FormControl
                size="small"
                sx={{
                  minWidth: 215,
                  m: 0
                }}
              >
                <InputLabel id="entorno-label">
                  Perfil de Entorno
                </InputLabel>

                <Select
                  labelId="entorno-label"
                  value={entornoSeleccionado}
                  label="Perfil de Entorno"
                  onChange={(event) =>
                    setEntornoSeleccionado(event.target.value)
                  }
                  sx={{
                    height: 40,
                    borderRadius: "8px"
                  }}
                >
                  {entornos.map((entorno) => (
                    <MenuItem key={entorno.id} value={entorno.id}>
                      <Box display="flex" alignItems="center" gap={1}>
                        <EnvironmentIcon fontSize="small" />
                        {entorno.nombre}
                        {!entorno.proyecto_id ? " [Global]" : ""}
                        {entorno.es_default ? " (Default)" : ""}
                      </Box>
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <Tooltip
                title={
                  schedulerJob?.activo
                    ? `Prueba automática ACTIVA. Próxima corrida: ${
                        schedulerJob.proxima_ejecucion
                          ? new Date(schedulerJob.proxima_ejecucion).toLocaleString("es-AR")
                          : "En breve"
                      }`
                    : "Configurar o activar la prueba automática programada (Scheduler)"
                }
              >
                <Button
                  variant={schedulerJob?.activo ? "contained" : "outlined"}
                  color={
                    schedulerJob?.activo
                      ? "success"
                      : schedulerJob
                        ? "warning"
                        : "secondary"
                  }
                  startIcon={<ScheduleIcon />}
                  onClick={() => setOpenSchedulerModal(true)}
                  sx={{
                    height: 40,
                    borderRadius: "8px",
                    textTransform: "none",
                    px: 2,
                    fontWeight: 700,
                    whiteSpace: "nowrap"
                  }}
                >
                  {schedulerJob?.activo
                    ? `Automático: ACTIVO (${schedulerJob.intervalo_valor} ${schedulerJob.intervalo_unidad})`
                    : schedulerJob
                      ? "Automático: PAUSADO"
                      : "Automático: INACTIVO"}
                </Button>
              </Tooltip>

              {pId && mId && (
                <Tooltip title="Abrir consola guiada paso por paso">
                  <Button
                    variant="outlined"
                    color="primary"
                    startIcon={<ExploreIcon />}
                    onClick={() =>
                      navigate(
                        `/proyectos/${pId}/modulos/${mId}/casos/${cId}/ejecucion`
                      )
                    }
                    sx={{
                      height: 40,
                      borderRadius: "8px",
                      textTransform: "none",
                      px: 2,
                      fontWeight: 600,
                      whiteSpace: "nowrap"
                    }}
                  >
                    Modo Paso a Paso
                  </Button>
                </Tooltip>
              )}

              <Tooltip title={!can("caso_crear") ? "No tenés permiso para clonar o crear casos de prueba (requiere 'caso_crear')" : "Crear una copia completa de este caso y todos sus pasos"}>
                <span>
                  <Button
                    variant="outlined"
                    color="secondary"
                    startIcon={<ContentCopyIcon />}
                    onClick={handleOpenCloneModal}
                    disabled={!can("caso_crear")}
                    sx={{
                      height: 40,
                      borderRadius: "8px",
                      textTransform: "none",
                      px: 2,
                      fontWeight: 700,
                      whiteSpace: "nowrap"
                    }}
                  >
                    Clonar Caso
                  </Button>
                </span>
              </Tooltip>

              <Tooltip title="Comparar rendimiento multi-escenario (Línea Base vs Optimizado) y telemetría CPU / RAM / PostgreSQL">
                <Button
                  variant="outlined"
                  color="info"
                  startIcon={<SpeedIcon />}
                  onClick={() => setOpenPerfComparator(true)}
                  sx={{
                    height: 40,
                    borderRadius: "8px",
                    textTransform: "none",
                    px: 2,
                    fontWeight: 700,
                    whiteSpace: "nowrap"
                  }}
                >
                  Comparador Rendimiento
                </Button>
              </Tooltip>

              <Tooltip title={(!can("ejecucion_ejecutar") && !can("ejecucion_crear")) ? "Requiere permiso 'ejecucion_ejecutar'" : "Simular múltiples bots / usuarios virtuales en paralelo con distintas redes y ubicaciones"}>
                <span>
                  <Button
                    variant="outlined"
                    color="secondary"
                    startIcon={<SmartToyIcon />}
                    disabled={!can("ejecucion_ejecutar") && !can("ejecucion_crear")}
                    onClick={() => setOpenBotSwarm(true)}
                    sx={{
                      height: 40,
                      borderRadius: "8px",
                      textTransform: "none",
                      px: 2,
                      fontWeight: 700,
                      whiteSpace: "nowrap"
                    }}
                  >
                    Simular Bots
                  </Button>
                </span>
              </Tooltip>

              <Tooltip title={(!can("ejecucion_ejecutar") && !can("ejecucion_crear")) ? "No tenés permiso para ejecutar pruebas (requiere 'ejecucion_ejecutar')" : "Ejecutar todos los pasos secuenciales"}>
                <span>
                  <Button
                    variant="contained"
                    color="primary"
                    startIcon={
                      ejecutando ? (
                        <CircularProgress size={18} color="inherit" />
                      ) : (
                        <PlayIcon />
                      )
                    }
                    onClick={handleEjecutarCaso}
                    disabled={ejecutando || (!can("ejecucion_ejecutar") && !can("ejecucion_crear"))}
                    sx={{
                      height: 40,
                      borderRadius: "8px",
                      textTransform: "none",
                      px: 2.5,
                      fontWeight: 700,
                      whiteSpace: "nowrap"
                    }}
                  >
                    {ejecutando ? "Ejecutando..." : "Ejecutar Ahora"}
                  </Button>
                </span>
              </Tooltip>
            </Stack>
          </Box>

          {/* BARRA VISIBLE DE ESTADO DE PRUEBA AUTOMÁTICA Y ENTORNO */}
          <Paper
            variant="outlined"
            sx={{
              mt: 2,
              mb: 1.5,
              px: 2,
              py: 1,
              borderRadius: 2,
              bgcolor: isDark
                ? "rgba(255, 255, 255, 0.03)"
                : "rgba(0, 92, 162, 0.03)",
              borderColor: schedulerJob?.activo
                ? "success.main"
                : "divider"
            }}
          >
            <Stack
              direction="row"
              justifyContent="space-between"
              alignItems="center"
              flexWrap="wrap"
              gap={1.5}
            >
              <Stack
                direction="row"
                spacing={1.5}
                alignItems="center"
                flexWrap="wrap"
                useFlexGap
              >
                {(() => {
                  const entObj = entornos.find(
                    (e) => String(e.id) === String(entornoSeleccionado)
                  );
                  if (!entObj) return null;
                  const varCount = entObj.variables_json
                    ? Object.keys(entObj.variables_json).length
                    : 0;
                  return (
                    <Chip
                      size="small"
                      variant="outlined"
                      color="info"
                      label={`🌐 Entorno: ${entObj.nombre} (${entObj.base_url || "Sin URL"} · ${varCount} vars)`}
                    />
                  );
                })()}

                <Chip
                  size="small"
                  color={
                    schedulerJob?.activo
                      ? "success"
                      : schedulerJob
                        ? "warning"
                        : "default"
                  }
                  label={
                    schedulerJob?.activo
                      ? `🟢 Prueba Automática: ACTIVA (Cada ${schedulerJob.intervalo_valor} ${schedulerJob.intervalo_unidad})`
                      : schedulerJob
                        ? `⏸️ Prueba Automática: PAUSADA (Cada ${schedulerJob.intervalo_valor} ${schedulerJob.intervalo_unidad})`
                        : "⚪ Prueba Automática: INACTIVA (No programada)"
                  }
                  sx={{ fontWeight: 700 }}
                />

                {schedulerJob?.ultima_ejecucion && (
                  <Typography variant="caption" color="text.secondary">
                    🕓 <strong>Última corrida auto:</strong>{" "}
                    {new Date(schedulerJob.ultima_ejecucion).toLocaleString("es-AR")}
                  </Typography>
                )}

                {schedulerJob?.activo && schedulerJob?.proxima_ejecucion && (
                  <Typography variant="caption" color="success.main" fontWeight={700}>
                    ⏭️ <strong>Próxima corrida:</strong>{" "}
                    {new Date(schedulerJob.proxima_ejecucion).toLocaleString("es-AR")}
                  </Typography>
                )}
              </Stack>

              <Stack direction="row" spacing={1} alignItems="center">
                {schedulerJob && (
                  <Button
                    size="small"
                    variant="outlined"
                    color={schedulerJob.activo ? "warning" : "success"}
                    onClick={handleToggleSchedulerActivo}
                    disabled={guardandoScheduler}
                    sx={{ textTransform: "none", fontWeight: 600, py: 0.2 }}
                  >
                    {schedulerJob.activo ? "Pausar Automático" : "Activar Automático"}
                  </Button>
                )}

                <Tooltip title="Dispara inmediatamente un ciclo del worker automático para comprobar que funciona y actualiza las fechas">
                  <Button
                    size="small"
                    variant="outlined"
                    color="primary"
                    onClick={handleProbarSchedulerAhora}
                    disabled={guardandoScheduler || ejecutando}
                    sx={{ textTransform: "none", fontWeight: 600, py: 0.2 }}
                  >
                    ⚡ Probar Corrida Automática Ahora
                  </Button>
                </Tooltip>
              </Stack>
            </Stack>
          </Paper>
          <Tabs
            value={vistaSeccion}
            onChange={(_, val) => setVistaSeccion(val)}
            variant="scrollable"
            scrollButtons="auto"
            sx={{ minHeight: 36 }}
          >
            <Tab
              value="todo"
              label="📋 Vista Completa"
              sx={{ textTransform: "none", fontWeight: 600, minHeight: 36 }}
            />
            <Tab
              value="ejecuciones"
              label={`🚀 Ejecuciones e Inspección (${ejecuciones.length})`}
              sx={{ textTransform: "none", fontWeight: 600, minHeight: 36 }}
            />
            <Tab
              value="pasos"
              label={`🛠️ Diseño de Pasos (${pasos.length})`}
              sx={{ textTransform: "none", fontWeight: 600, minHeight: 36 }}
            />
            <Tab
              value="versiones"
              label="🔍 Versiones y 💬 Comentarios"
              sx={{ textTransform: "none", fontWeight: 600, minHeight: 36 }}
            />
          </Tabs>
        </CardContent>
      </Card>


      {/* ======================================================
          HISTORIAL Y DETALLE DE EJECUCIONES
      ====================================================== */}

      {(vistaSeccion === "todo" || vistaSeccion === "ejecuciones") && (
      <Grid
        container
        spacing={3}
      >
        <Grid
          size={{ xs: 12 }}
        >
          <Card>
            <CardContent>
              <Box
                display="flex"
                justifyContent="space-between"
                alignItems="center"
                mb={2}
              >
                <Typography
                  variant="h6"
                  fontWeight="bold"
                  color="primary"
                >
                  Historial de Ejecuciones
                </Typography>

                <IconButton
                  size="small"
                  onClick={
                    async () => {
                      await cargarEjecuciones();

                      if (
                        ejecucionSeleccionada
                      ) {
                        await cargarDetalleEjecucion(
                          ejecucionSeleccionada.id
                        );
                      }
                    }
                  }
                >
                  <RefreshIcon />
                </IconButton>
              </Box>


              <TableContainer
                component={
                  Paper
                }
                elevation={0}
                sx={{
                  background:
                    "transparent",
                  overflowX:
                    "auto"
                }}
              >
                <Table
                  size="small"
                >
                  <TableHead>
                    <TableRow>
                      <TableCell>
                        <strong>
                          ID
                        </strong>
                      </TableCell>

                      <TableCell>
                        <strong>
                          Fecha
                        </strong>
                      </TableCell>

                      <TableCell>
                        <strong>
                          Resultado
                        </strong>
                      </TableCell>

                      <TableCell
                        align="center"
                      >
                        <strong>
                          Acciones
                        </strong>
                      </TableCell>
                    </TableRow>
                  </TableHead>


                  <TableBody>
                    {ejecuciones.length ===
                    0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={
                            4
                          }
                          align="center"
                        >
                          No hay ejecuciones registradas.
                        </TableCell>
                      </TableRow>
                    ) : (
                      ejecuciones.slice(pageEjecuciones * rowsPerPageEjecuciones, pageEjecuciones * rowsPerPageEjecuciones + rowsPerPageEjecuciones).map(
                        (
                          ejecucionItem
                        ) => {
                          const isSelected =
                            ejecucionSeleccionada
                              ?.id ===
                            ejecucionItem.id;

                          const fecha =
                            ejecucionItem.fecha_inicio ||
                            ejecucionItem.fecha;

                          return (
                            <TableRow
                              key={
                                ejecucionItem.id
                              }
                              hover
                              selected={
                                isSelected
                              }
                              sx={{
                                cursor:
                                  "pointer"
                              }}
                              onClick={() =>
                                cargarDetalleEjecucion(
                                  ejecucionItem.id
                                )
                              }
                            >
                              <TableCell>
                                #
                                {
                                  ejecucionItem.id
                                }
                              </TableCell>

                              <TableCell>
                                {fecha
                                  ? new Date(
                                      fecha
                                    ).toLocaleString(
                                      "es-AR"
                                    )
                                  : "-"}
                              </TableCell>

                              <TableCell>
                                <Chip
                                  label={
                                    ejecucionItem.resultado_global ||
                                    ejecucionItem.estado ||
                                    "pendiente"
                                  }
                                  color={
                                    getChipColorResultado(
                                      ejecucionItem.resultado_global ||
                                      ejecucionItem.estado
                                    )
                                  }
                                  size="small"
                                />
                              </TableCell>

                              <TableCell
                                align="center"
                              >
                                <Stack
                                  direction="row"
                                  spacing={1}
                                  justifyContent="center"
                                >
                                  <Tooltip
                                    title="Ver Detalle Técnico"
                                  >
                                    <IconButton
                                      size="small"
                                      color="primary"
                                    >
                                      <VisibilityIcon
                                        fontSize="small"
                                      />
                                    </IconButton>
                                  </Tooltip>

                                  <Tooltip
                                    title="Descargar Reporte PDF"
                                  >
                                    <IconButton
                                      size="small"
                                      color="error"
                                      onClick={(
                                        event
                                      ) =>
                                        handleDescargarPdf(
                                          ejecucionItem.id,
                                          event
                                        )
                                      }
                                    >
                                      <PictureAsPdfIcon
                                        fontSize="small"
                                      />
                                    </IconButton>
                                  </Tooltip>

                                  <Tooltip
                                    title={
                                      !can("ejecucion_eliminar")
                                        ? "No tenés permiso para eliminar ejecuciones (requiere 'ejecucion_eliminar')"
                                        : "Eliminar Ejecución"
                                    }
                                  >
                                    <span>
                                      <IconButton
                                        size="small"
                                        color="error"
                                        disabled={!can("ejecucion_eliminar")}
                                        onClick={(event) =>
                                          handleEliminarEjecucion(
                                            ejecucionItem.id,
                                            event
                                          )
                                        }
                                      >
                                        <DeleteOutlineIcon fontSize="small" />
                                      </IconButton>
                                    </span>
                                  </Tooltip>
                                </Stack>
                              </TableCell>
                            </TableRow>
                          );
                        }
                      )
                    )}
                  </TableBody>
                </Table>
              </TableContainer>

              <TablePagination
                component="div"
                count={ejecuciones.length}
                page={pageEjecuciones}
                onPageChange={(e, newPage) => setPageEjecuciones(newPage)}
                rowsPerPage={rowsPerPageEjecuciones}
                onRowsPerPageChange={(e) => {
                  setRowsPerPageEjecuciones(parseInt(e.target.value, 10));
                  setPageEjecuciones(0);
                }}
                rowsPerPageOptions={[5, 10]}
                labelRowsPerPage="Filas por pág:"
                labelDisplayedRows={({ from, to, count }) => `${from}-${to} de ${count}`}
                size="small"
                sx={{ mt: 1 }}
              />
            </CardContent>
          </Card>
        </Grid>
		        {/* ======================================================
            INSPECCIÓN DE LA EJECUCIÓN SELECCIONADA
        ====================================================== */}

        <Grid
          size={{ xs: 12 }}
          sx={{
            width: "100%",
            p: "0 !important",
            mt: 3
          }}
        >
          {ejecucionSeleccionada ? (
            <Card>
              <CardContent>
                <Box
                  display="flex"
                  justifyContent="space-between"
                  alignItems="center"
                  mb={2}
                  flexWrap="wrap"
                  gap={1}
                >
                  <Typography
                    variant="h6"
                    fontWeight="bold"
                    color="primary"
                  >
                    Detalle Ejecución #{ejecucionSeleccionada.id}
                  </Typography>

                  <Chip
                    label={
                      ejecucionSeleccionada.resultado_global ||
                      ejecucionSeleccionada.estado ||
                      "pendiente"
                    }
                    color={
                      getChipColorResultado(
                        ejecucionSeleccionada.resultado_global ||
                        ejecucionSeleccionada.estado
                      )
                    }
                  />
                </Box>


                {/* ==================================================
                    RESUMEN DE LA EJECUCIÓN
                ================================================== */}

                <Grid
                  container
                  spacing={2}
                  sx={{
                    mb: 2
                  }}
                >
                  <Grid
                    size={{ xs: 6, sm: 3 }}
                  >
                    <Typography
                      variant="caption"
                      color="text.secondary"
                    >
                      Porcentaje Aprobación
                    </Typography>

                    <Typography
                      variant="body1"
                      fontWeight="bold"
                    >
                      {ejecucionSeleccionada.porcentaje_aceptacion !==
                      undefined
                        ? `${ejecucionSeleccionada.porcentaje_aceptacion}%`
                        : "-"}
                    </Typography>
                  </Grid>

                  <Grid
                    size={{ xs: 6, sm: 3 }}
                  >
                    <Typography
                      variant="caption"
                      color="text.secondary"
                    >
                      Modo
                    </Typography>

                    <Typography
                      variant="body1"
                      sx={{
                        textTransform:
                          "capitalize"
                      }}
                    >
                      {ejecucionSeleccionada.modo ||
                        "Automático"}
                    </Typography>
                  </Grid>

                  <Grid
                    size={{ xs: 6, sm: 3 }}
                  >
                    <Typography
                      variant="caption"
                      color="text.secondary"
                    >
                      Duración
                    </Typography>

                    <Typography
                      variant="body1"
                    >
                      {ejecucionSeleccionada.duracion_ms
                        ? `${(
                            ejecucionSeleccionada.duracion_ms /
                            1000
                          ).toFixed(2)}s`
                        : "-"}
                    </Typography>
                  </Grid>

                  <Grid
                    size={{ xs: 6, sm: 3 }}
                  >
                    <Typography
                      variant="caption"
                      color="text.secondary"
                    >
                      Versión Caso
                    </Typography>

                    <Typography
                      variant="body1"
                    >
                      v
                      {ejecucionSeleccionada.caso_version ||
                        1}
                    </Typography>
                  </Grid>
                </Grid>

                <Divider
                  sx={{
                    my: 2
                  }}
                />


                {/* ==================================================
                    PASOS DE LA EJECUCIÓN
                ================================================== */}

                {(() => {
                  const primerManualPendiente = pasosEjecucion.find((p) => {
                    const pDef = pasos.find((d) => d.id === p.paso_id);
                    const nTipo = (
                      p.paso_tipo ||
                      pDef?.tipo ||
                      p.paso?.tipo ||
                      p.tipo ||
                      ""
                    ).toLowerCase();
                    const isPend =
                      p.tipo_resultado === "pendiente" ||
                      p.resultado === "pendiente";
                    return isPend && nTipo === "manual";
                  });
                  if (!primerManualPendiente) return null;
                  const ordenMan =
                    primerManualPendiente.paso_orden ||
                    primerManualPendiente.orden ||
                    1;
                  return (
                    <Alert
                      severity="warning"
                      sx={{ mb: 2, alignItems: "center" }}
                      action={
                        <Button
                          color="warning"
                          variant="contained"
                          size="small"
                          startIcon={<ManualIcon />}
                          onClick={() =>
                            handleAbrirManualModal(primerManualPendiente)
                          }
                          sx={{ textTransform: "none", fontWeight: 700 }}
                        >
                          Resolver Paso #{ordenMan} Ahora
                        </Button>
                      }
                    >
                      <strong>Ejecución en pausa esperando verificación manual:</strong>{" "}
                      El Paso #{ordenMan} requiere que registres tu observación/evidencia y lo califiques como EXITOSO o FALLIDO para continuar la ejecución.
                    </Alert>
                  );
                })()}

                <Typography
                  variant="subtitle1"
                  fontWeight="bold"
                  mb={1}
                >
                  Pasos de la Ejecución
                </Typography>

                <TableContainer
                  component={Paper}
                  elevation={0}
                  sx={{
                    background:
                      "transparent",
                    mb: 2,
                    overflowX:
                      "auto"
                  }}
                >
                  <Table
                    size="small"
                  >
                    <TableHead>
                      <TableRow>
                        <TableCell>
                          <strong>
                            Orden
                          </strong>
                        </TableCell>

                        <TableCell>
                          <strong>
                            Acción Realizada / Evidencia
                          </strong>
                        </TableCell>

                        <TableCell>
                          <strong>
                            Tipo
                          </strong>
                        </TableCell>

                        <TableCell>
                          <strong>
                            Resultado
                          </strong>
                        </TableCell>

                        <TableCell
                          align="center"
                        >
                          <strong>
                            Acción
                          </strong>
                        </TableCell>
                      </TableRow>
                    </TableHead>

                    <TableBody>
                      {pasosEjecucion.length ===
                      0 ? (
                        <TableRow>
                          <TableCell
                            colSpan={5}
                            align="center"
                          >
                            No hay pasos asociados a esta ejecución.
                          </TableCell>
                        </TableRow>
                      ) : (
                        pasosEjecucion.map(
                          (
                            paso,
                            index
                          ) => {
                            const pasoDef =
                              pasos.find(
                                (
                                  definicion
                                ) =>
                                  definicion.id ===
                                  paso.paso_id
                              );

                            const natTipo =
                              (
                                paso.paso_tipo ||
                                pasoDef?.tipo ||
                                paso.paso?.tipo ||
                                paso.tipo ||
                                ""
                              ).toUpperCase();

                            const esPendiente =
                              paso.tipo_resultado ===
                                "pendiente" ||
                              paso.resultado ===
                                "pendiente";

                            const isPasoSelected =
                              pasoEjecucionSeleccionado
                                ?.id ===
                              paso.id;

                            const tieneNuevasEvidencias =
                              Array.isArray(
                                paso.evidencias
                              ) &&
                              paso.evidencias
                                .length >
                                0;

                            const valorTexto =
                              paso.valor_obtenido ||
                              "";

                            let textoSinLegacy =
                              valorTexto;

                            if (
                              valorTexto.includes(
                                "[EVIDENCIA_IMAGEN]"
                              )
                            ) {
                              textoSinLegacy =
                                valorTexto
                                  .split(
                                    "[EVIDENCIA_IMAGEN]"
                                  )[0]
                                  .trim();
                            } else if (
                              valorTexto.includes(
                                "data:image/"
                              )
                            ) {
                              const posicion =
                                valorTexto.indexOf(
                                  "data:image/"
                                );

                              textoSinLegacy =
                                valorTexto
                                  .substring(
                                    0,
                                    posicion
                                  )
                                  .trim();
                            }

                            return (
                              <TableRow
                                key={
                                  paso.id ||
                                  index
                                }
                                hover
                                selected={
                                  isPasoSelected
                                }
                                sx={{
                                  cursor:
                                    "pointer"
                                }}
                                onClick={() =>
                                  setPasoEjecucionSeleccionado(
                                    paso
                                  )
                                }
                              >
                                <TableCell>
                                  {paso.paso_orden ||
                                    paso.orden ||
                                    index +
                                      1}
                                </TableCell>

                                <TableCell
                                  sx={{
                                    maxWidth:
                                      300,
                                    wordBreak:
                                      "break-word"
                                  }}
                                >
                                  <Typography
                                    variant="body2"
                                    fontWeight={
                                      600
                                    }
                                  >
                                    {paso.paso_nombre ||
                                      paso.paso
                                        ?.nombre ||
                                      paso.nombre ||
                                      `Paso ${index + 1}`}
                                  </Typography>

                                  {(paso.paso_url ||
                                    pasoDef?.url ||
                                    paso.paso?.url) && (
                                    <Typography
                                      variant="caption"
                                      display="block"
                                      sx={{
                                        wordBreak: "break-all",
                                        mt: 0.25
                                      }}
                                    >
                                      🔗 <strong>URL:</strong>{" "}
                                      <a
                                        href={
                                          paso.paso_url ||
                                          pasoDef?.url ||
                                          paso.paso?.url
                                        }
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        style={{ color: "#005CA2" }}
                                      >
                                        {paso.paso_url ||
                                          pasoDef?.url ||
                                          paso.paso?.url}
                                      </a>
                                    </Typography>
                                  )}

                                  {(paso.paso_detalle_adicional ||
                                    pasoDef?.detalle_adicional ||
                                    paso.paso?.detalle_adicional) && (
                                    <Typography
                                      variant="caption"
                                      color="primary.main"
                                      display="block"
                                      sx={{
                                        wordBreak: "break-word",
                                        mt: 0.25
                                      }}
                                    >
                                      📌 Detalle adicional:{" "}
                                      {paso.paso_detalle_adicional ||
                                        pasoDef?.detalle_adicional ||
                                        paso.paso?.detalle_adicional}
                                    </Typography>
                                  )}

                                  {textoSinLegacy &&
                                    !textoSinLegacy.startsWith(
                                      "{"
                                    ) && (
                                      <CollapsibleDetallePaso
                                        texto={textoSinLegacy}
                                        tipoResultado={paso.tipo_resultado || paso.resultado}
                                        isDark={isDark}
                                      />
                                    )}

                                  {Array.isArray(paso.asserts_json) && paso.asserts_json.length > 0 && (
                                    <Box sx={{ mt: 0.75 }}>
                                      <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap sx={{ mb: 0.5 }}>
                                        <Chip
                                          label={`🎯 ${paso.asserts_json.filter(a => a.pass === true).length}/${paso.asserts_json.length} Asserts OK`}
                                          size="small"
                                          color={paso.asserts_json.every(a => a.pass === true) ? "success" : "error"}
                                          variant="outlined"
                                        />
                                      </Stack>
                                      {paso.asserts_json.some(a => a.pass === false) && (
                                        <Typography variant="caption" color="error.main" sx={{ display: "block" }}>
                                          ❌ Falló: {paso.asserts_json.filter(a => a.pass === false).map(a => `${a.tipo}${a.expresion ? ` (${a.expresion})` : ''}: esp ${a.esperado}, obt ${a.obtenido}`).join("; ")}
                                        </Typography>
                                      )}
                                    </Box>
                                  )}

                                  {tieneNuevasEvidencias && (
                                    <Stack
                                      direction="row"
                                      spacing={1}
                                      alignItems="center"
                                      flexWrap="wrap"
                                      useFlexGap
                                      sx={{ mt: 0.75 }}
                                    >
                                      <Chip
                                        label={
                                          `📷 ${paso.evidencias.length} evidencia(s)`
                                        }
                                        size="small"
                                        color="info"
                                        variant="outlined"
                                      />
                                      {paso.evidencias.map((ev) => {
                                        const rawPath = ev?.archivo_path || "";
                                        if (!rawPath) return null;
                                        const normPath = rawPath.replace(/\\/g, "/").replace(/^\/+/, "");
                                        const imgUrl = `${API_BASE_URL}/${normPath}`;
                                        const isImg =
                                          ev.mime_type?.startsWith("image/") ||
                                          /\.(png|jpe?g|webp)$/i.test(normPath);
                                        if (!isImg) return null;
                                        return (
                                          <Tooltip
                                            key={ev.id || normPath}
                                            title={ev.nombre_original || "Click para ampliar evidencia"}
                                          >
                                            <Box
                                              component="img"
                                              src={imgUrl}
                                              alt={ev.nombre_original || "Evidencia"}
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                setPreviewImagenSrc(imgUrl);
                                                setPreviewImagenModalOpen(true);
                                              }}
                                              sx={{
                                                width: 56,
                                                height: 38,
                                                objectFit: "cover",
                                                borderRadius: 1,
                                                border: "1px solid rgba(0,92,162,0.35)",
                                                cursor: "pointer",
                                                transition: "transform 0.15s",
                                                "&:hover": {
                                                  transform: "scale(1.08)"
                                                }
                                              }}
                                            />
                                          </Tooltip>
                                        );
                                      })}
                                    </Stack>
                                  )}
                                </TableCell>

                                <TableCell>
                                  <Chip
                                    label={
                                      natTipo ||
                                      "MANUAL"
                                    }
                                    size="small"
                                    variant="outlined"
                                  />
                                </TableCell>

                                <TableCell>
                                  <Chip
                                    label={
                                      paso.tipo_resultado ||
                                      paso.resultado ||
                                      "pendiente"
                                    }
                                    color={
                                      getChipColorResultado(
                                        paso.tipo_resultado ||
                                        paso.resultado
                                      )
                                    }
                                    size="small"
                                  />
                                </TableCell>

                                <TableCell
                                  align="center"
                                >
                                  {natTipo ===
                                  "MANUAL" ? (
                                    <Button
                                      variant="outlined"
                                      color="primary"
                                      size="small"
                                      startIcon={
                                        <ManualIcon fontSize="small" />
                                      }
                                      onClick={(
                                        event
                                      ) => {
                                        event.stopPropagation();

                                        handleAbrirManualModal(
                                          paso
                                        );
                                      }}
                                      sx={{
                                        textTransform:
                                          "none",
                                        fontSize:
                                          "0.75rem"
                                      }}
                                    >
                                      {esPendiente
                                        ? "Resolver"
                                        : "Cambiar"}
                                    </Button>
                                  ) : (
                                    "-"
                                  )}
                                </TableCell>
                              </TableRow>
                            );
                          }
                        )
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>


                {/* ==================================================
                    DETALLE TÉCNICO DEL PASO SELECCIONADO
                ================================================== */}

                {pasoEjecucionSeleccionado && (
                  <Paper
                    elevation={0}
                    sx={{
                      p: 2.5,

                      bgcolor:
                        isDark
                          ? "rgba(255,255,255,0.03)"
                          : "rgba(0,92,162,0.03)",

                      borderRadius:
                        2,

                      border:
                        isDark
                          ? "1px solid rgba(255,255,255,0.12)"
                          : "1px solid rgba(0,92,162,0.12)",

                      overflow:
                        "hidden"
                    }}
                  >
                    <Typography
                      variant="subtitle2"
                      fontWeight={700}
                      color="primary"
                      mb={1}
                    >
                      Inspección Técnica - Paso #
                      {pasoEjecucionSeleccionado.paso_orden ||
                        pasoEjecucionSeleccionado.orden ||
                        1}
                      :{" "}
                      {pasoEjecucionSeleccionado.paso_nombre ||
                        pasoEjecucionSeleccionado.nombre ||
                        "Sin nombre"}
                    </Typography>

                    {(() => {
                      const pasoDefSel = pasos.find(
                        (d) => d.id === pasoEjecucionSeleccionado.paso_id
                      );
                      const descSel =
                        pasoEjecucionSeleccionado.paso_descripcion ||
                        pasoDefSel?.descripcion ||
                        pasoEjecucionSeleccionado.paso?.descripcion ||
                        "";
                      const urlSel =
                        pasoEjecucionSeleccionado.paso_url ||
                        pasoDefSel?.url ||
                        pasoEjecucionSeleccionado.paso?.url ||
                        "";
                      const detAdicSel =
                        pasoEjecucionSeleccionado.paso_detalle_adicional ||
                        pasoDefSel?.detalle_adicional ||
                        pasoEjecucionSeleccionado.paso?.detalle_adicional ||
                        "";
                      if (!descSel && !urlSel && !detAdicSel) return null;
                      return (
                        <Box
                          sx={{
                            mb: 1.5,
                            p: 1.25,
                            borderRadius: 1.5,
                            bgcolor: isDark
                              ? "rgba(255,255,255,0.04)"
                              : "rgba(0,92,162,0.05)"
                          }}
                        >
                          {descSel && (
                            <Typography variant="body2" sx={{ mb: (urlSel || detAdicSel) ? 0.5 : 0 }}>
                              <strong>Descripción:</strong> {descSel}
                            </Typography>
                          )}
                          {urlSel && (
                            <Typography variant="caption" display="block" sx={{ mb: detAdicSel ? 0.5 : 0, wordBreak: "break-all" }}>
                              🔗 <strong>URL:</strong>{" "}
                              <a href={urlSel} target="_blank" rel="noopener noreferrer" style={{ color: "#005CA2" }}>
                                {urlSel}
                              </a>
                            </Typography>
                          )}
                          {detAdicSel && (
                            <Typography variant="body2" color="primary.main">
                              <strong>📌 Detalle Adicional:</strong> {detAdicSel}
                            </Typography>
                          )}
                        </Box>
                      );
                    })()}


                    {/* COMENTARIO / OBSERVACIÓN MANUAL / RESPUESTA TÉCNICA */}
                    {(() => {
                      const valTexto = pasoEjecucionSeleccionado.valor_obtenido || "";
                      let obsTexto = valTexto;
                      if (valTexto.includes("[EVIDENCIA_IMAGEN]")) {
                        obsTexto = valTexto.split("[EVIDENCIA_IMAGEN]")[0].trim();
                      } else if (valTexto.includes("data:image/")) {
                        obsTexto = valTexto.substring(0, valTexto.indexOf("data:image/")).trim();
                      }
                      if (!obsTexto || obsTexto.startsWith("{")) return null;
                      return (
                        <Box sx={{ mb: 2 }}>
                          <CollapsibleDetallePaso
                            texto={obsTexto}
                            tipoResultado={pasoEjecucionSeleccionado.tipo_resultado || pasoEjecucionSeleccionado.resultado}
                            isDark={isDark}
                          />
                        </Box>
                      );
                    })()}

                    {/* ==============================================
                        EVIDENCIAS HÍBRIDAS
                    ============================================== */}

                    {renderEvidenciasHibridas(
                      pasoEjecucionSeleccionado
                    )}


                    {/* ==============================================
                        REQUEST
                    ============================================== */}

                    <Box
                      sx={{
                        mb: 2
                      }}
                    >
                      <Stack
                        direction="row"
                        justifyContent="space-between"
                        alignItems="center"
                        flexWrap="wrap"
                        gap={1}
                        sx={{ mb: 0.75 }}
                      >
                        <Typography
                          variant="caption"
                          fontWeight={700}
                          color="primary"
                        >
                          REQUEST ENVIADO
                        </Typography>
                        {hasNetworkRequest(pasoEjecucionSeleccionado?.request_json) && (
                          <Stack direction="row" spacing={1}>
                            <Tooltip title="Copiar petición como comando cURL para Terminal o Postman">
                              <Button
                                size="small"
                                variant="outlined"
                                color={curlCopied ? "success" : "primary"}
                                startIcon={curlCopied ? <CheckIcon fontSize="small" /> : <ContentCopyIcon fontSize="small" />}
                                sx={{ py: 0.2, px: 1, fontSize: "0.72rem", textTransform: "none" }}
                                onClick={async () => {
                                  const cmd = buildCurlCommand(pasoEjecucionSeleccionado.request_json);
                                  const ok = await copyTextToClipboard(cmd);
                                  if (ok) {
                                    setCurlCopied(true);
                                    setTimeout(() => setCurlCopied(false), 2000);
                                  }
                                }}
                              >
                                {curlCopied ? "¡Copiado!" : "Copiar cURL"}
                              </Button>
                            </Tooltip>
                            <Tooltip title="Abrir Consola API precargada para editar y re-ejecutar este request">
                              <Button
                                size="small"
                                variant="contained"
                                color="primary"
                                startIcon={<TerminalIcon fontSize="small" />}
                                sx={{ py: 0.2, px: 1, fontSize: "0.72rem", textTransform: "none" }}
                                onClick={() => setConsoleModalOpen(true)}
                              >
                                Abrir Consola
                              </Button>
                            </Tooltip>
                          </Stack>
                        )}
                      </Stack>

                      <Box
                        sx={{
                          p: 1.5,

                          bgcolor:
                            isDark
                              ? "#1e1e1e"
                              : "#f8fafc",

                          borderRadius:
                            1.5,

                          overflowX:
                            "auto"
                        }}
                      >
                        <pre
                          style={{
                            color:
                              isDark
                                ? "#9cdcfe"
                                : "#005CA2",

                            margin:
                              0,

                            fontSize:
                              "0.75rem",

                            whiteSpace:
                              "pre-wrap",

                            wordBreak:
                              "break-all",

                            maxHeight:
                              "300px",

                            overflowY:
                              "auto"
                          }}
                        >
                          {prettyJson(
                            pasoEjecucionSeleccionado.request_json
                          ) ||
                            "// Paso manual / Sin datos de red"}
                        </pre>
                      </Box>
                    </Box>


                    {/* ==============================================
                        RESPONSE
                    ============================================== */}

                    <Box
                      sx={{
                        mb: 2
                      }}
                    >
                      <Typography
                        variant="caption"
                        fontWeight={700}
                        color="secondary"
                        display="block"
                        mb={0.5}
                      >
                        RESPONSE RECIBIDO
                      </Typography>

                      <Box
                        sx={{
                          p: 1.5,

                          bgcolor:
                            isDark
                              ? "#1e1e1e"
                              : "#f8fafc",

                          borderRadius:
                            1.5,

                          overflowX:
                            "auto"
                        }}
                      >
                        <pre
                          style={{
                            color:
                              isDark
                                ? "#ce9178"
                                : "#881337",

                            margin:
                              0,

                            fontSize:
                              "0.75rem",

                            whiteSpace:
                              "pre-wrap",

                            wordBreak:
                              "break-all",

                            maxHeight:
                              "300px",

                            overflowY:
                              "auto"
                          }}
                        >
                          {prettyJson(
                            pasoEjecucionSeleccionado.response_json
                          ) ||
                            "// Paso manual / Sin datos de red"}
                        </pre>
                      </Box>
                    </Box>


                    {/* ==============================================
                        ASSERTS
                    ============================================== */}

                    <Typography
                      variant="caption"
                      fontWeight={700}
                      display="block"
                      mb={1}
                    >
                      Asserts (detalle)
                    </Typography>

                    {pasoEjecucionSeleccionado.asserts_json
                      ?.length >
                    0 ? (
                      pasoEjecucionSeleccionado.asserts_json.map(
                        (
                          assertion,
                          assertionIndex
                        ) => (
                          <Box
                            key={
                              assertionIndex
                            }
                            sx={{
                              mb: 1.5
                            }}
                          >
                            <Stack
                              direction="row"
                              justifyContent="space-between"
                              alignItems="center"
                              mb={0.5}
                            >
                              <Typography
                                variant="caption"
                                fontWeight={
                                  700
                                }
                              >
                                Assert #
                                {assertion.orden ||
                                  assertionIndex +
                                    1}
                              </Typography>

                              {assertion.pass !==
                                undefined && (
                                <Chip
                                  label={
                                    assertion.pass
                                      ? "PASS"
                                      : "FAIL"
                                  }
                                  color={
                                    assertion.pass
                                      ? "success"
                                      : "error"
                                  }
                                  size="small"
                                />
                              )}
                            </Stack>

                            <Box
                              sx={{
                                p: 1.5,

                                bgcolor:
                                  isDark
                                    ? "#1e1e1e"
                                    : "#f8fafc",

                                borderRadius:
                                  1.5,

                                overflowX:
                                  "auto"
                              }}
                            >
                              <pre
                                style={{
                                  color:
                                    isDark
                                      ? "#ce9178"
                                      : "#003B70",

                                  margin:
                                    0,

                                  fontSize:
                                    "0.75rem",

                                  whiteSpace:
                                    "pre-wrap",

                                  wordBreak:
                                    "break-all"
                                }}
                              >
                                {prettyJson(
                                  assertion
                                )}
                              </pre>
                            </Box>
                          </Box>
                        )
                      )
                    ) : (
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        fontStyle="italic"
                      >
                        Sin evaluadores de aserción registrados para este paso.
                      </Typography>
                    )}
                  </Paper>
                )}
              </CardContent>
            </Card>
          ) : (
            <Card
              sx={{
                p: 4,
                textAlign:
                  "center"
              }}
            >
              <Typography
                color="text.secondary"
              >
                Selecciona una ejecución del historial para inspeccionar el detalle técnico.
              </Typography>
            </Card>
          )}
        </Grid>
      </Grid>
      )}


      {/* ======================================================
          PASOS DEL CASO
      ====================================================== */}

      {(vistaSeccion === "todo" || vistaSeccion === "pasos") && (
      <Box
        sx={{
          mb: 4,
          mt: 4,
          width: "100%",
          overflowX: "auto"
        }}
      >
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="center"
          spacing={2}
          sx={{
            mb: 2
          }}
        >
          <Typography
            variant="h5"
            fontWeight={700}
            color="primary"
          >
            Pasos del Caso de Prueba
          </Typography>

          <Stack direction="row" spacing={1.5} alignItems="center">
            <Tooltip title="Ver descripción completa, objetivo, precondiciones y postcondiciones del caso de prueba">
              <Button
                variant="outlined"
                color="info"
                startIcon={<DescriptionIcon />}
                onClick={() => setOpenCasoDescModal(true)}
              >
                Descripción del Caso
              </Button>
            </Tooltip>

            <Tooltip title={!can("paso_crear") ? "No tenés permiso para crear pasos de prueba (requiere 'paso_crear')" : "Crear un nuevo paso en este caso"}>
              <span>
                <Button
                  variant="contained"
                  startIcon={
                    <AddIcon />
                  }
                  disabled={!can("paso_crear")}
                  onClick={() => {
                    setEditingStep(
                      null
                    );

                    setOpenStepForm(
                      true
                    );
                  }}
                >
                  Nuevo Paso
                </Button>
              </span>
            </Tooltip>
          </Stack>
        </Stack>


        <StepList
          pasos={
            pasos
          }

          onView={(paso) => {
                        if (pId && mId && cId) {
              navigate(
                `/proyectos/${pId}/modulos/${mId}/casos/${cId}/pasos/${paso.id}`
              );
            } else {
              alert(
                `Paso #${paso.orden}: ${paso.nombre}\n${paso.descripcion}`
              );
            }
          }}

          onEdit={(paso) => {
            setEditingStep(
              paso
            );

            setOpenStepForm(
              true
            );
          }}

          onDelete={
            handleDeletePaso
          }
        />
      </Box>
      )}


      {/* ======================================================
          COMPARADOR DE VERSIONES
      ====================================================== */}

      {(vistaSeccion === "todo" || vistaSeccion === "versiones") && (
      <>
      <Box
        sx={{
          mb: 4,
          width: "100%",
          overflowX: "auto"
        }}
      >
        <CaseVersionDiff
          casoId={
            casoId
          }
        />
      </Box>


      {/* ======================================================
          COMENTARIOS
      ====================================================== */}

      <Box
        sx={{
          mt: 4,
          width: "100%",
          overflowX: "auto"
        }}
      >
        <CommentSection
          entidadTipo="CASO_PRUEBA"
          entidadId={
            casoId
          }
        />
      </Box>
      </>
      )}


      {/* ======================================================
          STEP FORM
      ====================================================== */}

      {openStepForm && (
        <StepForm
          open={openStepForm}
          onClose={() => {
            setOpenStepForm(false);
            setEditingStep(null);
          }}
          onSave={handleSavePaso}
          initialData={editingStep}
          casoId={cId ? Number(cId) : (casoId ? parseInt(casoId, 10) : null)}
          moduloId={mId ? Number(mId) : null}
          proyectoId={pId ? Number(pId) : null}
          casoNombre={caso?.nombre || ""}
          totalPasosActuales={pasos.length}
        />
      )}


      {/* ======================================================
          MODAL PASO MANUAL
          TASK 189
      ====================================================== */}

      <Dialog
        open={
          openManualModal
        }
        onClose={
          handleCerrarManualModal
        }
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle
          sx={{
            fontWeight:
              700
          }}
        >
          Resolver Paso Manual #
          {pasoManualActual?.paso_orden ||
            pasoManualActual?.orden ||
            pasoManualActual?.id}
        </DialogTitle>

        <DialogContent
          dividers
        >
          <Typography
            variant="body2"
            color="text.secondary"
            mb={1}
          >
            Acción del paso:{" "}
            <strong>
              {pasoManualActual?.paso_nombre ||
                pasoManualActual?.nombre ||
                "Verificación Manual"}
            </strong>
          </Typography>

          {(() => {
            const pasoDefMan = pasos.find(
              (d) => d.id === pasoManualActual?.paso_id
            );
            const urlMan =
              pasoManualActual?.paso_url ||
              pasoDefMan?.url ||
              pasoManualActual?.paso?.url ||
              "";
            const detAdicMan =
              pasoManualActual?.paso_detalle_adicional ||
              pasoDefMan?.detalle_adicional ||
              pasoManualActual?.paso?.detalle_adicional ||
              "";
            if (!urlMan && !detAdicMan) return null;
            return (
              <Box sx={{ mb: 1.5 }}>
                {urlMan && (
                  <Typography
                    variant="caption"
                    display="block"
                    mb={detAdicMan ? 0.5 : 0}
                    sx={{ wordBreak: "break-all" }}
                  >
                    🔗 <strong>URL a verificar:</strong>{" "}
                    <a
                      href={urlMan}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: "#005CA2", fontWeight: 600 }}
                    >
                      {urlMan}
                    </a>
                  </Typography>
                )}
                {detAdicMan && (
                  <Typography
                    variant="caption"
                    color="primary.main"
                    display="block"
                  >
                    📌 <strong>Detalle adicional:</strong> {detAdicMan}
                  </Typography>
                )}
              </Box>
            );
          })()}

          {/* 1. DATO DE PRUEBA */}
          <TextField
            fullWidth
            size="small"
            multiline
            minRows={2}
            label="1. Dato de Prueba"
            placeholder="ej: Nro de expediente 1234/2026, CUIT 20-12345678-9, usuario operador"
            value={datoPruebaManual}
            onChange={(e) => setDatoPruebaManual(e.target.value)}
            sx={{ mt: 1, mb: 1.5 }}
          />

          {/* 2. RESULTADO ESPERADO */}
          <TextField
            fullWidth
            size="small"
            multiline
            minRows={2}
            label="2. Resultado Esperado"
            placeholder="ej: El sistema debe desplegar la grilla con los datos del expediente buscado"
            value={resultadoEsperadoManual}
            onChange={(e) => setResultadoEsperadoManual(e.target.value)}
            sx={{ mb: 1.5 }}
          />

          {/* 3. RESULTADO OBTENIDO */}
          <TextField
            fullWidth
            size="small"
            multiline
            minRows={3}
            label="3. Resultado Obtenido"
            placeholder="Ingrese aquí el resultado obtenido, detalles o justificación..."
            value={observacionesManual}
            onChange={(e) => setObservacionesManual(e.target.value)}
            sx={{ mb: 2 }}
          />

          {/* 4. PASO SI / NO */}
          <Box
            sx={{
              mb: 2,
              p: 1.5,
              borderRadius: 2,
              border: "1px solid",
              borderColor: pasoManualAprobado === "SI" ? "success.main" : "error.main",
              bgcolor: (theme) =>
                theme.palette.mode === "light"
                  ? pasoManualAprobado === "SI"
                    ? "rgba(46, 125, 50, 0.05)"
                    : "rgba(211, 47, 47, 0.05)"
                  : pasoManualAprobado === "SI"
                    ? "rgba(46, 125, 50, 0.15)"
                    : "rgba(211, 47, 47, 0.15)",
            }}
          >
            <Stack
              direction="row"
              spacing={2}
              alignItems="center"
              justifyContent="space-between"
              flexWrap="wrap"
            >
              <Typography variant="subtitle2" fontWeight={700}>
                4. ¿Pasó la prueba?:
              </Typography>
              <RadioGroup
                row
                value={pasoManualAprobado}
                onChange={(e) => setPasoManualAprobado(e.target.value)}
              >
                <FormControlLabel
                  value="SI"
                  control={<Radio color="success" size="small" />}
                  label={
                    <Typography variant="body2" fontWeight={700} color="success.main">
                      ✓ SI (Aprobado)
                    </Typography>
                  }
                />
                <FormControlLabel
                  value="NO"
                  control={<Radio color="error" size="small" />}
                  label={
                    <Typography variant="body2" fontWeight={700} color="error.main">
                      ✕ NO (Fallido)
                    </Typography>
                  }
                />
              </RadioGroup>
            </Stack>
          </Box>

          {/* ================================================
              SELECTOR FILE NATIVO
          ================================================ */}

          <Box
            sx={{
              p: 2,

              border:
                "1px dashed #005CA2",

              borderRadius:
                2,

              bgcolor:
                "rgba(0,92,162,0.02)"
            }}
          >
            <Typography
              variant="subtitle2"
              fontWeight={700}
              color="primary"
              mb={1}
            >
              📷 Captura de Pantalla / Evidencia Visual
            </Typography>

            <Typography
              variant="caption"
              color="text.secondary"
              display="block"
              mb={1.5}
            >
              Formatos permitidos: PNG, JPEG y WebP. Tamaño máximo: 10 MB.
            </Typography>

            <Stack
              direction="row"
              spacing={2}
              alignItems="center"
              flexWrap="wrap"
              useFlexGap
            >
              <Button
                variant="outlined"
                component="label"
                size="small"
                startIcon={
                  <AttachFileIcon />
                }
                disabled={
                  guardandoManual
                }
              >
                Seleccionar Imagen

                <input
                  type="file"
                  hidden
                  accept="image/png,image/jpeg,image/webp"
                  onChange={
                    handleImageFileChange
                  }
                />
              </Button>

              <Tooltip title="Pegar captura tomada con Win+Shift+S o Impr Pant (también podés presionar Ctrl+V)">
                <Button
                  variant="contained"
                  color="secondary"
                  size="small"
                  startIcon={<ContentPasteIcon />}
                  disabled={guardandoManual}
                  onClick={handlePegarCapturaManual}
                >
                  Pegar Captura (Ctrl+V)
                </Button>
              </Tooltip>


              {imagenManualFile && (
                <>
                  <Chip
                    label={
                      imagenManualFile.name
                    }
                    color="success"
                    size="small"
                    onDelete={
                      guardandoManual
                        ? undefined
                        : handleRemoveImagenManual
                    }
                  />
                  <Tooltip title="Dibujar recuadros, flechas o trazos sobre la captura antes de guardarla">
                    <Button
                      variant="outlined"
                      color="warning"
                      size="small"
                      startIcon={<EditIcon fontSize="small" />}
                      disabled={guardandoManual}
                      onClick={() => setAnnotatorManualOpen(true)}
                    >
                      Anotar Imagen
                    </Button>
                  </Tooltip>
                </>
              )}
            </Stack>

            <Box
              ref={pasteZoneManualRef}
              tabIndex={0}
              onPaste={(e) => {
                const blob = extraerImagenManualDeClipboard(e.clipboardData);
                if (blob) {
                  procesarBlobImagenManual(blob);
                  setPasteHintManual("");
                  e.preventDefault();
                  e.stopPropagation();
                }
              }}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const file = e.dataTransfer?.files?.[0];
                if (file && file.type.startsWith("image/")) {
                  procesarBlobImagenManual(file);
                  setPasteHintManual("");
                }
              }}
              onClick={() => pasteZoneManualRef.current?.focus()}
              sx={{
                mt: 1.5,
                p: 1.2,
                borderRadius: 1.5,
                border: "1px dashed",
                borderColor: pasteHintManual ? "warning.main" : "divider",
                bgcolor: pasteHintManual
                  ? isDark
                    ? "rgba(237, 108, 2, 0.12)"
                    : "rgba(237, 108, 2, 0.06)"
                  : "transparent",
                textAlign: "center",
                cursor: "pointer",
                outline: "none",
                "&:focus": {
                  borderColor: "primary.main",
                  boxShadow: (theme) => `0 0 0 2px ${theme.palette.primary.main}33`,
                },
              }}
            >
              <Typography
                variant="caption"
                color={pasteHintManual ? "warning.main" : "text.secondary"}
                fontWeight={pasteHintManual ? 600 : 400}
              >
                {pasteHintManual || "También podés hacer clic aquí y presionar Ctrl + V (o arrastrar una imagen)"}
              </Typography>
            </Box>


            {imagenPreviewUrl && (
              <Box
                sx={{
                  mt: 1.5
                }}
              >
                <Typography
                  variant="caption"
                  color="success.main"
                  fontWeight={700}
                  display="block"
                  mb={0.5}
                >
                  Nueva imagen seleccionada (se adjuntará al guardar):
                </Typography>
                <img
                  src={
                    imagenPreviewUrl
                  }
                  alt="Vista previa local"
                  onClick={() => {
                    setPreviewImagenSrc(imagenPreviewUrl);
                    setPreviewImagenModalOpen(true);
                  }}
                  style={{
                    maxWidth:
                      "100%",
                    maxHeight:
                      "160px",
                    borderRadius:
                      "6px",
                    border:
                      "1px solid #ccc",
                    objectFit:
                      "contain",
                    cursor:
                      "pointer"
                  }}
                />
              </Box>
            )}

            {Array.isArray(pasoManualActual?.evidencias) &&
              pasoManualActual.evidencias.length > 0 && (
                <Box sx={{ mt: 2 }}>
                  <Typography
                    variant="caption"
                    fontWeight={700}
                    color="primary"
                    display="block"
                    mb={0.75}
                  >
                    📸 Evidencias guardadas en este paso ({pasoManualActual.evidencias.length}):
                  </Typography>
                  <Stack
                    direction="row"
                    spacing={1.5}
                    flexWrap="wrap"
                    useFlexGap
                  >
                    {pasoManualActual.evidencias.map((ev) => {
                      const rawPath = ev?.archivo_path || "";
                      if (!rawPath) return null;
                      const normPath = rawPath.replace(/\\/g, "/").replace(/^\/+/, "");
                      const imgUrl = `${API_BASE_URL}/${normPath}`;
                      return (
                        <Paper
                          key={ev.id || normPath}
                          variant="outlined"
                          sx={{
                            p: 0.75,
                            borderRadius: 1.5,
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                            gap: 0.5
                          }}
                        >
                          <Box
                            component="img"
                            src={imgUrl}
                            alt={ev.nombre_original || "Evidencia guardada"}
                            onClick={() => {
                              setPreviewImagenSrc(imgUrl);
                              setPreviewImagenModalOpen(true);
                            }}
                            sx={{
                              width: 110,
                              height: 75,
                              objectFit: "cover",
                              borderRadius: 1,
                              cursor: "pointer",
                              border: "1px solid rgba(0,0,0,0.12)"
                            }}
                          />
                          {ev.nombre_original && (
                            <Typography
                              variant="caption"
                              sx={{
                                fontSize: "0.68rem",
                                maxWidth: 110,
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                                whiteSpace: "nowrap"
                              }}
                              title={ev.nombre_original}
                            >
                              {ev.nombre_original}
                            </Typography>
                          )}
                        </Paper>
                      );
                    })}
                  </Stack>
                </Box>
              )}
          </Box>
        </DialogContent>


        <DialogActions
          sx={{
            p: 2
          }}
        >
          <Button
            onClick={
              handleCerrarManualModal
            }
            disabled={
              guardandoManual
            }
          >
            Cancelar
          </Button>

          <Button
            color="error"
            variant={pasoManualAprobado === "NO" ? "contained" : "outlined"}
            startIcon={<ErrorIcon />}
            disabled={guardandoManual}
            onClick={() => {
              setPasoManualAprobado("NO");
              handleConfirmarPasoManual("manual_error");
            }}
          >
            {guardandoManual ? "Guardando..." : "NO (FALLIDO)"}
          </Button>

          <Button
            color="success"
            variant={pasoManualAprobado === "SI" ? "contained" : "outlined"}
            startIcon={<CheckIcon />}
            disabled={guardandoManual}
            onClick={() => {
              setPasoManualAprobado("SI");
              handleConfirmarPasoManual("manual_ok");
            }}
          >
            {guardandoManual ? "Guardando..." : "SI (EXITOSO)"}
          </Button>
        </DialogActions>
      </Dialog>
	        {/* ======================================================
          PREVIEW IMAGEN EN TAMAÑO COMPLETO
      ====================================================== */}

      <Dialog
        open={
          previewImagenModalOpen
        }
        onClose={() => {
          setPreviewImagenModalOpen(
            false
          );

          setPreviewImagenSrc(
            ""
          );
        }}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle
          sx={{
            display:
              "flex",
            justifyContent:
              "space-between",
            alignItems:
              "center"
          }}
        >
          <Typography
            variant="subtitle1"
            fontWeight={700}
          >
            Captura de Pantalla - Evidencia Visual
          </Typography>

          <IconButton
            onClick={() => {
              setPreviewImagenModalOpen(
                false
              );

              setPreviewImagenSrc(
                ""
              );
            }}
            size="small"
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>

        <DialogContent
          dividers
          sx={{
            p: 2,
            textAlign:
              "center"
          }}
        >
          {previewImagenSrc ? (
            <img
              src={
                previewImagenSrc
              }
              alt="Evidencia en tamaño completo"
              style={{
                display:
                  "block",
                maxWidth:
                  "100%",
                maxHeight:
                  "75vh",
                margin:
                  "0 auto",
                borderRadius:
                  "8px",
                objectFit:
                  "contain"
              }}
            />
          ) : (
            <Typography
              variant="body2"
              color="text.secondary"
            >
              No hay una imagen seleccionada para visualizar.
            </Typography>
          )}
        </DialogContent>
      </Dialog>


      {/* ======================================================
          MODAL DEL SCHEDULER
      ====================================================== */}

      <Dialog
        open={
          openSchedulerModal
        }
        onClose={() => {
          if (
            !guardandoScheduler
          ) {
            setOpenSchedulerModal(
              false
            );
          }
        }}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle
          sx={{
            fontWeight: 700,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center"
          }}
        >
          <Stack direction="row" spacing={1} alignItems="center">
            <ScheduleIcon color="secondary" />
            <Typography variant="h6" fontWeight={700}>
              Programar Ejecución Automática (Scheduler)
            </Typography>
          </Stack>
          <Tooltip title="Ver guía completa de ayuda">
            <IconButton size="small" color="info" onClick={() => setOpenHelpGuide(true)}>
              <HelpOutlineIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </DialogTitle>

        <DialogContent
          dividers
        >
          <Alert severity="info" sx={{ mb: 2 }}>
            <Typography variant="caption" component="div" sx={{ lineHeight: 1.5 }}>
              <strong>¿Cómo se llena esta programación?</strong><br />
              1. <strong>Valor y Unidad del intervalo:</strong> Indica cada cuánto tiempo se lanzará el caso automáticamente (ej: cada <code>15 Minutos</code> o <code>1 Día</code>).<br />
              2. <strong>Estado:</strong> En <code>Activo</code> el worker de fondo correrá el caso automáticamente; en <code>Inactivo</code> se pausa sin borrar la configuración.<br />
              3. <strong>Perfil de Entorno:</strong> Selecciona qué servidor y variables dinámicas se inyectarán en cada corrida programada.
            </Typography>
          </Alert>

          {schedulerJob && (
            <Paper
              variant="outlined"
              sx={{
                p: 1.5,
                mb: 2,
                borderRadius: 2,
                bgcolor: isDark ? "rgba(255,255,255,0.03)" : "rgba(0,92,162,0.03)"
              }}
            >
              <Stack spacing={0.5}>
                <Stack direction="row" justifyContent="space-between" alignItems="center">
                  <Typography variant="caption" fontWeight={700} color="primary">
                    Estado actual del Scheduler:
                  </Typography>
                  <Chip
                    size="small"
                    label={schedulerJob.activo ? "ACTIVO" : "PAUSADO"}
                    color={schedulerJob.activo ? "success" : "default"}
                  />
                </Stack>
                <Typography variant="caption" color="text.secondary">
                  • <strong>Última ejecución:</strong>{" "}
                  {schedulerJob.ultima_ejecucion
                    ? new Date(schedulerJob.ultima_ejecucion).toLocaleString("es-AR")
                    : "Aún no ejecutado"}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  • <strong>Próxima ejecución:</strong>{" "}
                  {schedulerJob.proxima_ejecucion && schedulerJob.activo
                    ? new Date(schedulerJob.proxima_ejecucion).toLocaleString("es-AR")
                    : "Sin próxima corrida activa"}
                </Typography>
                {schedulerJob.aviso_telegram && (
                  <Typography variant="caption" color="warning.main" sx={{ mt: 0.5 }}>
                    ⚠️ {schedulerJob.aviso_telegram}
                  </Typography>
                )}
              </Stack>
            </Paper>
          )}

          <Stack
            spacing={2}
          >
            <TextField
              fullWidth
              type="number"
              label="Valor del intervalo"
              value={
                schedulerConfig.intervalo_valor
              }
              onChange={(
                event
              ) => {
                const nextValue =
                  event.target.value;

                setSchedulerConfig(
                  (
                    previousConfig
                  ) => ({
                    ...previousConfig,

                    intervalo_valor:
                      nextValue
                  })
                );
              }}
              inputProps={{
                min: 1,
                step: 1
              }}
              disabled={
                guardandoScheduler
              }
            />

            <FormControl
              fullWidth
              disabled={
                guardandoScheduler
              }
            >
              <InputLabel
                id="scheduler-unidad-label"
              >
                Unidad del intervalo
              </InputLabel>

              <Select
                labelId="scheduler-unidad-label"
                value={
                  schedulerConfig.intervalo_unidad
                }
                label="Unidad del intervalo"
                onChange={(
                  event
                ) => {
                  setSchedulerConfig(
                    (
                      previousConfig
                    ) => ({
                      ...previousConfig,

                      intervalo_unidad:
                        event.target.value
                    })
                  );
                }}
              >
                <MenuItem
                  value="minutos"
                >
                  Minutos
                </MenuItem>

                <MenuItem
                  value="horas"
                >
                  Horas
                </MenuItem>

                <MenuItem
                  value="dias"
                >
                  Días
                </MenuItem>

                <MenuItem
                  value="meses"
                >
                  Meses
                </MenuItem>
              </Select>
            </FormControl>

            <FormControl
              fullWidth
              disabled={
                guardandoScheduler
              }
            >
              <InputLabel
                id="scheduler-estado-label"
              >
                Estado
              </InputLabel>

              <Select
                labelId="scheduler-estado-label"
                value={
                  schedulerConfig.activo
                    ? "activo"
                    : "inactivo"
                }
                label="Estado"
                onChange={(
                  event
                ) => {
                  setSchedulerConfig(
                    (
                      previousConfig
                    ) => ({
                      ...previousConfig,

                      activo:
                        event.target.value ===
                        "activo"
                    })
                  );
                }}
              >
                <MenuItem
                  value="activo"
                >
                  Activo
                </MenuItem>

                <MenuItem
                  value="inactivo"
                >
                  Inactivo
                </MenuItem>
              </Select>
            </FormControl>

            {entornos.length > 0 && (
              <FormControl
                fullWidth
                disabled={
                  guardandoScheduler
                }
              >
                <InputLabel
                  id="scheduler-entorno-label"
                >
                  Perfil de Entorno
                </InputLabel>

                <Select
                  labelId="scheduler-entorno-label"
                  value={
                    entornoSeleccionado
                  }
                  label="Perfil de Entorno"
                  onChange={(
                    event
                  ) =>
                    setEntornoSeleccionado(
                      event.target.value
                    )
                  }
                >
                  {entornos.map(
                    (entorno) => (
                      <MenuItem
                        key={
                          entorno.id
                        }
                        value={
                          entorno.id
                        }
                      >
                        {entorno.nombre}
                        {entorno.es_default
                          ? " (Default)"
                          : ""}
                      </MenuItem>
                    )
                  )}
                </Select>
              </FormControl>
            )}
          </Stack>
        </DialogContent>

        <DialogActions
          sx={{
            p: 2,
            justifyContent: "space-between"
          }}
        >
          <Box>
            {schedulerJob && (
              <Button
                color="error"
                startIcon={<DeleteOutlineIcon />}
                onClick={handleEliminarScheduler}
                disabled={guardandoScheduler}
                sx={{ textTransform: "none" }}
              >
                Eliminar Programación
              </Button>
            )}
          </Box>

          <Stack direction="row" spacing={1}>
            <Button
              onClick={() =>
                setOpenSchedulerModal(
                  false
                )
              }
              disabled={
                guardandoScheduler
              }
            >
              Cancelar
            </Button>

            <Button
              variant="contained"
              color="primary"
              onClick={
                handleGuardarScheduler
              }
              disabled={
                guardandoScheduler ||
                !schedulerConfig.intervalo_valor ||
                Number(
                  schedulerConfig.intervalo_valor
                ) <= 0
              }
            >
              {guardandoScheduler
                ? "Guardando..."
                : "Guardar Programación"}
            </Button>
          </Stack>
        </DialogActions>
      </Dialog>

      {/* MODAL COMPARADOR DE RENDIMIENTO MULTI-ESCENARIO Y TELEMETRÍA (ETAPA 3) */}
      <PerformanceComparatorModal
        open={openPerfComparator}
        onClose={() => setOpenPerfComparator(false)}
        casoId={Number(casoId)}
        casoNombre={caso?.nombre}
      />

      {/* MODAL SIMULADOR DE BOTS / USUARIOS VIRTUALES (FASE 1) */}
      <BotSwarmModal
        open={openBotSwarm}
        onClose={() => setOpenBotSwarm(false)}
        casoId={Number(casoId)}
        casoNombre={caso?.nombre}
        entornoId={entornoSeleccionado ? parseInt(entornoSeleccionado, 10) : null}
        onSwarmComplete={() => {
          cargarEjecuciones();
        }}
        onSelectEjecucion={(ejId) => {
          setOpenBotSwarm(false);
          cargarEjecuciones();
          cargarDetalleEjecucion(ejId);
        }}
      />

      {/* MODAL DE AYUDA CONTEXTUAL INSTITUCIONAL (LOS 4 PILARES) */}
      <HelpGuideModal
        open={openHelpGuide}
        onClose={() => setOpenHelpGuide(false)}
        title={AYUDA_CASO_DETALLE.title}
        subtitle={AYUDA_CASO_DETALLE.subtitle}
        icon={AYUDA_CASO_DETALLE.icon}
        data={AYUDA_CASO_DETALLE.data}
      />

      {/* MODAL DE CLONAR CASO DE PRUEBA */}
      <Dialog
        open={cloneModalOpen}
        onClose={() => !cloningLoading && setCloneModalOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Stack direction="row" spacing={1} alignItems="center">
            <ContentCopyIcon color="primary" />
            <Typography variant="h6" fontWeight={700}>
              Clonar Caso de Prueba
            </Typography>
          </Stack>
          <IconButton
            disabled={cloningLoading}
            onClick={() => setCloneModalOpen(false)}
            size="small"
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>

        <DialogContent dividers sx={{ p: 3 }}>
          {!can("caso_crear") && (
            <Alert severity="warning" sx={{ mb: 2 }}>
              <strong>Modo Solo Lectura:</strong> No poseés permisos para clonar o crear casos de prueba (requiere permiso <code>caso_crear</code>).
            </Alert>
          )}

          <Typography variant="body2" color="text.secondary" sx={{ mb: 2, lineHeight: 1.6 }}>
            Se generará una copia completa del caso <strong>"{caso?.nombre}"</strong> incluyendo todos sus pasos, aserciones y configuraciones técnicas. Las ejecuciones pasadas y evidencias se reinician a cero.
          </Typography>

          {cloneError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {cloneError}
            </Alert>
          )}

          {cloneSuccessMsg && (
            <Alert severity="success" sx={{ mb: 2 }}>
              {cloneSuccessMsg}
            </Alert>
          )}

          <TextField
            select
            fullWidth
            required
            label="Módulo Destino"
            value={moduloDestinoId}
            onChange={(e) => {
              setModuloDestinoId(Number(e.target.value));
              if (cloneError) setCloneError("");
            }}
            disabled={cloningLoading || loadingModulos}
            helperText={
              Number(moduloDestinoId) === Number(mId || caso?.modulo_id || 0)
                ? "Por defecto se clona en el módulo actual. Podés elegir otro módulo del proyecto."
                : "El caso y todos sus pasos se clonarán en el módulo seleccionado."
            }
            sx={{ mt: 1, mb: 2 }}
          >
            {modulosProyecto.length === 0 ? (
              <MenuItem value={Number(mId || caso?.modulo_id || 0)}>
                {loadingModulos ? "Cargando módulos..." : `Módulo actual (#${mId || caso?.modulo_id || ""})`}
              </MenuItem>
            ) : (
              modulosProyecto.map((m) => (
                <MenuItem key={m.id} value={Number(m.id)}>
                  {m.nombre}{Number(m.id) === Number(mId || caso?.modulo_id || 0) ? " (Actual)" : ""}
                </MenuItem>
              ))
            )}
          </TextField>

          <TextField
            fullWidth
            required
            autoFocus
            label="Nuevo Nombre del Caso de Prueba"
            placeholder="Ej: Pantalla Pagos - Validación de Formulario..."
            value={nuevoNombreClon}
            onChange={(e) => {
              setNuevoNombreClon(e.target.value);
              if (cloneError) setCloneError("");
            }}
            disabled={cloningLoading}
            helperText={
              Number(moduloDestinoId) === Number(mId || caso?.modulo_id || 0)
                ? "El nombre es obligatorio y debe ser diferente al original en este módulo."
                : "El nombre es obligatorio y no debe repetirse en el módulo destino."
            }
            error={Boolean(cloneError)}
            sx={{ mt: 0.5 }}
          />
        </DialogContent>

        <DialogActions sx={{ p: 2, px: 3 }}>
          <Button
            onClick={() => setCloneModalOpen(false)}
            disabled={cloningLoading}
          >
            Cancelar
          </Button>
          <Button
            variant="contained"
            color="primary"
            onClick={handleConfirmClone}
            disabled={cloningLoading || !nuevoNombreClon.trim() || !can("caso_crear")}
            startIcon={cloningLoading ? <CircularProgress size={18} color="inherit" /> : <ContentCopyIcon />}
            sx={{ fontWeight: 700 }}
          >
            {cloningLoading ? "Clonando..." : "Clonar Caso"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* MODAL DE DESCRIPCIÓN COMPLETA DEL CASO DE PRUEBA */}
      <Dialog
        open={openCasoDescModal}
        onClose={() => setOpenCasoDescModal(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Stack direction="row" spacing={1} alignItems="center">
            <DescriptionIcon color="info" />
            <Box>
              <Typography variant="h6" fontWeight={700}>
                Descripción Completa del Caso de Prueba
              </Typography>
              {caso?.nombre && (
                <Typography variant="caption" color="text.secondary">
                  #{caso.id} · {caso.nombre}
                </Typography>
              )}
            </Box>
          </Stack>
          <IconButton size="small" onClick={() => setOpenCasoDescModal(false)}>
            <CloseIcon />
          </IconButton>
        </DialogTitle>

        <DialogContent dividers sx={{ p: 3 }}>
          <Stack spacing={2.5}>
            <Stack direction="row" spacing={1} flexWrap="wrap" alignItems="center">
              {caso?.estado && (
                <Chip
                  size="small"
                  variant="outlined"
                  color={
                    caso.estado.toLowerCase() === "activo"
                      ? "success"
                      : caso.estado.toLowerCase() === "inactivo"
                      ? "error"
                      : "default"
                  }
                  label={`Estado: ${caso.estado.toUpperCase()}`}
                  sx={{ fontWeight: 700 }}
                />
              )}
              {caso?.version_actual != null && (
                <Chip size="small" variant="outlined" color="primary" label={`Versión v${caso.version_actual}`} />
              )}
              {caso?.porcentaje_aceptacion != null && (
                <Chip size="small" variant="outlined" color="info" label={`Aceptación: ${caso.porcentaje_aceptacion}%`} />
              )}
              {caso?.usuario_prueba && (
                <Chip size="small" variant="outlined" label={`Usuario prueba: ${caso.usuario_prueba}`} />
              )}
              {caso?.perfil_prueba && (
                <Chip size="small" variant="outlined" label={`Perfil prueba: ${caso.perfil_prueba}`} />
              )}
            </Stack>

            <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
              <Typography variant="subtitle2" color="primary" fontWeight={700} gutterBottom>
                Objetivo
              </Typography>
              <Typography variant="body2" sx={{ whiteSpace: "pre-wrap", lineHeight: 1.6 }}>
                {caso?.objetivo || "Sin objetivo especificado."}
              </Typography>
            </Paper>

            <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
              <Typography variant="subtitle2" color="primary" fontWeight={700} gutterBottom>
                Descripción
              </Typography>
              <Typography variant="body2" sx={{ whiteSpace: "pre-wrap", lineHeight: 1.6 }}>
                {caso?.descripcion || "Sin descripción especificada."}
              </Typography>
            </Paper>

            <Grid container spacing={2}>
              <Grid size={{ xs: 12, md: 6 }}>
                <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, height: "100%" }}>
                  <Typography variant="subtitle2" color="warning.main" fontWeight={700} gutterBottom>
                    Precondiciones
                  </Typography>
                  <Typography variant="body2" sx={{ whiteSpace: "pre-wrap", lineHeight: 1.6 }}>
                    {caso?.precondiciones || "Sin precondiciones especificadas."}
                  </Typography>
                </Paper>
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, height: "100%" }}>
                  <Typography variant="subtitle2" color="success.main" fontWeight={700} gutterBottom>
                    Postcondiciones
                  </Typography>
                  <Typography variant="body2" sx={{ whiteSpace: "pre-wrap", lineHeight: 1.6 }}>
                    {caso?.postcondiciones || "Sin postcondiciones especificadas."}
                  </Typography>
                </Paper>
              </Grid>
            </Grid>
          </Stack>
        </DialogContent>

        <DialogActions sx={{ p: 2, px: 3 }}>
          <Button variant="contained" onClick={() => setOpenCasoDescModal(false)}>
            Cerrar
          </Button>
        </DialogActions>
      </Dialog>

      {/* CONSOLA DE REPRODUCCIÓN API */}
      <RequestConsoleModal
        open={consoleModalOpen}
        requestJson={pasoEjecucionSeleccionado?.request_json}
        pasoNombre={pasoEjecucionSeleccionado?.paso_nombre || ""}
        onClose={() => setConsoleModalOpen(false)}
      />

      {/* ANOTADOR DE CAPTURAS DE PANTALLA */}
      <ImageAnnotatorModal
        open={annotatorManualOpen}
        imageUrl={imagenPreviewUrl}
        fileName={imagenManualFile?.name || "evidencia.png"}
        onClose={() => setAnnotatorManualOpen(false)}
        onSave={(annotatedFile) => {
          if (imagenPreviewUrl) URL.revokeObjectURL(imagenPreviewUrl);
          setImagenManualFile(annotatedFile);
          setImagenPreviewUrl(URL.createObjectURL(annotatedFile));
          setAnnotatorManualOpen(false);
        }}
      />
    </Box>
  );
}