import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Collapse,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  FormControlLabel,
  Grid,
  IconButton,
  InputLabel,
  LinearProgress,
  MenuItem,
  Paper,
  Select,
  Stack,
  Switch,
  Tab,
  Tabs,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
  useTheme,
} from "@mui/material";
import SmartToyIcon from "@mui/icons-material/SmartToy";
import CloseIcon from "@mui/icons-material/Close";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";
import WifiIcon from "@mui/icons-material/Wifi";
import PublicIcon from "@mui/icons-material/Public";
import DevicesIcon from "@mui/icons-material/Devices";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import ErrorIcon from "@mui/icons-material/Error";
import SettingsIcon from "@mui/icons-material/Settings";
import SaveIcon from "@mui/icons-material/Save";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import BookmarkBorderIcon from "@mui/icons-material/BookmarkBorder";

import {
  actualizarLimitesBot,
  actualizarPerfilBot,
  crearPerfilBot,
  ejecutarEnjambreBots,
  eliminarEscenarioBot,
  eliminarPerfilBot,
  getEnjambrePresets,
  guardarEscenarioBot,
  listarEscenariosBot,
  listarPerfilesBot,
} from "../../api/ejecuciones";
import HelpGuideModal from "../HelpGuideModal";

const AYUDA_SIMULADOR_BOTS = {
  title: "Simulador de Bots / Usuarios Virtuales (Enjambre)",
  subtitle: "Guía paso a paso para simular múltiples usuarios en paralelo con distintas redes, ubicaciones y datos únicos",
  icon: <SmartToyIcon color="secondary" fontSize="large" />,
  data: {
    significado:
      "El Simulador de Bots (Enjambre) te permite ejecutar el mismo Caso de Prueba varias veces en paralelo simulando usuarios reales independientes. Cada Bot corre en su propia sesión aislada (sin mezclar cookies, tokens ni variables con otros bots), con su propio Perfil de Red (Fibra, 4G, 3G, etc.), su Ubicación Geográfica (coordenadas GPS, zona horaria e idioma), su Dispositivo (Desktop, Android o iPhone) y, opcionalmente, su propia credencial de acceso y Proxy IP. Todos los catálogos de redes, ubicaciones, dispositivos, límites de seguridad y escenarios guardados se almacenan en PostgreSQL y se pueden editar desde la pestaña 'Configurar Catálogos y Límites (BD)'.",
    uso: [
      "PASO 1 — PREPARAR EL CASO DE PRUEBA (opcional para datos únicos): Editá los pasos de tu Caso de Prueba (API o Playwright UI) y reemplazá los campos que deban ser distintos por bot usando variables dinámicas (ej: {{bot_email}}, {{bot_password}}, FACT-{{bot_id}}-{{uuid_short}}, {{random_cuit}}). Si tu caso es solo lectura/consulta, podés correrlo sin modificar nada.",
      "PASO 2 — CARGAR O GUARDAR UN ESCENARIO: En la barra superior de 'Escenarios Guardados' podés elegir un escenario previo del caso para precargar toda la configuración (incluyendo Pool de Credenciales y Proxies), o guardar tu configuración actual con un nombre para reutilizarla.",
      "PASO 3 — DEFINIR CONCURRENCIA Y RAMP-UP: Elegí Cantidad de Bots, Concurrencia Máxima y Ramp-up (ms). Los topes máximos se leen de la base de datos y podés ajustarlos en la pestaña 'Configurar Catálogos y Límites (BD)' o en /administracion/parametros.",
      "PASO 4 — SELECCIONAR REDES, UBICACIONES Y DISPOSITIVOS: Hacé clic en los chips para elegir qué perfiles se reparten en Round-Robin entre los bots. Si necesitás agregar nuevas ciudades, velocidades de red o resoluciones, hacelo en la pestaña de Configuración.",
      "PASO 5 — OPCIONES AVANZADAS (Pool de Credenciales y Proxies): Desplegá 'Opciones Avanzadas' para cargar usuarios distintos (1 por línea: email,password → se inyectan en {{bot_email}} y {{bot_password}}) y/o Proxies HTTP/SOCKS5 para salir con IPs reales diferentes.",
      "PASO 6 — LANZAR EL ENJAMBRE: Presioná 'Lanzar N Bots'. Cada bot crea su propia ejecución en la base de datos mientras se mide la telemetría pico (CPU, RAM y conexiones PostgreSQL).",
      "PASO 7 — ANALIZAR RESULTADOS Y ABRIR EVIDENCIAS: Revisá las tarjetas KPI, las tablas comparativas Por Red y Por Ubicación, y hacé clic en 'Ej. #ID' de cualquier bot para ver sus capturas, logs y descargar su Reporte PDF."
    ],
    donde: [
      "Alta concurrente de datos (Formularios Web o APIs POST): Validar que varios usuarios guarden facturas, expedientes o turnos simultáneamente sin errores 500 ni colisiones de clave única.",
      "Comparación de experiencia por tipo de conexión: Medir tiempos reales de una pantalla Filament/Livewire o una API en Fibra (Capital) frente a 3G Lenta (interior).",
      "Pruebas de concurrencia de sesiones / Login múltiple: Verificar que múltiples usuarios autenticados en paralelo mantengan sus sesiones y permisos aislados.",
      "Pruebas multidispositivo (Responsive / Mobile vs Desktop): Comprobar un flujo Playwright en Desktop, Android y iPhone en la misma corrida.",
      "Validación geolocalizada o con IPs distintas: Probar sistemas sensibles a zona horaria, idioma, geolocalización o reglas de firewall/rate-limit por IP."
    ],
    ejemplos: [
      {
        titulo: "REFERENCIA: Variables Dinámicas disponibles en cualquier paso (API, SQL o Playwright)",
        desc: "Escribilas en URLs, Headers, Body JSON o acciones UI (fill / type). Cada bot resuelve sus propios valores automáticamente:",
        valor:
`Variables de Identidad del Bot:
  {{bot_id}}        -> Número de bot virtual (1, 2, 3...)
  {{bot_nombre}}    -> Etiqueta del bot (ej: "Bot #2")
  {{bot_email}}     -> Email tomado del Pool de Credenciales para ese bot
  {{bot_password}}  -> Contraseña tomada del Pool de Credenciales
  {{bot_red}}       -> Perfil de red asignado (fibra, 4g, 3g, 3g_lenta, 2g)
  {{bot_ubicacion}} -> Ubicación asignada (ej: "Tafí del Valle, Tucumán, AR")

Generadores Únicos (para guardar datos sin duplicados):
  {{uuid}}          -> UUID v4 completo único por llamada
  {{uuid_short}}    -> Código alfanumérico único de 8 caracteres (ej: a4f91c2b)
  {{timestamp}}     -> Marca de tiempo Unix en segundos
  {{fecha_hoy}}     -> Fecha actual en formato YYYY-MM-DD
  {{fecha_hora}}    -> Fecha y hora ISO actual
  {{random_int}}    -> Número entero aleatorio de 6 dígitos (100000..999999)
  {{random_cuit}}   -> CUIT argentino sintético con dígito verificador válido
  {{random_email}}  -> Email único sintético (ej: bot_8f2c1a90@qa.local)`
      },
      {
        titulo: "EJEMPLO 1: Guardar registros únicos desde UI Web (Playwright + Filament)",
        desc: "Configurá las acciones de tu paso Playwright usando las variables del bot y generadores:",
        valor:
`Acciones UI en el Paso del Caso de Prueba:
  1. fill  | input[type="email"]     | {{bot_email}}
  2. fill  | input[type="password"]  | {{bot_password}}
  3. click | button[type="submit"]
  4. goto  | https://tu-sistema.gob.ar/admin/facturas/create
  5. fill  | input[name="numero"]    | 0001-{{random_int}}
  6. fill  | input[name="cuit"]      | {{random_cuit}}
  7. fill  | textarea[name="obs"]    | Carga {{bot_nombre}} ({{bot_red}} - {{bot_ubicacion}}) [{{uuid_short}}]
  8. click | button[type="submit"]
  9. wait_ms | 1000`
      },
      {
        titulo: "EJEMPLO 2: Prueba de carga API REST (POST creando registros en paralelo)",
        desc: "En un paso 'Llamada API (Automático Real)', usá variables dinámicas en el Body JSON:",
        valor:
`{
  "codigo_externo": "QA-BOT-{{bot_id}}-{{uuid_short}}",
  "cuit_solicitante": "{{random_cuit}}",
  "email_contacto": "{{random_email}}",
  "fecha_operacion": "{{fecha_hoy}}",
  "origen_prueba": "{{bot_ubicacion}} ({{bot_red}})"
}`
      },
      {
        titulo: "EJEMPLO 3: Pool de Credenciales y Proxies IP reales (Opciones Avanzadas)",
        desc: "Cargá 1 línea por usuario o proxy. Podés guardar todo en un Escenario para no volver a escribirlo:",
        valor:
`Pool de Credenciales (email,password):
  operador1@dgidd.gob.ar,ClaveSegura1$
  operador2@dgidd.gob.ar,ClaveSegura2$

Proxies HTTP / SOCKS5 Opcionales:
  http://user:pass@proxy-capital.org.ar:8080
  socks5://10.6.100.50:1080`
      }
    ]
  }
};

