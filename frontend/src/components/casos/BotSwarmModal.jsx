import React, { useEffect, useState } from "react";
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
  Grid,
  IconButton,
  LinearProgress,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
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

import {
  ejecutarEnjambreBots,
  getEnjambrePresets,
} from "../../api/ejecuciones";
import HelpGuideModal from "../HelpGuideModal";

const AYUDA_SIMULADOR_BOTS = {
  title: "Simulador de Bots / Usuarios Virtuales (Enjambre)",
  subtitle: "Guía paso a paso para simular múltiples usuarios en paralelo con distintas redes, ubicaciones y datos únicos",
  icon: <SmartToyIcon color="secondary" fontSize="large" />,
  data: {
    significado:
      "El Simulador de Bots (Enjambre) te permite ejecutar el mismo Caso de Prueba varias veces en paralelo simulando usuarios reales independientes. Cada Bot corre en su propia sesión aislada (sin mezclar cookies, tokens ni variables con otros bots), con su propio Perfil de Red (Fibra, 4G, 3G, 3G Lenta o 2G), su Ubicación Geográfica (coordenadas GPS, zona horaria e idioma), su Dispositivo (Desktop, Android o iPhone) y, opcionalmente, su propia credencial de acceso y Proxy IP. Además, gracias a las Variables Dinámicas ({{uuid_short}}, {{random_cuit}}, {{random_int}}, {{bot_id}}, etc.), cada bot puede guardar registros reales y únicos en el sistema evaluado sin chocar ni generar duplicados. Cada corrida individual queda guardada en el historial del caso con sus evidencias, capturas y Reporte PDF.",
    uso: [
      "PASO 1 — PREPARAR EL CASO DE PRUEBA (opcional para datos únicos): Antes de abrir este simulador, editá los pasos de tu Caso de Prueba (API o Playwright UI) y reemplazá los campos que deban ser distintos por bot usando variables dinámicas. Por ejemplo: en el login usá {{bot_email}} y {{bot_password}}; en un número de comprobante o nombre poné FACT-{{bot_id}}-{{uuid_short}}; en un CUIT usá {{random_cuit}}. Si tu caso es solo de lectura/consulta (como un login o búsqueda), podés correrlo tal cual está sin tocar nada.",
      "PASO 2 — DEFINIR CONCURRENCIA Y RAMP-UP: Elegí cuántos Bots totales querés lanzar ('Cantidad de Bots'), cuántos pueden correr al mismo instante ('Concurrencia Máxima') y el tiempo de escalonamiento ('Ramp-up ms', ej: 400 ms para que no entren todos en el mismo milisegundo). Nota de protección: si el caso abre navegadores Playwright, el límite seguro es hasta 10 bots (concurrencia 5); si es API/SQL/Script, hasta 30 bots (concurrencia 10).",
      "PASO 3 — SELECCIONAR PERFILES DE RED: Hacé clic en los chips de red que querés incluir (ej: Fibra, 4G y 3G Lenta). El orquestador los reparte en orden (Round-Robin): Bot #1 usa Fibra, Bot #2 usa 4G, Bot #3 usa 3G Lenta, Bot #4 vuelve a Fibra, etc. En Playwright emula ancho de banda y latencia real vía Chrome DevTools Protocol; en pasos API agrega el retardo RTT correspondiente.",
      "PASO 4 — ELEGIR UBICACIONES Y DISPOSITIVOS: Seleccioná una o varias ubicaciones geográficas (ej: San Miguel de Tucumán, Tafí del Valle, Concepción, Buenos Aires, Madrid) y dispositivos (Desktop, Android, iPhone). Cada bot recibe esas coordenadas GPS, zona horaria, idioma, resolución de pantalla y User-Agent.",
      "PASO 5 — OPCIONES AVANZADAS (Pool de Credenciales y Proxies): Desplegá 'Opciones Avanzadas' si necesitás que cada bot inicie sesión con un usuario distinto (cargá 1 línea por usuario con formato email,password; se inyectan en {{bot_email}} y {{bot_password}}). Si además necesitás que el sistema destino vea IPs públicas reales de distintas redes/regiones, cargá 1 URL de Proxy HTTP o SOCKS5 por línea.",
      "PASO 6 — LANZAR EL ENJAMBRE: Presioná 'Lanzar N Bots'. Verás la barra de progreso mientras los bots ejecutan en paralelo y el servidor registra la telemetría pico de CPU, RAM y conexiones activas a PostgreSQL.",
      "PASO 7 — ANALIZAR RESULTADOS Y ABRIR EVIDENCIAS: Al finalizar revisá las 4 tarjetas KPI (Tasa de Éxito %, Latencia Promedio, Percentil P95 y Telemetría Pico), compará el rendimiento en las tablas 'Por Perfil de Red' y 'Por Ubicación Geográfica', y hacé clic en el botón 'Ej. #ID' de cualquier bot para abrir su ejecución completa, capturas de pantalla y descargar su Reporte PDF."
    ],
    donde: [
      "Alta concurrente de datos (Formularios Web o APIs POST): Validar que 5 o 10 usuarios puedan cargar facturas, expedientes, turnos o reclamos al mismo tiempo sin errores 500, bloqueos de base de datos ni colisiones de clave única.",
      "Comparación de experiencia por tipo de conexión: Medir cuánto tarda exactamente una pantalla Filament/Livewire o una API para un usuario en Fibra (Capital) frente a un usuario en 3G Lenta (interior de la provincia).",
      "Pruebas de concurrencia de sesiones / Login múltiple: Verificar que múltiples usuarios autenticados al mismo tiempo (usando el Pool de Credenciales) mantengan sus sesiones aisladas sin mezclar permisos ni cookies.",
      "Pruebas multidispositivo (Responsive / Mobile vs Desktop): Comprobar que un mismo flujo Playwright funcione correctamente tanto en pantalla Desktop 1366x768 como en Android e iPhone.",
      "Validación geolocalizada o con IPs distintas: Probar sistemas sensibles a zona horaria, idioma, geolocalización del navegador o reglas de firewall/rate-limit por IP (combinado con Proxies)."
    ],
    ejemplos: [
      {
        titulo: "REFERENCIA: Variables Dinámicas disponibles en cualquier paso (API, SQL o Playwright)",
        desc: "Escribilas en URLs, Headers, Body JSON o acciones UI (fill / type). Cada bot resuelve sus propios valores automáticamente al ejecutarse:",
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
        desc: "Configurá las acciones de tu paso Playwright usando las variables del bot y generadores. Luego lanzá 4 bots en Fibra + 3G Lenta:",
        valor:
`Acciones UI en el Paso del Caso de Prueba:
  1. fill  | input[type="email"]     | {{bot_email}}
  2. fill  | input[type="password"]  | {{bot_password}}
  3. click | button[type="submit"]
  4. goto  | https://tu-sistema.gob.ar/admin/facturas/create
  5. fill  | input[name="numero"]    | 0001-{{random_int}}
  6. fill  | input[name="cuit"]      | {{random_cuit}}
  7. fill  | textarea[name="obs"]    | Carga automática {{bot_nombre}} ({{bot_red}} - {{bot_ubicacion}}) [{{uuid_short}}]
  8. click | button[type="submit"]
  9. wait_ms | 1000

Configuración en el Simulador de Bots:
  - Cantidad de Bots: 4 | Concurrencia: 2 | Ramp-up: 500 ms
  - Redes: Fibra + 3G Lenta
  - Ubicaciones: San Miguel de Tucumán + Tafí del Valle`
      },
      {
        titulo: "EJEMPLO 2: Prueba de carga API REST (POST creando registros en paralelo)",
        desc: "En un paso 'Llamada API (Automático Real)', usá variables dinámicas en el Body JSON para que 10 bots guarden datos simultáneamente:",
        valor:
`Body JSON del Paso API:
{
  "codigo_externo": "QA-BOT-{{bot_id}}-{{uuid_short}}",
  "cuit_solicitante": "{{random_cuit}}",
  "email_contacto": "{{random_email}}",
  "fecha_operacion": "{{fecha_hoy}}",
  "origen_prueba": "{{bot_ubicacion}} ({{bot_red}})"
}

Configuración en el Simulador de Bots:
  - Cantidad de Bots: 10 | Concurrencia: 5 | Ramp-up: 200 ms
  - Redes: Fibra, 4G, 3G
  - Resultado: Comparativa automática de Promedio y P95 por cada red + CPU/RAM/PG.`
      },
      {
        titulo: "EJEMPLO 3: Opciones Avanzadas — Pool de Credenciales y Proxies IP reales",
        desc: "Cómo cargar múltiples usuarios y proxies en la sección 'Opciones Avanzadas' (se reparten en orden entre los bots):",
        valor:
`Pool de Credenciales (1 usuario por línea: email,password):
  operador1@dgidd.gob.ar,ClaveSegura1$
  operador2@dgidd.gob.ar,ClaveSegura2$
  operador3@dgidd.gob.ar,ClaveSegura3$

Proxies HTTP / SOCKS5 Opcionales (1 por línea):
  http://user:pass@proxy-capital.org.ar:8080
  http://user:pass@proxy-interior.org.ar:8080
  socks5://10.6.100.50:1080

Nota: Si cargás menos credenciales o proxies que bots, se reutilizan cíclicamente (Round-Robin).`
      }
    ]
  }
};

