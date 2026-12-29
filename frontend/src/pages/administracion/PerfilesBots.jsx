import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Grid,
  IconButton,
  LinearProgress,
  Paper,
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
import PublicIcon from "@mui/icons-material/Public";
import WifiIcon from "@mui/icons-material/Wifi";
import DevicesIcon from "@mui/icons-material/Devices";
import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import SaveIcon from "@mui/icons-material/Save";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";
import RefreshIcon from "@mui/icons-material/Refresh";

import {
  actualizarLimitesBot,
  actualizarPerfilBot,
  crearPerfilBot,
  eliminarPerfilBot,
  getEnjambrePresets,
  listarPerfilesBot,
} from "../../api/ejecuciones";
import HelpGuideModal from "../../components/HelpGuideModal";

const DEFAULT_LIMITS = {
  max_playwright: 10,
  max_concurrencia_playwright: 5,
  max_api: 30,
  max_concurrencia_api: 10,
  max_ramp_up_ms: 10000,
};

const AYUDA_PERFILES_BOTS = {
  title: "Administración de Perfiles de Bots",
  subtitle: "Catálogos editables en PostgreSQL para Ubicaciones Geográficas, Redes, Dispositivos y Límites",
  icon: <SmartToyIcon color="secondary" fontSize="large" />,
  data: {
    significado:
      "Esta pantalla administra todos los catálogos que utiliza el Simulador de Bots (Enjambre) desde la base de datos PostgreSQL (tabla bot_perfil y parámetros BOT_MAX_*). Cualquier ciudad, perfil de red o dispositivo que agregues, edites, actives o desactives aquí aparece de inmediato en el modal 'Simular Bots' de todos los Casos de Prueba.",
    uso: [
      "1. ELEGIR CATEGORÍA: Usá las pestañas Ubicaciones Geográficas, Perfiles de Red o Dispositivos para administrar cada catálogo por separado.",
      "2. CREAR UN PERFIL ('+ Nuevo ...'): Completá la etiqueta visible y sus parámetros técnicos (por ejemplo, Latitud, Longitud, Zona horaria e Idioma para una nueva localidad).",
      "3. EDITAR O DESACTIVAR: Hacé clic en el ícono de lápiz para modificar nombre o parámetros técnicos, o usá el interruptor Activo para ocultarlo sin borrarlo.",
      "4. AJUSTAR LÍMITES DE SEGURIDAD: En la tarjeta superior podés modificar el máximo de bots y concurrencia permitidos según la memoria RAM del servidor."
    ],
    donde: [
      "Agregar nuevas localidades de la provincia o del país (ej: Aguilares, Banda del Río Salí, Salta, Mendoza) con sus coordenadas GPS reales.",
      "Crear perfiles de red específicos de organismos (ej: Starlink Rural, VPN Corporativa, 4G Congestionada).",
      "Agregar nuevos tamaños de pantalla o dispositivos móviles (Tablets, monitores Full HD, etc.)."
    ],
    ejemplos: [
      {
        titulo: "Ejemplo: Alta de Ubicación Geográfica (Aguilares, Tucumán)",
        desc: "Datos para crear una nueva localidad en la pestaña Ubicaciones Geográficas:",
        valor:
`Etiqueta:     Aguilares, Tucumán (AR)
Latitud:      -27.4333
Longitud:     -65.6167
Zona horaria: America/Argentina/Tucuman
Locale:       es-AR`
      },
      {
        titulo: "Ejemplo: Alta de Perfil de Red (Starlink / Satelital Rural)",
        desc: "Parámetros técnicos en milisegundos y Kbps (usá -1 para sin límite):",
        valor:
`Etiqueta:      Starlink Rural (40 Mbps / 45 ms)
Latencia (ms): 45
Bajada (Kbps): 40000
Subida (Kbps): 10000`
      }
    ]
  }
};

const EMPTY_FORM = {
  id: null,
  tipo: "ubicacion",
  clave: "",
  etiqueta: "",
  orden: 10,
  activo: true,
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
};