const DEFAULT_LIMITS = {
  max_playwright: 10,
  max_concurrencia_playwright: 5,
  max_api: 30,
  max_concurrencia_api: 10,
  max_ramp_up_ms: 10000,
};

export default function BotSwarmModal({
  open,
  onClose,
  casoId,
  casoNombre,
  entornoId,
  onSwarmComplete,
  onSelectEjecucion,
}) {
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";
  const [activeTab, setActiveTab] = useState(0);

  // Presets & límites cargados desde BD
  const [presets, setPresets] = useState({
    network_profiles: [],
    geo_presets: [],
    device_presets: [],
    limites: DEFAULT_LIMITS,
    variables_dinamicas: [],
  });
  const [loadingPresets, setLoadingPresets] = useState(false);

  // Formulario de simulación
  const [cantidadBots, setCantidadBots] = useState(3);
  const [concurrenciaMax, setConcurrenciaMax] = useState(3);
  const [rampUpMs, setRampUpMs] = useState(400);
  const [selectedNetworks, setSelectedNetworks] = useState([]);
  const [selectedGeos, setSelectedGeos] = useState([]);
  const [selectedDevices, setSelectedDevices] = useState([]);
  const [credencialesTexto, setCredencialesTexto] = useState("");
  const [proxiesTexto, setProxiesTexto] = useState("");
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Escenarios guardados
  const [escenarios, setEscenarios] = useState([]);
  const [escenarioSeleccionado, setEscenarioSeleccionado] = useState("");
  const [nombreNuevoEscenario, setNombreNuevoEscenario] = useState("");
  const [savingEscenario, setSavingEscenario] = useState(false);

  // Tab Configuración (catálogos en BD + límites)
  const [allPerfiles, setAllPerfiles] = useState([]);
  const [tipoCatalogo, setTipoCatalogo] = useState("red");
  const [limitesForm, setLimitesForm] = useState(DEFAULT_LIMITS);
  const [savingConfig, setSavingConfig] = useState(false);
  const [configMsg, setConfigMsg] = useState("");
  const [editingPerfilId, setEditingPerfilId] = useState(null);
  const [nuevoPerfil, setNuevoPerfil] = useState({
    etiqueta: "",
    clave: "",
    latency_ms: 80,
    download_kbps: 10000,
    upload_kbps: 4000,
    latitude: -26.8083,
    longitude: -65.2176,
    timezone: "America/Argentina/Tucuman",
    locale: "es-AR",
    width: 1366,
    height: 820,
    user_agent: "",
    is_mobile: false,
  });

  // Estado de corrida
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");
  const [resultado, setResultado] = useState(null);
  const [helpOpen, setHelpOpen] = useState(false);

  const cargarTodoDesdeBD = useCallback(async () => {
    setLoadingPresets(true);
    try {
      const [presetsData, perfilesData, escenariosData] = await Promise.all([
        getEnjambrePresets(),
        listarPerfilesBot(),
        casoId ? listarEscenariosBot(casoId) : Promise.resolve([]),
      ]);

      if (presetsData) {
        setPresets(presetsData);
        if (presetsData.limites) {
          setLimitesForm(presetsData.limites);
        }
        const netKeys = (presetsData.network_profiles || []).map((x) => x.key);
        const geoKeys = (presetsData.geo_presets || []).map((x) => x.key);
        const devKeys = (presetsData.device_presets || []).map((x) => x.key);

        setSelectedNetworks((prev) => {
          const valid = prev.filter((k) => netKeys.includes(k));
          if (valid.length > 0) return valid;
          return netKeys.slice(0, Math.min(3, netKeys.length));
        });
        setSelectedGeos((prev) => {
          const valid = prev.filter((k) => geoKeys.includes(k));
          if (valid.length > 0) return valid;
          return geoKeys.slice(0, Math.min(2, geoKeys.length));
        });
        setSelectedDevices((prev) => {
          const valid = prev.filter((k) => devKeys.includes(k));
          if (valid.length > 0) return valid;
          return devKeys.slice(0, 1);
        });
      }

      setAllPerfiles(Array.isArray(perfilesData) ? perfilesData : []);
      setEscenarios(Array.isArray(escenariosData) ? escenariosData : []);
    } catch (err) {
      console.error("Error cargando configuración de bots desde BD:", err);
      setError("No se pudo cargar la configuración de bots desde la base de datos.");
    } finally {
      setLoadingPresets(false);
    }
  }, [casoId]);

  useEffect(() => {
    if (!open) return;
    setError("");
    setConfigMsg("");
    cargarTodoDesdeBD();
  }, [open, cargarTodoDesdeBD]);

  const toggleItem = (list, setList, key) => {
    if (list.includes(key)) {
      if (list.length === 1) return;
      setList(list.filter((x) => x !== key));
    } else {
      setList([...list, key]);
    }
  };

  const parseCredenciales = (raw) => {
    return raw
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const sepIdx = line.indexOf(",") >= 0 ? line.indexOf(",") : line.indexOf(";");
        if (sepIdx < 0) return { email: line, password: "" };
        return {
          email: line.slice(0, sepIdx).trim(),
          password: line.slice(sepIdx + 1).trim(),
        };
      });
  };

  const parseProxies = (raw) => {
    return raw
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
  };

  // ============================================================
  // ESCENARIOS GUARDADOS
  // ============================================================
  const handleAplicarEscenario = (escId) => {
    setEscenarioSeleccionado(escId);
    const esc = escenarios.find((e) => e.id === Number(escId));
    if (!esc || !esc.config_json) return;
    const cfg = esc.config_json;
    if (cfg.cantidad_bots != null) setCantidadBots(cfg.cantidad_bots);
    if (cfg.concurrencia_max != null) setConcurrenciaMax(cfg.concurrencia_max);
    if (cfg.ramp_up_ms != null) setRampUpMs(cfg.ramp_up_ms);
    if (Array.isArray(cfg.perfiles_red) && cfg.perfiles_red.length) setSelectedNetworks(cfg.perfiles_red);
    if (Array.isArray(cfg.ubicaciones) && cfg.ubicaciones.length) setSelectedGeos(cfg.ubicaciones);
    if (Array.isArray(cfg.dispositivos) && cfg.dispositivos.length) setSelectedDevices(cfg.dispositivos);
    setCredencialesTexto(cfg.credenciales_texto || "");
    setProxiesTexto(cfg.proxies_texto || "");
    setNombreNuevoEscenario(esc.nombre);
    if (cfg.credenciales_texto || cfg.proxies_texto) setShowAdvanced(true);
  };

  const handleGuardarEscenario = async () => {
    const nombre = nombreNuevoEscenario.trim();
    if (!nombre) {
      setError("Escribí un nombre para guardar el escenario.");
      return;
    }
    setSavingEscenario(true);
    setError("");
    try {
      const existing = escenarios.find(
        (e) => e.id === Number(escenarioSeleccionado) && e.nombre === nombre
      );
      const saved = await guardarEscenarioBot(casoId, {
        escenario_id: existing ? existing.id : null,
        nombre,
        config_json: {
          cantidad_bots: Number(cantidadBots) || 3,
          concurrencia_max: Number(concurrenciaMax) || 3,
          ramp_up_ms: Number(rampUpMs) || 0,
          perfiles_red: selectedNetworks,
          ubicaciones: selectedGeos,
          dispositivos: selectedDevices,
          credenciales_texto: credencialesTexto,
          proxies_texto: proxiesTexto,
        },
      });
      const updated = await listarEscenariosBot(casoId);
      setEscenarios(updated);
      setEscenarioSeleccionado(saved.id);
      setConfigMsg(`Escenario "${saved.nombre}" guardado en base de datos.`);
    } catch (err) {
      setError(err?.response?.data?.detail || "No se pudo guardar el escenario.");
    } finally {
      setSavingEscenario(false);
    }
  };

  const handleEliminarEscenario = async () => {
    if (!escenarioSeleccionado) return;
    setSavingEscenario(true);
    setError("");
    try {
      await eliminarEscenarioBot(Number(escenarioSeleccionado));
      const updated = await listarEscenariosBot(casoId);
      setEscenarios(updated);
      setEscenarioSeleccionado("");
      setNombreNuevoEscenario("");
    } catch (err) {
      setError(err?.response?.data?.detail || "No se pudo eliminar el escenario.");
    } finally {
      setSavingEscenario(false);
    }
  };

  // ============================================================
  // CRUD DE PERFILES Y LÍMITES EN BD
  // ============================================================
  const handleGuardarLimites = async () => {
    setSavingConfig(true);
    setError("");
    setConfigMsg("");
    try {
      const updated = await actualizarLimitesBot({
        max_playwright: Number(limitesForm.max_playwright),
        max_concurrencia_playwright: Number(limitesForm.max_concurrencia_playwright),
        max_api: Number(limitesForm.max_api),
        max_concurrencia_api: Number(limitesForm.max_concurrencia_api),
        max_ramp_up_ms: Number(limitesForm.max_ramp_up_ms),
      });
      setLimitesForm(updated);
      setPresets((prev) => ({ ...prev, limites: updated }));
      setConfigMsg("Límites actualizados en PostgreSQL (/administracion/parametros).");
    } catch (err) {
      setError(err?.response?.data?.detail || "No se pudieron actualizar los límites.");
    } finally {
      setSavingConfig(false);
    }
  };

  const handleCrearPerfil = async () => {
    if (!nuevoPerfil.etiqueta.trim()) {
      setError("La etiqueta del perfil es obligatoria.");
      return;
    }
    setSavingConfig(true);
    setError("");
    setConfigMsg("");
    try {
      let config_json = {};
      if (tipoCatalogo === "red") {
        config_json = {
          latency_ms: Number(nuevoPerfil.latency_ms) || 0,
          download_kbps: Number(nuevoPerfil.download_kbps),
          upload_kbps: Number(nuevoPerfil.upload_kbps),
        };
      } else if (tipoCatalogo === "ubicacion") {
        config_json = {
          latitude: Number(nuevoPerfil.latitude),
          longitude: Number(nuevoPerfil.longitude),
          timezone: (nuevoPerfil.timezone || "America/Argentina/Tucuman").trim(),
          locale: (nuevoPerfil.locale || "es-AR").trim(),
        };
      } else {
        config_json = {
          viewport: {
            width: Number(nuevoPerfil.width) || 1366,
            height: Number(nuevoPerfil.height) || 820,
          },
          user_agent: nuevoPerfil.user_agent.trim() || null,
          is_mobile: Boolean(nuevoPerfil.is_mobile),
        };
      }

      if (editingPerfilId) {
        await actualizarPerfilBot(editingPerfilId, {
          etiqueta: nuevoPerfil.etiqueta.trim(),
          config_json,
        });
        setEditingPerfilId(null);
        setNuevoPerfil((prev) => ({ ...prev, etiqueta: "", clave: "" }));
        await cargarTodoDesdeBD();
        setConfigMsg("Perfil actualizado correctamente en la base de datos.");
      } else {
        await crearPerfilBot({
          tipo: tipoCatalogo,
          clave: nuevoPerfil.clave.trim() || null,
          etiqueta: nuevoPerfil.etiqueta.trim(),
          config_json,
          activo: true,
          orden: allPerfiles.filter((p) => p.tipo === tipoCatalogo).length + 1,
        });

        setNuevoPerfil((prev) => ({ ...prev, etiqueta: "", clave: "" }));
        await cargarTodoDesdeBD();
        setConfigMsg("Perfil agregado correctamente a la base de datos.");
      }
    } catch (err) {
      setError(err?.response?.data?.detail || "No se pudo crear el perfil.");
    } finally {
      setSavingConfig(false);
    }
  };

  const handleToggleActivoPerfil = async (perfil) => {
    setSavingConfig(true);
    setError("");
    try {
      await actualizarPerfilBot(perfil.id, { activo: !perfil.activo });
      await cargarTodoDesdeBD();
    } catch (err) {
      setError(err?.response?.data?.detail || "No se pudo actualizar el estado del perfil.");
    } finally {
      setSavingConfig(false);
    }
  };

  const handleIniciarEdicionPerfil = (p) => {
    const c = p.config_json || {};
    setTipoCatalogo(p.tipo);
    setEditingPerfilId(p.id);
    setNuevoPerfil({
      etiqueta: p.etiqueta || "",
      clave: p.clave || "",
      latency_ms: c.latency_ms ?? 0,
      download_kbps: c.download_kbps ?? -1,
      upload_kbps: c.upload_kbps ?? -1,
      latitude: c.latitude ?? -26.8083,
      longitude: c.longitude ?? -65.2176,
      timezone: c.timezone || "America/Argentina/Tucuman",
      locale: c.locale || "es-AR",
      width: c.viewport?.width ?? 1366,
      height: c.viewport?.height ?? 820,
      user_agent: c.user_agent || "",
      is_mobile: Boolean(c.is_mobile),
    });
  };

  const handleCancelarEdicionPerfil = () => {
    setEditingPerfilId(null);
    setNuevoPerfil((prev) => ({ ...prev, etiqueta: "", clave: "" }));
  };

  const abrirGestionTipo = (tipo) => {
    setEditingPerfilId(null);
    setTipoCatalogo(tipo);
    setActiveTab(1);
  };

  const handleEliminarPerfil = async (perfilId) => {
    setSavingConfig(true);
    setError("");
    try {
      await eliminarPerfilBot(perfilId);
      await cargarTodoDesdeBD();
      setConfigMsg("Perfil eliminado de la base de datos.");
    } catch (err) {
      setError(err?.response?.data?.detail || "No se pudo eliminar el perfil.");
    } finally {
      setSavingConfig(false);
    }
  };

  // ============================================================
  // LANZAR ENJAMBRE
  // ============================================================
  const handleLanzar = async () => {
    setError("");
    setConfigMsg("");
    setResultado(null);
    setRunning(true);
    try {
      const payload = {
        cantidad_bots: Number(cantidadBots) || 3,
        concurrencia_max: Number(concurrenciaMax) || 3,
        ramp_up_ms: Number(rampUpMs) || 0,
        entorno_id: entornoId ? Number(entornoId) : null,
        perfiles_red: selectedNetworks,
        ubicaciones: selectedGeos,
        dispositivos: selectedDevices,
        proxies: parseProxies(proxiesTexto),
        pool_credenciales: parseCredenciales(credencialesTexto),
      };
      const data = await ejecutarEnjambreBots(casoId, payload);
      setResultado(data);
      if (onSwarmComplete) {
        onSwarmComplete(data);
      }
    } catch (err) {
      console.error("Error lanzando enjambre de bots:", err);
      setError(
        err?.response?.data?.detail ||
          err?.message ||
          "No se pudo completar la simulación de bots."
      );
    } finally {
      setRunning(false);
    }
  };

  const resumen = resultado?.resumen;
  const tel = resultado?.telemetria;
  const lim = presets.limites || DEFAULT_LIMITS;
  const perfilesFiltrados = allPerfiles.filter((p) => p.tipo === tipoCatalogo);

  return (
    <>
      <Dialog
        open={open}
        onClose={() => !running && onClose()}
        maxWidth="lg"
        fullWidth
      >
        <DialogTitle sx={{ pb: 0.5 }}>
          <Stack direction="row" alignItems="center" justifyContent="space-between">
            <Stack direction="row" alignItems="center" spacing={1.2}>
              <SmartToyIcon color="secondary" fontSize="large" />
              <Box>
                <Typography variant="h6" fontWeight={700}>
                  Simulador de Bots / Usuarios Virtuales
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Caso #{casoId} — {casoNombre || "Caso de Prueba"} · Catálogos, límites y escenarios persistidos en BD
                </Typography>
              </Box>
            </Stack>
            <Stack direction="row" spacing={1} alignItems="center">
              <Tooltip title="Guía de Ayuda: Cómo usar y configurar el Simulador de Bots">
                <IconButton
                  color="primary"
                  size="small"
                  onClick={() => setHelpOpen(true)}
                  sx={{
                    bgcolor: isDark
                      ? "rgba(255,255,255,0.06)"
                      : "rgba(0,92,162,0.08)",
                    border: isDark
                      ? "1px solid rgba(255,255,255,0.12)"
                      : "1px solid rgba(0,92,162,0.18)",
                  }}
                >
                  <HelpOutlineIcon fontSize="small" />
                </IconButton>
              </Tooltip>
              <IconButton onClick={() => !running && onClose()} disabled={running}>
                <CloseIcon />
              </IconButton>
            </Stack>
          </Stack>

          <Tabs
            value={activeTab}
            onChange={(_, v) => setActiveTab(v)}
            sx={{ mt: 1 }}
            textColor="secondary"
            indicatorColor="secondary"
          >
            <Tab
              icon={<SmartToyIcon fontSize="small" />}
              iconPosition="start"
              label="Simular Enjambre"
              disabled={running}
              sx={{ textTransform: "none", fontWeight: 700 }}
            />
            <Tab
              icon={<SettingsIcon fontSize="small" />}
              iconPosition="start"
              label="Configurar Catálogos y Límites (BD)"
              disabled={running}
              sx={{ textTransform: "none", fontWeight: 700 }}
            />
          </Tabs>
        </DialogTitle>

        <DialogContent dividers>
          {error && (
            <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError("")}>
              {error}
            </Alert>
          )}
          {configMsg && (
            <Alert severity="success" sx={{ mb: 2 }} onClose={() => setConfigMsg("")}>
              {configMsg}
            </Alert>
          )}
          {loadingPresets && <LinearProgress sx={{ mb: 2 }} />}

          {/* ============================================================ */}
          {/* TAB 0: SIMULACIÓN DE ENJAMBRE                                */}
          {/* ============================================================ */}
          {activeTab === 0 && (
            <>
              {/* BARRA DE ESCENARIOS GUARDADOS */}
              <Paper variant="outlined" sx={{ p: 1.5, mb: 2, borderRadius: 2 }}>
                <Stack
                  direction={{ xs: "column", md: "row" }}
                  spacing={1.5}
                  alignItems={{ xs: "stretch", md: "center" }}
                >
                  <Stack direction="row" spacing={1} alignItems="center" sx={{ minWidth: 165 }}>
                    <BookmarkBorderIcon fontSize="small" color="secondary" />
                    <Typography variant="subtitle2" fontWeight={700}>
                      Escenarios Guardados
                    </Typography>
                  </Stack>

                  <FormControl size="small" sx={{ minWidth: 210 }}>
                    <InputLabel>Cargar escenario</InputLabel>
                    <Select
                      label="Cargar escenario"
                      value={escenarioSeleccionado}
                      onChange={(e) => handleAplicarEscenario(e.target.value)}
                      disabled={running || savingEscenario}
                    >
                      <MenuItem value="">
                        <em>— Nuevo / Personalizado —</em>
                      </MenuItem>
                      {escenarios.map((esc) => (
                        <MenuItem key={esc.id} value={esc.id}>
                          {esc.nombre}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>

                  <TextField
                    size="small"
                    label="Nombre para guardar"
                    placeholder="Ej: Carga 5 bots Interior"
                    value={nombreNuevoEscenario}
                    onChange={(e) => setNombreNuevoEscenario(e.target.value)}
                    disabled={running || savingEscenario}
                    sx={{ flex: 1 }}
                  />

                  <Button
                    size="small"
                    variant="outlined"
                    color="secondary"
                    startIcon={<SaveIcon />}
                    onClick={handleGuardarEscenario}
                    disabled={running || savingEscenario || !nombreNuevoEscenario.trim()}
                    sx={{ textTransform: "none", fontWeight: 700, whiteSpace: "nowrap" }}
                  >
                    Guardar
                  </Button>

                  {escenarioSeleccionado && (
                    <Tooltip title="Eliminar escenario seleccionado">
                      <IconButton
                        color="error"
                        size="small"
                        onClick={handleEliminarEscenario}
                        disabled={running || savingEscenario}
                      >
                        <DeleteOutlineIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  )}
                </Stack>
              </Paper>

              {/* CONFIGURACIÓN DEL ENJAMBRE */}
              <Paper variant="outlined" sx={{ p: 2, mb: 2, borderRadius: 2 }}>
                <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1.5 }}>
                  1. Parámetros de Concurrencia
                </Typography>
                <Grid container spacing={2}>
                  <Grid item xs={12} sm={4}>
                    <TextField
                      label="Cantidad de Bots (Usuarios Virtuales)"
                      type="number"
                      size="small"
                      fullWidth
                      value={cantidadBots}
                      onChange={(e) => setCantidadBots(e.target.value)}
                      inputProps={{ min: 1, max: Math.max(lim.max_playwright, lim.max_api) }}
                      helperText={`Máx. ${lim.max_playwright} en Playwright UI · ${lim.max_api} en API/SQL (editable en BD)`}
                      disabled={running}
                    />
                  </Grid>
                  <Grid item xs={12} sm={4}>
                    <TextField
                      label="Concurrencia Máxima (Simultáneos)"
                      type="number"
                      size="small"
                      fullWidth
                      value={concurrenciaMax}
                      onChange={(e) => setConcurrenciaMax(e.target.value)}
                      inputProps={{ min: 1, max: Math.max(lim.max_concurrencia_playwright, lim.max_concurrencia_api) }}
                      helperText={`Máx. ${lim.max_concurrencia_playwright} navegadores · ${lim.max_concurrencia_api} en API`}
                      disabled={running}
                    />
                  </Grid>
                  <Grid item xs={12} sm={4}>
                    <TextField
                      label="Ramp-up entre Bots (ms)"
                      type="number"
                      size="small"
                      fullWidth
                      value={rampUpMs}
                      onChange={(e) => setRampUpMs(e.target.value)}
                      inputProps={{ min: 0, max: lim.max_ramp_up_ms, step: 100 }}
                      helperText={`Escalona el ingreso (máx. ${lim.max_ramp_up_ms} ms)`}
                      disabled={running}
                    />
                  </Grid>
                </Grid>

                <Divider sx={{ my: 2 }} />

                {/* PERFILES DE RED */}
                <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1 }}>
                  <Stack direction="row" alignItems="center" spacing={1}>
                    <WifiIcon fontSize="small" color="primary" />
                    <Typography variant="subtitle2" fontWeight={700}>
                      2. Perfiles de Red a Distribuir (Round-Robin)
                    </Typography>
                  </Stack>
                  <Button
                    size="small"
                    variant="text"
                    startIcon={<AddIcon fontSize="small" />}
                    onClick={() => abrirGestionTipo("red")}
                    disabled={running}
                    sx={{ textTransform: "none", fontWeight: 700, py: 0 }}
                  >
                    Gestionar
                  </Button>
                </Stack>
                <Stack direction="row" flexWrap="wrap" gap={1} sx={{ mb: 2 }}>
                  {(presets.network_profiles || []).map((net) => {
                    const active = selectedNetworks.includes(net.key);
                    return (
                      <Chip
                        key={net.key}
                        label={net.label}
                        color={active ? "primary" : "default"}
                        variant={active ? "filled" : "outlined"}
                        onClick={() => !running && toggleItem(selectedNetworks, setSelectedNetworks, net.key)}
                        size="small"
                      />
                    );
                  })}
                </Stack>

                {/* UBICACIONES GEOGRÁFICAS */}
                <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1 }}>
                  <Stack direction="row" alignItems="center" spacing={1}>
                    <PublicIcon fontSize="small" color="success" />
                    <Typography variant="subtitle2" fontWeight={700}>
                      3. Ubicaciones Geográficas (GPS, Zona Horaria e Idioma)
                    </Typography>
                  </Stack>
                  <Button
                    size="small"
                    variant="text"
                    color="success"
                    startIcon={<AddIcon fontSize="small" />}
                    onClick={() => abrirGestionTipo("ubicacion")}
                    disabled={running}
                    sx={{ textTransform: "none", fontWeight: 700, py: 0 }}
                  >
                    Gestionar
                  </Button>
                </Stack>
                <Stack direction="row" flexWrap="wrap" gap={1} sx={{ mb: 2 }}>
                  {(presets.geo_presets || []).map((geo) => {
                    const active = selectedGeos.includes(geo.key);
                    return (
                      <Chip
                        key={geo.key}
                        label={geo.label}
                        color={active ? "success" : "default"}
                        variant={active ? "filled" : "outlined"}
                        onClick={() => !running && toggleItem(selectedGeos, setSelectedGeos, geo.key)}
                        size="small"
                      />
                    );
                  })}
                </Stack>

                {/* DISPOSITIVOS */}
                <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1 }}>
                  <Stack direction="row" alignItems="center" spacing={1}>
                    <DevicesIcon fontSize="small" color="secondary" />
                    <Typography variant="subtitle2" fontWeight={700}>
                      4. Dispositivos (Viewport y User-Agent en Playwright)
                    </Typography>
                  </Stack>
                  <Button
                    size="small"
                    variant="text"
                    color="secondary"
                    startIcon={<AddIcon fontSize="small" />}
                    onClick={() => abrirGestionTipo("dispositivo")}
                    disabled={running}
                    sx={{ textTransform: "none", fontWeight: 700, py: 0 }}
                  >
                    Gestionar
                  </Button>
                </Stack>
                <Stack direction="row" flexWrap="wrap" gap={1}>
                  {(presets.device_presets || []).map((dev) => {
                    const active = selectedDevices.includes(dev.key);
                    return (
                      <Chip
                        key={dev.key}
                        label={dev.label}
                        color={active ? "secondary" : "default"}
                        variant={active ? "filled" : "outlined"}
                        onClick={() => !running && toggleItem(selectedDevices, setSelectedDevices, dev.key)}
                        size="small"
                      />
                    );
                  })}
                </Stack>

                {/* OPCIONES AVANZADAS: CREDENCIALES + PROXIES */}
                <Box sx={{ mt: 2 }}>
                  <Button
                    size="small"
                    variant="text"
                    onClick={() => setShowAdvanced((v) => !v)}
                    endIcon={showAdvanced ? <ExpandLessIcon /> : <ExpandMoreIcon />}
                    sx={{ textTransform: "none", fontWeight: 700 }}
                  >
                    Opciones Avanzadas (Pool de Credenciales por Bot y Proxies IP reales)
                  </Button>
                  <Collapse in={showAdvanced}>
                    <Grid container spacing={2} sx={{ mt: 0.5 }}>
                      <Grid item xs={12} md={6}>
                        <TextField
                          label="Pool de Credenciales (email,password — 1 por línea)"
                          multiline
                          minRows={3}
                          fullWidth
                          size="small"
                          placeholder={"usuario1@org.gob.ar,Clave123\nusuario2@org.gob.ar,Clave456"}
                          value={credencialesTexto}
                          onChange={(e) => setCredencialesTexto(e.target.value)}
                          helperText="Se inyectan en {{bot_email}} y {{bot_password}} en cada bot."
                          disabled={running}
                        />
                      </Grid>
                      <Grid item xs={12} md={6}>
                        <TextField
                          label="Proxies HTTP / SOCKS5 Opcionales (1 por línea)"
                          multiline
                          minRows={3}
                          fullWidth
                          size="small"
                          placeholder={"http://usuario:pass@proxy-tucuman:8080\nsocks5://proxy-bsas:1080"}
                          value={proxiesTexto}
                          onChange={(e) => setProxiesTexto(e.target.value)}
                          helperText="Opcional: para salir con IPs reales distintas por ubicación."
                          disabled={running}
                        />
                      </Grid>
                    </Grid>
                  </Collapse>
                </Box>
              </Paper>

              {/* BARRA DE PROGRESO */}
              {running && (
                <Paper variant="outlined" sx={{ p: 2, mb: 2, borderRadius: 2 }}>
                  <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 1 }}>
                    <CircularProgress size={20} color="secondary" />
                    <Typography variant="body2" fontWeight={600}>
                      Ejecutando {cantidadBots} bots en paralelo (concurrencia {concurrenciaMax})... cada bot guarda su propia ejecución y evidencias en la base de datos.
                    </Typography>
                  </Stack>
                  <LinearProgress color="secondary" />
                </Paper>
              )}

              {/* RESULTADOS DEL ENJAMBRE */}
              {resultado && resumen && (
                <Box>
                  <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1.5 }}>
                    Resultados del Enjambre ({resumen.total_bots} bots · Entorno base: {resultado.entorno_base})
                  </Typography>

                  <Grid container spacing={1.5} sx={{ mb: 2 }}>
                    <Grid item xs={6} sm={3}>
                      <Paper variant="outlined" sx={{ p: 1.5, textAlign: "center", borderRadius: 2 }}>
                        <Typography variant="caption" color="text.secondary">
                          Tasa de Éxito
                        </Typography>
                        <Typography
                          variant="h5"
                          fontWeight={800}
                          color={resumen.fallidos === 0 ? "success.main" : "warning.main"}
                        >
                          {resumen.tasa_exito_pct}%
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {resumen.exitosos} OK / {resumen.fallidos} Fallidos
                        </Typography>
                      </Paper>
                    </Grid>
                    <Grid item xs={6} sm={3}>
                      <Paper variant="outlined" sx={{ p: 1.5, textAlign: "center", borderRadius: 2 }}>
                        <Typography variant="caption" color="text.secondary">
                          Latencia Promedio
                        </Typography>
                        <Typography variant="h5" fontWeight={800} color="primary.main">
                          {resumen.promedio_ms} ms
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          Min {resumen.min_ms} ms · Máx {resumen.max_ms} ms
                        </Typography>
                      </Paper>
                    </Grid>
                    <Grid item xs={6} sm={3}>
                      <Paper variant="outlined" sx={{ p: 1.5, textAlign: "center", borderRadius: 2 }}>
                        <Typography variant="caption" color="text.secondary">
                          Percentil 95 (P95)
                        </Typography>
                        <Typography variant="h5" fontWeight={800} color="secondary.main">
                          {resumen.p95_ms} ms
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          Total pared: {(resumen.duracion_total_ms / 1000).toFixed(1)} s
                        </Typography>
                      </Paper>
                    </Grid>
                    <Grid item xs={6} sm={3}>
                      <Paper variant="outlined" sx={{ p: 1.5, textAlign: "center", borderRadius: 2 }}>
                        <Typography variant="caption" color="text.secondary">
                          Telemetría Pico
                        </Typography>
                        <Typography variant="h6" fontWeight={800} color="info.main">
                          CPU {tel?.cpu_max_pct ?? "-"}% · RAM {tel?.ram_max_pct ?? "-"}%
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          PG Conexiones: {tel?.pg_conexiones_activas_max ?? "-"} activas
                        </Typography>
                      </Paper>
                    </Grid>
                  </Grid>

                  <Grid container spacing={2} sx={{ mb: 2 }}>
                    <Grid item xs={12} md={6}>
                      <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 0.75 }}>
                        Comparativa por Perfil de Red
                      </Typography>
                      <TableContainer component={Paper} variant="outlined">
                        <Table size="small">
                          <TableHead>
                            <TableRow>
                              <TableCell>Red</TableCell>
                              <TableCell align="center">OK / Total</TableCell>
                              <TableCell align="right">Prom (ms)</TableCell>
                              <TableCell align="right">P95 (ms)</TableCell>
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {(resultado.por_red || []).map((row) => (
                              <TableRow key={row.key}>
                                <TableCell>{row.label}</TableCell>
                                <TableCell align="center">
                                  <Chip
                                    size="small"
                                    label={`${row.exitosos}/${row.total}`}
                                    color={row.fallidos === 0 ? "success" : "warning"}
                                  />
                                </TableCell>
                                <TableCell align="right">{row.promedio_ms}</TableCell>
                                <TableCell align="right">{row.p95_ms}</TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </TableContainer>
                    </Grid>

                    <Grid item xs={12} md={6}>
                      <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 0.75 }}>
                        Comparativa por Ubicación Geográfica
                      </Typography>
                      <TableContainer component={Paper} variant="outlined">
                        <Table size="small">
                          <TableHead>
                            <TableRow>
                              <TableCell>Ubicación</TableCell>
                              <TableCell align="center">OK / Total</TableCell>
                              <TableCell align="right">Prom (ms)</TableCell>
                              <TableCell align="right">P95 (ms)</TableCell>
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {(resultado.por_ubicacion || []).map((row) => (
                              <TableRow key={row.key}>
                                <TableCell>{row.label}</TableCell>
                                <TableCell align="center">
                                  <Chip
                                    size="small"
                                    label={`${row.exitosos}/${row.total}`}
                                    color={row.fallidos === 0 ? "success" : "warning"}
                                  />
                                </TableCell>
                                <TableCell align="right">{row.promedio_ms}</TableCell>
                                <TableCell align="right">{row.p95_ms}</TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </TableContainer>
                    </Grid>
                  </Grid>

                  <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 0.75 }}>
                    Detalle Individual por Bot Virtual
                  </Typography>
                  <TableContainer component={Paper} variant="outlined">
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>Bot</TableCell>
                          <TableCell>Red</TableCell>
                          <TableCell>Ubicación</TableCell>
                          <TableCell>Dispositivo</TableCell>
                          <TableCell align="center">Pasos</TableCell>
                          <TableCell align="right">Duración</TableCell>
                          <TableCell align="center">Estado</TableCell>
                          <TableCell align="center">Inspeccionar</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {(resultado.bots || []).map((bot) => (
                          <TableRow key={bot.bot_id} hover>
                            <TableCell>
                              <Typography variant="body2" fontWeight={700}>
                                Bot #{bot.bot_id}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                {bot.credencial}
                              </Typography>
                            </TableCell>
                            <TableCell>{bot.network_profile.toUpperCase()}</TableCell>
                            <TableCell>{bot.geo_label}</TableCell>
                            <TableCell>{bot.device_label}</TableCell>
                            <TableCell align="center">
                              {bot.pasos_ok}/{bot.pasos_total}
                            </TableCell>
                            <TableCell align="right">{bot.duracion_ms} ms</TableCell>
                            <TableCell align="center">
                              <Tooltip title={bot.error_resumen || "Ejecución exitosa"}>
                                <Chip
                                  size="small"
                                  icon={bot.exitoso ? <CheckCircleIcon /> : <ErrorIcon />}
                                  label={bot.exitoso ? "OK" : bot.estado}
                                  color={bot.exitoso ? "success" : "error"}
                                />
                              </Tooltip>
                            </TableCell>
                            <TableCell align="center">
                              {bot.ejecucion_id ? (
                                <Button
                                  size="small"
                                  variant="outlined"
                                  endIcon={<OpenInNewIcon fontSize="small" />}
                                  onClick={() => onSelectEjecucion && onSelectEjecucion(bot.ejecucion_id)}
                                  sx={{ textTransform: "none" }}
                                >
                                  Ej. #{bot.ejecucion_id}
                                </Button>
                              ) : (
                                "-"
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </Box>
              )}
            </>
          )}

          {/* ============================================================ */}
          {/* TAB 1: CONFIGURACIÓN EDITABLE EN BASE DE DATOS               */}
          {/* ============================================================ */}
          {activeTab === 1 && (
            <Stack spacing={2.5}>
              {/* LÍMITES DE SEGURIDAD */}
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1 }}>
                  Límites de Seguridad del Servidor (tabla <code>parametro</code> — categoría BOTS)
                </Typography>
                <Grid container spacing={1.5} alignItems="center">
                  <Grid item xs={6} sm={4} md={2.2}>
                    <TextField
                      size="small"
                      type="number"
                      fullWidth
                      label="Máx Bots Playwright"
                      value={limitesForm.max_playwright}
                      onChange={(e) => setLimitesForm((p) => ({ ...p, max_playwright: e.target.value }))}
                      inputProps={{ min: 1, max: 50 }}
                    />
                  </Grid>
                  <Grid item xs={6} sm={4} md={2.2}>
                    <TextField
                      size="small"
                      type="number"
                      fullWidth
                      label="Conc. Playwright"
                      value={limitesForm.max_concurrencia_playwright}
                      onChange={(e) => setLimitesForm((p) => ({ ...p, max_concurrencia_playwright: e.target.value }))}
                      inputProps={{ min: 1, max: 20 }}
                    />
                  </Grid>
                  <Grid item xs={6} sm={4} md={2.2}>
                    <TextField
                      size="small"
                      type="number"
                      fullWidth
                      label="Máx Bots API/SQL"
                      value={limitesForm.max_api}
                      onChange={(e) => setLimitesForm((p) => ({ ...p, max_api: e.target.value }))}
                      inputProps={{ min: 1, max: 200 }}
                    />
                  </Grid>
                  <Grid item xs={6} sm={4} md={2.2}>
                    <TextField
                      size="small"
                      type="number"
                      fullWidth
                      label="Conc. API/SQL"
                      value={limitesForm.max_concurrencia_api}
                      onChange={(e) => setLimitesForm((p) => ({ ...p, max_concurrencia_api: e.target.value }))}
                      inputProps={{ min: 1, max: 50 }}
                    />
                  </Grid>
                  <Grid item xs={6} sm={4} md={1.8}>
                    <TextField
                      size="small"
                      type="number"
                      fullWidth
                      label="Máx Ramp-up"
                      value={limitesForm.max_ramp_up_ms}
                      onChange={(e) => setLimitesForm((p) => ({ ...p, max_ramp_up_ms: e.target.value }))}
                      inputProps={{ min: 0, max: 60000 }}
                    />
                  </Grid>
                  <Grid item xs={12} md={1.4}>
                    <Button
                      fullWidth
                      variant="contained"
                      color="primary"
                      size="small"
                      startIcon={<SaveIcon />}
                      onClick={handleGuardarLimites}
                      disabled={savingConfig}
                      sx={{ height: 40, textTransform: "none", fontWeight: 700 }}
                    >
                      Guardar
                    </Button>
                  </Grid>
                </Grid>
              </Paper>

              {/* CATÁLOGO EDITABLE DE REDES / UBICACIONES / DISPOSITIVOS */}
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }} flexWrap="wrap" gap={1}>
                  <Typography variant="subtitle2" fontWeight={700}>
                    Catálogo Editable en PostgreSQL (tabla <code>bot_perfil</code>)
                  </Typography>
                  <Stack direction="row" spacing={1}>
                    <Chip
                      icon={<WifiIcon />}
                      label="Redes"
                      color={tipoCatalogo === "red" ? "primary" : "default"}
                      variant={tipoCatalogo === "red" ? "filled" : "outlined"}
                      onClick={() => setTipoCatalogo("red")}
                    />
                    <Chip
                      icon={<PublicIcon />}
                      label="Ubicaciones"
                      color={tipoCatalogo === "ubicacion" ? "success" : "default"}
                      variant={tipoCatalogo === "ubicacion" ? "filled" : "outlined"}
                      onClick={() => setTipoCatalogo("ubicacion")}
                    />
                    <Chip
                      icon={<DevicesIcon />}
                      label="Dispositivos"
                      color={tipoCatalogo === "dispositivo" ? "secondary" : "default"}
                      variant={tipoCatalogo === "dispositivo" ? "filled" : "outlined"}
                      onClick={() => setTipoCatalogo("dispositivo")}
                    />
                  </Stack>
                </Stack>

                {/* FORMULARIO ALTA / EDICIÓN RÁPIDA */}
                <Paper variant="outlined" sx={{ p: 1.5, mb: 2, borderRadius: 1.5 }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                    <Typography variant="caption" fontWeight={700} color={editingPerfilId ? "primary" : "text.secondary"}>
                      {editingPerfilId
                        ? `Editando perfil #${editingPerfilId} (${nuevoPerfil.clave})`
                        : `+ Agregar nuevo perfil de ${tipoCatalogo === "red" ? "Red" : tipoCatalogo === "ubicacion" ? "Ubicación Geográfica" : "Dispositivo"}`}
                    </Typography>
                    {editingPerfilId && (
                      <Button size="small" onClick={handleCancelarEdicionPerfil} sx={{ textTransform: "none", py: 0 }}>
                        Cancelar edición
                      </Button>
                    )}
                  </Stack>
                  <Grid container spacing={1.2} alignItems="center">
                    <Grid item xs={12} sm={4}>
                      <TextField
                        size="small"
                        fullWidth
                        label="Etiqueta visible *"
                        placeholder={
                          tipoCatalogo === "red"
                            ? "Ej: Starlink Rural (40 Mbps / 45 ms)"
                            : tipoCatalogo === "ubicacion"
                            ? "Ej: Aguilares, Tucumán (AR)"
                            : "Ej: Tablet iPad (768x1024)"
                        }
                        value={nuevoPerfil.etiqueta}
                        onChange={(e) => setNuevoPerfil((p) => ({ ...p, etiqueta: e.target.value }))}
                      />
                    </Grid>

                    {tipoCatalogo === "red" && (
                      <>
                        <Grid item xs={4} sm={2}>
                          <TextField
                            size="small"
                            type="number"
                            fullWidth
                            label="Latencia (ms)"
                            value={nuevoPerfil.latency_ms}
                            onChange={(e) => setNuevoPerfil((p) => ({ ...p, latency_ms: e.target.value }))}
                          />
                        </Grid>
                        <Grid item xs={4} sm={2}>
                          <TextField
                            size="small"
                            type="number"
                            fullWidth
                            label="Bajada (Kbps)"
                            value={nuevoPerfil.download_kbps}
                            onChange={(e) => setNuevoPerfil((p) => ({ ...p, download_kbps: e.target.value }))}
                          />
                        </Grid>
                        <Grid item xs={4} sm={2}>
                          <TextField
                            size="small"
                            type="number"
                            fullWidth
                            label="Subida (Kbps)"
                            value={nuevoPerfil.upload_kbps}
                            onChange={(e) => setNuevoPerfil((p) => ({ ...p, upload_kbps: e.target.value }))}
                          />
                        </Grid>
                      </>
                    )}

                    {tipoCatalogo === "ubicacion" && (
                      <>
                        <Grid item xs={6} sm={1.5}>
                          <TextField
                            size="small"
                            type="number"
                            fullWidth
                            label="Latitud"
                            value={nuevoPerfil.latitude}
                            onChange={(e) => setNuevoPerfil((p) => ({ ...p, latitude: e.target.value }))}
                          />
                        </Grid>
                        <Grid item xs={6} sm={1.5}>
                          <TextField
                            size="small"
                            type="number"
                            fullWidth
                            label="Longitud"
                            value={nuevoPerfil.longitude}
                            onChange={(e) => setNuevoPerfil((p) => ({ ...p, longitude: e.target.value }))}
                          />
                        </Grid>
                        <Grid item xs={7} sm={2}>
                          <TextField
                            size="small"
                            fullWidth
                            label="Zona horaria"
                            value={nuevoPerfil.timezone}
                            onChange={(e) => setNuevoPerfil((p) => ({ ...p, timezone: e.target.value }))}
                          />
                        </Grid>
                        <Grid item xs={5} sm={1}>
                          <TextField
                            size="small"
                            fullWidth
                            label="Locale"
                            value={nuevoPerfil.locale}
                            onChange={(e) => setNuevoPerfil((p) => ({ ...p, locale: e.target.value }))}
                          />
                        </Grid>
                      </>
                    )}

                    {tipoCatalogo === "dispositivo" && (
                      <>
                        <Grid item xs={6} sm={1.5}>
                          <TextField
                            size="small"
                            type="number"
                            fullWidth
                            label="Ancho px"
                            value={nuevoPerfil.width}
                            onChange={(e) => setNuevoPerfil((p) => ({ ...p, width: e.target.value }))}
                          />
                        </Grid>
                        <Grid item xs={6} sm={1.5}>
                          <TextField
                            size="small"
                            type="number"
                            fullWidth
                            label="Alto px"
                            value={nuevoPerfil.height}
                            onChange={(e) => setNuevoPerfil((p) => ({ ...p, height: e.target.value }))}
                          />
                        </Grid>
                        <Grid item xs={12} sm={3}>
                          <FormControlLabel
                            control={
                              <Switch
                                size="small"
                                checked={nuevoPerfil.is_mobile}
                                onChange={(e) => setNuevoPerfil((p) => ({ ...p, is_mobile: e.target.checked }))}
                              />
                            }
                            label="Modo Móvil"
                          />
                        </Grid>
                      </>
                    )}

                    <Grid item xs={12} sm={2}>
                      <Button
                        fullWidth
                        variant="contained"
                        color={editingPerfilId ? "primary" : "secondary"}
                        size="small"
                        startIcon={editingPerfilId ? <SaveIcon /> : <AddIcon />}
                        onClick={handleCrearPerfil}
                        disabled={savingConfig || !nuevoPerfil.etiqueta.trim()}
                        sx={{ height: 40, textTransform: "none", fontWeight: 700 }}
                      >
                        {editingPerfilId ? "Guardar" : "Agregar"}
                      </Button>
                    </Grid>
                  </Grid>
                </Paper>

                {/* TABLA DE PERFILES EN BD */}
                <TableContainer component={Paper} variant="outlined">
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>Clave</TableCell>
                        <TableCell>Etiqueta</TableCell>
                        <TableCell>Parámetros Técnicos</TableCell>
                        <TableCell align="center">Activo</TableCell>
                        <TableCell align="center">Acciones</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {perfilesFiltrados.map((p) => {
                        const c = p.config_json || {};
                        let resumenCfg = "";
                        if (p.tipo === "red") {
                          resumenCfg = `Latencia: ${c.latency_ms ?? 0} ms · Bajada: ${c.download_kbps ?? -1} Kbps · Subida: ${c.upload_kbps ?? -1} Kbps`;
                        } else if (p.tipo === "ubicacion") {
                          resumenCfg = `GPS: (${c.latitude}, ${c.longitude}) · ${c.timezone || ""} · ${c.locale || ""}`;
                        } else {
                          resumenCfg = `${c.viewport?.width || 1366}x${c.viewport?.height || 820} · ${c.is_mobile ? "Móvil" : "Escritorio"}`;
                        }
                        return (
                          <TableRow key={p.id} hover selected={editingPerfilId === p.id}>
                            <TableCell>
                              <code>{p.clave}</code>
                            </TableCell>
                            <TableCell>{p.etiqueta}</TableCell>
                            <TableCell>
                              <Typography variant="caption" color="text.secondary">
                                {resumenCfg}
                              </Typography>
                            </TableCell>
                            <TableCell align="center">
                              <Switch
                                size="small"
                                checked={Boolean(p.activo)}
                                onChange={() => handleToggleActivoPerfil(p)}
                                disabled={savingConfig}
                              />
                            </TableCell>
                            <TableCell align="center">
                              <Tooltip title="Editar perfil">
                                <IconButton
                                  size="small"
                                  color="primary"
                                  onClick={() => handleIniciarEdicionPerfil(p)}
                                  disabled={savingConfig}
                                >
                                  <EditIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                              <Tooltip title="Eliminar perfil">
                                <IconButton
                                  size="small"
                                  color="error"
                                  onClick={() => handleEliminarPerfil(p.id)}
                                  disabled={savingConfig}
                                >
                                  <DeleteOutlineIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Paper>
            </Stack>
          )}
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 1.5 }}>
          <Button onClick={onClose} disabled={running}>
            Cerrar
          </Button>
          {activeTab === 0 && (
            <Button
              variant="contained"
              color="secondary"
              startIcon={
                running ? (
                  <CircularProgress size={18} color="inherit" />
                ) : (
                  <PlayArrowIcon />
                )
              }
              onClick={handleLanzar}
              disabled={running || loadingPresets}
              sx={{ fontWeight: 700, textTransform: "none" }}
            >
              {running ? "Simulando Bots..." : `Lanzar ${cantidadBots} Bots`}
            </Button>
          )}
        </DialogActions>
      </Dialog>

      {/* MODAL DE AYUDA CONTEXTUAL INSTITUCIONAL (LOS 4 PILARES) */}
      <HelpGuideModal
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
        title={AYUDA_SIMULADOR_BOTS.title}
        subtitle={AYUDA_SIMULADOR_BOTS.subtitle}
        icon={AYUDA_SIMULADOR_BOTS.icon}
        data={AYUDA_SIMULADOR_BOTS.data}
      />
    </>
  );
}