const DEFAULT_NETWORKS = [
  { key: "fibra", label: "Fibra / LAN (100 Mbps, 5ms)" },
  { key: "4g", label: "4G LTE (20 Mbps, 40ms)" },
  { key: "3g", label: "3G Regular (1.5 Mbps, 150ms)" },
  { key: "3g_lenta", label: "3G Lenta / Interior (500 Kbps, 400ms)" },
  { key: "2g", label: "2G / Crítica (150 Kbps, 800ms)" },
];

const DEFAULT_GEOS = [
  { key: "tucuman_capital", label: "San Miguel de Tucumán, AR" },
  { key: "concepcion", label: "Concepción, Tucumán, AR" },
  { key: "tafi_del_valle", label: "Tafí del Valle, Tucumán, AR" },
  { key: "monteros", label: "Monteros, Tucumán, AR" },
  { key: "buenos_aires", label: "Buenos Aires, AR" },
  { key: "cordoba", label: "Córdoba, AR" },
  { key: "madrid", label: "Madrid, ES" },
  { key: "miami", label: "Miami, US" },
];

const DEFAULT_DEVICES = [
  { key: "desktop", label: "Desktop 1366x768" },
  { key: "mobile_android", label: "Android Mobile" },
  { key: "mobile_iphone", label: "iPhone Safari" },
];