export default function PerfilesBots() {
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";

  const [tabTipo, setTabTipo] = useState("ubicacion");
  const [perfiles, setPerfiles] = useState([]);
  const [limites, setLimites] = useState(DEFAULT_LIMITS);
  const [busqueda, setBusqueda] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [helpOpen, setHelpOpen] = useState(false);

  const cargarDatos = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [perfilesData, presetsData] = await Promise.all([
        listarPerfilesBot(),
        getEnjambrePresets(),
      ]);
      setPerfiles(Array.isArray(perfilesData) ? perfilesData : []);
      if (presetsData?.limites) {
        setLimites(presetsData.limites);
      }
    } catch (err) {
      setError(err?.response?.data?.detail || "No se pudieron cargar los perfiles de bots.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

  const abrirNuevo = () => {
    const countTipo = perfiles.filter((p) => p.tipo === tabTipo).length;
    setForm({
      ...EMPTY_FORM,
      tipo: tabTipo,
      orden: countTipo + 1,
    });
    setDialogOpen(true);
  };

  const abrirEditar = (p) => {
    const c = p.config_json || {};
    setForm({
      id: p.id,
      tipo: p.tipo,
      clave: p.clave || "",
      etiqueta: p.etiqueta || "",
      orden: p.orden ?? 1,
      activo: Boolean(p.activo),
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
    setDialogOpen(true);
  };

  const handleGuardarPerfil = async () => {
    if (!form.etiqueta.trim()) {
      setError("La etiqueta es obligatoria.");
      return;
    }
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      let config_json = {};
      if (form.tipo === "red") {
        config_json = {
          latency_ms: Number(form.latency_ms) || 0,
          download_kbps: Number(form.download_kbps),
          upload_kbps: Number(form.upload_kbps),
        };
      } else if (form.tipo === "ubicacion") {
        config_json = {
          latitude: Number(form.latitude),
          longitude: Number(form.longitude),
          timezone: (form.timezone || "America/Argentina/Tucuman").trim(),
          locale: (form.locale || "es-AR").trim(),
        };
      } else {
        config_json = {
          viewport: {
            width: Number(form.width) || 1366,
            height: Number(form.height) || 820,
          },
          user_agent: form.user_agent.trim() || null,
          is_mobile: Boolean(form.is_mobile),
        };
      }

      if (form.id) {
        await actualizarPerfilBot(form.id, {
          etiqueta: form.etiqueta.trim(),
          config_json,
          activo: Boolean(form.activo),
          orden: Number(form.orden) || 0,
        });
        setSuccess(`Perfil "${form.etiqueta.trim()}" actualizado correctamente.`);
      } else {
        await crearPerfilBot({
          tipo: form.tipo,
          clave: form.clave.trim() || null,
          etiqueta: form.etiqueta.trim(),
          config_json,
          activo: Boolean(form.activo),
          orden: Number(form.orden) || 0,
        });
        setSuccess(`Perfil "${form.etiqueta.trim()}" creado correctamente.`);
      }
      setDialogOpen(false);
      await cargarDatos();
    } catch (err) {
      setError(err?.response?.data?.detail || "No se pudo guardar el perfil.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActivo = async (p) => {
    setSaving(true);
    setError("");
    try {
      await actualizarPerfilBot(p.id, { activo: !p.activo });
      await cargarDatos();
    } catch (err) {
      setError(err?.response?.data?.detail || "No se pudo cambiar el estado.");
    } finally {
      setSaving(false);
    }
  };

  const handleEliminar = async (p) => {
    if (!window.confirm(`¿Eliminar el perfil "${p.etiqueta}" (${p.clave})?`)) return;
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      await eliminarPerfilBot(p.id);
      setSuccess(`Perfil "${p.etiqueta}" eliminado.`);
      await cargarDatos();
    } catch (err) {
      setError(err?.response?.data?.detail || "No se pudo eliminar el perfil.");
    } finally {
      setSaving(false);
    }
  };

  const handleGuardarLimites = async () => {
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const updated = await actualizarLimitesBot({
        max_playwright: Number(limites.max_playwright),
        max_concurrencia_playwright: Number(limites.max_concurrencia_playwright),
        max_api: Number(limites.max_api),
        max_concurrencia_api: Number(limites.max_concurrencia_api),
        max_ramp_up_ms: Number(limites.max_ramp_up_ms),
      });
      setLimites(updated);
      setSuccess("Límites globales de bots guardados en PostgreSQL.");
    } catch (err) {
      setError(err?.response?.data?.detail || "No se pudieron guardar los límites.");
    } finally {
      setSaving(false);
    }
  };

  const filtrados = perfiles
    .filter((p) => p.tipo === tabTipo)
    .filter((p) => {
      const q = busqueda.trim().toLowerCase();
      if (!q) return true;
      return (
        (p.etiqueta || "").toLowerCase().includes(q) ||
        (p.clave || "").toLowerCase().includes(q)
      );
    });

  const tipoTitulo =
    tabTipo === "ubicacion"
      ? "Ubicación Geográfica"
      : tabTipo === "red"
      ? "Perfil de Red"
      : "Dispositivo";

  return (
    <Box sx={{ p: { xs: 2, md: 3 } }}>
      {/* HEADER */}
      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "flex-start", sm: "center" }}
        spacing={2}
        sx={{ mb: 2.5 }}
      >
        <Stack direction="row" spacing={1.5} alignItems="center">
          <SmartToyIcon color="secondary" sx={{ fontSize: 36 }} />
          <Box>
            <Stack direction="row" spacing={1} alignItems="center">
              <Typography variant="h5" fontWeight={800}>
                Perfiles de Bots (Redes, Ubicaciones y Dispositivos)
              </Typography>
              <Tooltip title="Guía de Ayuda: Cómo administrar los catálogos de Bots">
                <IconButton
                  color="primary"
                  size="small"
                  onClick={() => setHelpOpen(true)}
                  sx={{
                    bgcolor: isDark ? "rgba(255,255,255,0.06)" : "rgba(0,92,162,0.08)",
                    border: isDark ? "1px solid rgba(255,255,255,0.12)" : "1px solid rgba(0,92,162,0.18)",
                  }}
                >
                  <HelpOutlineIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            </Stack>
            <Typography variant="body2" color="text.secondary">
              Administrá desde PostgreSQL las ubicaciones GPS, perfiles de red, dispositivos y límites del Simulador de Bots.
            </Typography>
          </Box>
        </Stack>

        <Button
          variant="outlined"
          startIcon={<RefreshIcon />}
          onClick={cargarDatos}
          disabled={loading}
          sx={{ textTransform: "none", fontWeight: 700 }}
        >
          Actualizar
        </Button>
      </Stack>

      {loading && <LinearProgress sx={{ mb: 2 }} />}
      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError("")}>
          {error}
        </Alert>
      )}
      {success && (
        <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess("")}>
          {success}
        </Alert>
      )}

      {/* LÍMITES DE SEGURIDAD */}
      <Paper variant="outlined" sx={{ p: 2, mb: 3, borderRadius: 2.5 }}>
        <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1.5 }}>
          Límites de Seguridad del Servidor (Parámetros globales categoría BOTS)
        </Typography>
        <Grid container spacing={1.5} alignItems="center">
          <Grid item xs={6} sm={4} md={2.2}>
            <TextField
              size="small"
              type="number"
              fullWidth
              label="Máx Bots Playwright"
              value={limites.max_playwright}
              onChange={(e) => setLimites((p) => ({ ...p, max_playwright: e.target.value }))}
              inputProps={{ min: 1, max: 50 }}
            />
          </Grid>
          <Grid item xs={6} sm={4} md={2.2}>
            <TextField
              size="small"
              type="number"
              fullWidth
              label="Conc. Playwright"
              value={limites.max_concurrencia_playwright}
              onChange={(e) => setLimites((p) => ({ ...p, max_concurrencia_playwright: e.target.value }))}
              inputProps={{ min: 1, max: 20 }}
            />
          </Grid>
          <Grid item xs={6} sm={4} md={2.2}>
            <TextField
              size="small"
              type="number"
              fullWidth
              label="Máx Bots API/SQL"
              value={limites.max_api}
              onChange={(e) => setLimites((p) => ({ ...p, max_api: e.target.value }))}
              inputProps={{ min: 1, max: 200 }}
            />
          </Grid>
          <Grid item xs={6} sm={4} md={2.2}>
            <TextField
              size="small"
              type="number"
              fullWidth
              label="Conc. API/SQL"
              value={limites.max_concurrencia_api}
              onChange={(e) => setLimites((p) => ({ ...p, max_concurrencia_api: e.target.value }))}
              inputProps={{ min: 1, max: 50 }}
            />
          </Grid>
          <Grid item xs={6} sm={4} md={1.7}>
            <TextField
              size="small"
              type="number"
              fullWidth
              label="Máx Ramp-up (ms)"
              value={limites.max_ramp_up_ms}
              onChange={(e) => setLimites((p) => ({ ...p, max_ramp_up_ms: e.target.value }))}
              inputProps={{ min: 0, max: 60000 }}
            />
          </Grid>
          <Grid item xs={12} md={1.5}>
            <Button
              fullWidth
              variant="contained"
              startIcon={<SaveIcon />}
              onClick={handleGuardarLimites}
              disabled={saving}
              sx={{ height: 40, textTransform: "none", fontWeight: 700 }}
            >
              Guardar
            </Button>
          </Grid>
        </Grid>
      </Paper>

      {/* CATÁLOGOS */}
      <Paper variant="outlined" sx={{ borderRadius: 2.5, overflow: "hidden" }}>
        <Box sx={{ borderBottom: 1, borderColor: "divider", px: 2 }}>
          <Tabs
            value={tabTipo}
            onChange={(_, v) => setTabTipo(v)}
            textColor="secondary"
            indicatorColor="secondary"
          >
            <Tab
              value="ubicacion"
              icon={<PublicIcon fontSize="small" />}
              iconPosition="start"
              label={`Ubicaciones Geográficas (${perfiles.filter((p) => p.tipo === "ubicacion").length})`}
              sx={{ textTransform: "none", fontWeight: 700 }}
            />
            <Tab
              value="red"
              icon={<WifiIcon fontSize="small" />}
              iconPosition="start"
              label={`Perfiles de Red (${perfiles.filter((p) => p.tipo === "red").length})`}
              sx={{ textTransform: "none", fontWeight: 700 }}
            />
            <Tab
              value="dispositivo"
              icon={<DevicesIcon fontSize="small" />}
              iconPosition="start"
              label={`Dispositivos (${perfiles.filter((p) => p.tipo === "dispositivo").length})`}
              sx={{ textTransform: "none", fontWeight: 700 }}
            />
          </Tabs>
        </Box>

        <Box sx={{ p: 2 }}>
          <Stack
            direction={{ xs: "column", sm: "row" }}
            justifyContent="space-between"
            alignItems={{ xs: "stretch", sm: "center" }}
            spacing={1.5}
            sx={{ mb: 2 }}
          >
            <TextField
              size="small"
              placeholder={`Buscar ${tipoTitulo.toLowerCase()}...`}
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              sx={{ minWidth: 260 }}
            />
            <Button
              variant="contained"
              color="secondary"
              startIcon={<AddIcon />}
              onClick={abrirNuevo}
              sx={{ textTransform: "none", fontWeight: 700 }}
            >
              Nuevo {tipoTitulo}
            </Button>
          </Stack>

          <TableContainer component={Paper} variant="outlined">
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Orden</TableCell>
                  <TableCell>Clave</TableCell>
                  <TableCell>Etiqueta Visible</TableCell>
                  <TableCell>Parámetros Técnicos</TableCell>
                  <TableCell align="center">Activo</TableCell>
                  <TableCell align="center">Acciones</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filtrados.map((p) => {
                  const c = p.config_json || {};
                  let detalle = "";
                  if (p.tipo === "ubicacion") {
                    detalle = `GPS (${c.latitude}, ${c.longitude}) · ${c.timezone || ""} · ${c.locale || ""}`;
                  } else if (p.tipo === "red") {
                    detalle = `Latencia: ${c.latency_ms ?? 0} ms · Bajada: ${c.download_kbps ?? -1} Kbps · Subida: ${c.upload_kbps ?? -1} Kbps`;
                  } else {
                    detalle = `${c.viewport?.width || 1366}x${c.viewport?.height || 820} · ${c.is_mobile ? "Móvil" : "Escritorio"}`;
                  }
                  return (
                    <TableRow key={p.id} hover>
                      <TableCell>{p.orden}</TableCell>
                      <TableCell>
                        <Chip size="small" label={p.clave} variant="outlined" />
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" fontWeight={600}>
                          {p.etiqueta}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="caption" color="text.secondary">
                          {detalle}
                        </Typography>
                      </TableCell>
                      <TableCell align="center">
                        <Switch
                          size="small"
                          checked={Boolean(p.activo)}
                          onChange={() => handleToggleActivo(p)}
                          disabled={saving}
                        />
                      </TableCell>
                      <TableCell align="center">
                        <Tooltip title="Editar perfil">
                          <IconButton size="small" color="primary" onClick={() => abrirEditar(p)} disabled={saving}>
                            <EditIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Eliminar perfil">
                          <IconButton size="small" color="error" onClick={() => handleEliminar(p)} disabled={saving}>
                            <DeleteOutlineIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {filtrados.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} align="center" sx={{ py: 3 }}>
                      <Typography variant="body2" color="text.secondary">
                        No hay perfiles cargados en esta categoría.
                      </Typography>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Box>
      </Paper>

      {/* DIALOG CREAR / EDITAR PERFIL */}
      <Dialog open={dialogOpen} onClose={() => !saving && setDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>
          {form.id ? `Editar ${tipoTitulo}` : `Nuevo ${tipoTitulo}`}
        </DialogTitle>
        <DialogContent dividers>
          <Grid container spacing={2} sx={{ mt: 0.2 }}>
            <Grid item xs={12}>
              <TextField
                fullWidth
                size="small"
                label="Etiqueta visible *"
                value={form.etiqueta}
                onChange={(e) => setForm((f) => ({ ...f, etiqueta: e.target.value }))}
                placeholder={
                  form.tipo === "ubicacion"
                    ? "Ej: Aguilares, Tucumán (AR)"
                    : form.tipo === "red"
                    ? "Ej: Starlink Rural (40 Mbps / 45 ms)"
                    : "Ej: Tablet iPad (768x1024)"
                }
              />
            </Grid>

            {!form.id && (
              <Grid item xs={12} sm={8}>
                <TextField
                  fullWidth
                  size="small"
                  label="Clave interna (opcional, se autogenera)"
                  value={form.clave}
                  onChange={(e) => setForm((f) => ({ ...f, clave: e.target.value }))}
                  placeholder="Ej: aguilares_tucuman"
                />
              </Grid>
            )}

            <Grid item xs={12} sm={form.id ? 6 : 4}>
              <TextField
                fullWidth
                size="small"
                type="number"
                label="Orden"
                value={form.orden}
                onChange={(e) => setForm((f) => ({ ...f, orden: e.target.value }))}
              />
            </Grid>

            {form.tipo === "ubicacion" && (
              <>
                <Grid item xs={6}>
                  <TextField
                    fullWidth
                    size="small"
                    type="number"
                    label="Latitud GPS"
                    value={form.latitude}
                    onChange={(e) => setForm((f) => ({ ...f, latitude: e.target.value }))}
                  />
                </Grid>
                <Grid item xs={6}>
                  <TextField
                    fullWidth
                    size="small"
                    type="number"
                    label="Longitud GPS"
                    value={form.longitude}
                    onChange={(e) => setForm((f) => ({ ...f, longitude: e.target.value }))}
                  />
                </Grid>
                <Grid item xs={8}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Zona Horaria (IANA)"
                    value={form.timezone}
                    onChange={(e) => setForm((f) => ({ ...f, timezone: e.target.value }))}
                  />
                </Grid>
                <Grid item xs={4}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Idioma / Locale"
                    value={form.locale}
                    onChange={(e) => setForm((f) => ({ ...f, locale: e.target.value }))}
                  />
                </Grid>
              </>
            )}

            {form.tipo === "red" && (
              <>
                <Grid item xs={4}>
                  <TextField
                    fullWidth
                    size="small"
                    type="number"
                    label="Latencia (ms)"
                    value={form.latency_ms}
                    onChange={(e) => setForm((f) => ({ ...f, latency_ms: e.target.value }))}
                  />
                </Grid>
                <Grid item xs={4}>
                  <TextField
                    fullWidth
                    size="small"
                    type="number"
                    label="Bajada (Kbps)"
                    value={form.download_kbps}
                    onChange={(e) => setForm((f) => ({ ...f, download_kbps: e.target.value }))}
                    helperText="-1 = sin límite"
                  />
                </Grid>
                <Grid item xs={4}>
                  <TextField
                    fullWidth
                    size="small"
                    type="number"
                    label="Subida (Kbps)"
                    value={form.upload_kbps}
                    onChange={(e) => setForm((f) => ({ ...f, upload_kbps: e.target.value }))}
                    helperText="-1 = sin límite"
                  />
                </Grid>
              </>
            )}

            {form.tipo === "dispositivo" && (
              <>
                <Grid item xs={6}>
                  <TextField
                    fullWidth
                    size="small"
                    type="number"
                    label="Ancho Viewport (px)"
                    value={form.width}
                    onChange={(e) => setForm((f) => ({ ...f, width: e.target.value }))}
                  />
                </Grid>
                <Grid item xs={6}>
                  <TextField
                    fullWidth
                    size="small"
                    type="number"
                    label="Alto Viewport (px)"
                    value={form.height}
                    onChange={(e) => setForm((f) => ({ ...f, height: e.target.value }))}
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    size="small"
                    label="User-Agent personalizado (opcional)"
                    value={form.user_agent}
                    onChange={(e) => setForm((f) => ({ ...f, user_agent: e.target.value }))}
                  />
                </Grid>
                <Grid item xs={12}>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={Boolean(form.is_mobile)}
                        onChange={(e) => setForm((f) => ({ ...f, is_mobile: e.target.checked }))}
                      />
                    }
                    label="Emular dispositivo móvil (touch / mobile viewport)"
                  />
                </Grid>
              </>
            )}

            <Grid item xs={12}>
              <FormControlLabel
                control={
                  <Switch
                    checked={Boolean(form.activo)}
                    onChange={(e) => setForm((f) => ({ ...f, activo: e.target.checked }))}
                  />
                }
                label="Perfil activo (visible en el Simulador de Bots)"
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)} disabled={saving}>
            Cancelar
          </Button>
          <Button variant="contained" color="secondary" onClick={handleGuardarPerfil} disabled={saving}>
            {form.id ? "Guardar Cambios" : "Crear Perfil"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* AYUDA CONTEXTUAL */}
      <HelpGuideModal
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
        title={AYUDA_PERFILES_BOTS.title}
        subtitle={AYUDA_PERFILES_BOTS.subtitle}
        icon={AYUDA_PERFILES_BOTS.icon}
        data={AYUDA_PERFILES_BOTS.data}
      />
    </Box>
  );
}