const DEFAULT_VARS = [
  { var: "{{bot_id}}", desc: "Número de bot virtual (1, 2, 3...)" },
  { var: "{{bot_email}}", desc: "Email asignado al bot desde el Pool de Credenciales" },
  { var: "{{bot_password}}", desc: "Password asignado al bot desde el Pool de Credenciales" },
  { var: "{{bot_red}}", desc: "Perfil de red asignado al bot (fibra, 4g, 3g...)" },
  { var: "{{bot_ubicacion}}", desc: "Ubicación geográfica asignada al bot" },
  { var: "{{uuid}}", desc: "UUID v4 único por llamada" },
  { var: "{{uuid_short}}", desc: "Código aleatorio único de 8 caracteres" },
  { var: "{{timestamp}}", desc: "Marca de tiempo Unix en segundos" },
  { var: "{{fecha_hoy}}", desc: "Fecha actual YYYY-MM-DD" },
  { var: "{{random_int}}", desc: "Número aleatorio de 6 dígitos" },
  { var: "{{random_cuit}}", desc: "CUIT sintético válido aleatorio (XX-XXXXXXXX-X)" },
  { var: "{{random_email}}", desc: "Email sintético único (bot_xxxx@qa.local)" },
];

export default function BotSwarmModal({
  open,
  onClose,
  casoId,
  casoNombre,
  entornoId,
  onSwarmComplete,
  onSelectEjecucion,
}) {
  const [presets, setPresets] = useState({
    network_profiles: DEFAULT_NETWORKS,
    geo_presets: DEFAULT_GEOS,
    device_presets: DEFAULT_DEVICES,
    variables_dinamicas: DEFAULT_VARS,
  });

  const [cantidadBots, setCantidadBots] = useState(3);
  const [concurrenciaMax, setConcurrenciaMax] = useState(3);
  const [rampUpMs, setRampUpMs] = useState(400);
  const [selectedNetworks, setSelectedNetworks] = useState(["fibra", "4g", "3g"]);
  const [selectedGeos, setSelectedGeos] = useState(["tucuman_capital", "tafi_del_valle"]);
  const [selectedDevices, setSelectedDevices] = useState(["desktop"]);
  const [credencialesTexto, setCredencialesTexto] = useState("");
  const [proxiesTexto, setProxiesTexto] = useState("");
  const [showAdvanced, setShowAdvanced] = useState(false);

  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");
  const [resultado, setResultado] = useState(null);
  const [helpOpen, setHelpOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError("");
    getEnjambrePresets()
      .then((data) => {
        if (data && data.network_profiles) {
          setPresets(data);
        }
      })
      .catch(() => {
        // Mantiene presets por defecto si falla la consulta
      });
  }, [open]);

  const toggleItem = (list, setList, key) => {
    if (list.includes(key)) {
      if (list.length === 1) return; // Siempre dejar al menos 1 seleccionado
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

  const handleLanzar = async () => {
    setError("");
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

  return (
    <>
      <Dialog
        open={open}
        onClose={() => !running && onClose()}
        maxWidth="lg"
        fullWidth
      >
        <DialogTitle sx={{ pb: 1 }}>
          <Stack direction="row" alignItems="center" justifyContent="space-between">
            <Stack direction="row" alignItems="center" spacing={1.2}>
              <SmartToyIcon color="secondary" fontSize="large" />
              <Box>
                <Typography variant="h6" fontWeight={700}>
                  Simulador de Bots / Usuarios Virtuales (Fase 1)
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Caso #{casoId} — {casoNombre || "Caso de Prueba"} · Múltiples redes, ubicaciones y datos únicos
                </Typography>
              </Box>
            </Stack>
            <Stack direction="row" spacing={1} alignItems="center">
              <Tooltip title="Abrir guía paso a paso de configuración, variables dinámicas y ejemplos">
                <Button
                  size="small"
                  variant="outlined"
                  color="info"
                  startIcon={<HelpOutlineIcon />}
                  onClick={() => setHelpOpen(true)}
                  sx={{ textTransform: "none", fontWeight: 700, borderRadius: "8px" }}
                >
                  Ayuda
                </Button>
              </Tooltip>
              <IconButton onClick={() => !running && onClose()} disabled={running}>
                <CloseIcon />
              </IconButton>
            </Stack>
          </Stack>
        </DialogTitle>

        <DialogContent dividers>
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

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
                  inputProps={{ min: 1, max: 30 }}
                  helperText="Hasta 10 si usa Playwright UI; hasta 30 en API/SQL"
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
                  inputProps={{ min: 1, max: 10 }}
                  helperText="Hasta 5 navegadores en paralelo (10 en API)"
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
                  inputProps={{ min: 0, max: 10000, step: 100 }}
                  helperText="Escalona el ingreso (ej: 400 ms por bot)"
                  disabled={running}
                />
              </Grid>
            </Grid>

            <Divider sx={{ my: 2 }} />

            {/* PERFILES DE RED */}
            <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1 }}>
              <WifiIcon fontSize="small" color="primary" />
              <Typography variant="subtitle2" fontWeight={700}>
                2. Perfiles de Red a Distribuir (Round-Robin)
              </Typography>
            </Stack>
            <Stack direction="row" flexWrap="wrap" gap={1} sx={{ mb: 2 }}>
              {(presets.network_profiles || DEFAULT_NETWORKS).map((net) => {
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
            <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1 }}>
              <PublicIcon fontSize="small" color="success" />
              <Typography variant="subtitle2" fontWeight={700}>
                3. Ubicaciones Geográficas (GPS, Zona Horaria e Idioma)
              </Typography>
            </Stack>
            <Stack direction="row" flexWrap="wrap" gap={1} sx={{ mb: 2 }}>
              {(presets.geo_presets || DEFAULT_GEOS).map((geo) => {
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
            <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1 }}>
              <DevicesIcon fontSize="small" color="secondary" />
              <Typography variant="subtitle2" fontWeight={700}>
                4. Dispositivos (Viewport y User-Agent en Playwright)
              </Typography>
            </Stack>
            <Stack direction="row" flexWrap="wrap" gap={1}>
              {(presets.device_presets || DEFAULT_DEVICES).map((dev) => {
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

              {/* KPI CARDS */}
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

              {/* DESGLOSE POR RED Y POR UBICACIÓN */}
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

              {/* DETALLE POR BOT */}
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
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 1.5 }}>
          <Button onClick={onClose} disabled={running}>
            Cerrar
          </Button>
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
            disabled={running}
            sx={{ fontWeight: 700, textTransform: "none" }}
          >
            {running ? "Simulando Bots..." : `Lanzar ${cantidadBots} Bots`}
          </Button>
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
