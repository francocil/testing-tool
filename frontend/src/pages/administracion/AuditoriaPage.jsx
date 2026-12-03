// ============================================================
//  AUDITORIA PAGE - TRAZABILIDAD FORENSE 100% DINÁMICA
//  ✔ Introspección automática de todas las entidades/modelos
//  ✔ Control dinámico en caliente: GRABAR (en BD) y VER (en historial)
//  ✔ Paginación real contra el servidor (X-Total-Count)
//  ✔ Ayuda Contextual Integrada (HelpGuideModal)
// ============================================================

import { useEffect, useMemo, useState } from "react";
import {
  Box, Typography, Paper, TextField, Button, Grid, Chip, Accordion,
  AccordionSummary, AccordionDetails, Stack, MenuItem, CircularProgress,
  Tooltip, IconButton, TablePagination, Dialog, DialogTitle, DialogContent,
  DialogActions, Switch, Alert, Divider, InputAdornment
} from "@mui/material";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import SearchIcon from "@mui/icons-material/Search";
import HistoryIcon from "@mui/icons-material/History";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";
import ClearAllIcon from "@mui/icons-material/ClearAll";
import TuneIcon from "@mui/icons-material/Tune";
import CloseIcon from "@mui/icons-material/Close";
import SaveIcon from "@mui/icons-material/Save";
import FiberManualRecordIcon from "@mui/icons-material/FiberManualRecord";
import VisibilityIcon from "@mui/icons-material/Visibility";

import { auditoriaApi } from "../../api/auditoria";
import { getUsuarios } from "../../api/usuario";
import AuditJsonViewer from "./components/AuditJsonViewer";
import usePermission from "/src/hooks/usePermission";
import HelpGuideModal from "../../components/HelpGuideModal";

const PANTALLA_LABELS = {
  PROYECTO: "Proyectos",
  MODULO: "Módulos",
  CASO_PRUEBA: "Casos de Prueba",
  CASO_PRUEBA_VERSION: "Versiones de Casos",
  PASO: "Pasos de Prueba",
  PASO_ASSERT: "Aserciones de Pasos",
  EJECUCION: "Ejecuciones",
  EJECUCION_PASO: "Pasos de Ejecución",
  EJECUCION_PASO_EVIDENCIA: "Evidencias de Ejecución",
  API: "Catálogo de APIs",
  API_VERSION: "Versiones de APIs",
  AGENTE: "Agentes",
  PARAMETRO: "Parámetros",
  USUARIO: "Usuarios y Accesos",
  ROL: "Roles",
  PERMISO: "Permisos",
  ROL_PERMISO: "Roles y Permisos",
  USUARIO_ROL: "Roles de Usuarios",
  REPARTICION: "Reparticiones",
  DIRECCION: "Direcciones",
  AREA: "Áreas",
  ENTORNO: "Entornos",
  SNIPPET: "Snippets QA",
  SCHEDULER_JOB: "Tareas Programadas",
  COMENTARIO: "Comentarios",
};

const formatEntidadLabel = (ent) => {
  if (PANTALLA_LABELS[ent]) return PANTALLA_LABELS[ent];
  return ent
    .toLowerCase()
    .split("_")
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ""))
    .join(" ");
};

const AYUDA_AUDITORIA = {
  title: "Trazabilidad Forense y Registro de Auditoría",
  subtitle: "Inspección inmutable y control dinámico de acciones auditadas por entidad",
  icon: <HistoryIcon color="primary" fontSize="large" />,
  data: {
    significado:
      "La Trazabilidad Forense registra automáticamente operaciones CRUD y accesos del sistema. El motor descubre de forma dinámica todas las entidades del modelo de datos, permitiendo controlar en caliente qué acciones se graban en base de datos y cuáles se muestran en pantalla.",
    uso: [
      "Usa 'Configurar Auditoría' (requiere permiso 'parametro_editar') para activar o desactivar en caliente: GRABAR (si el backend guarda esa acción en BD) y VER (si aparece en este historial).",
      "Selecciona la Pantalla / Entidad para acotar automáticamente el combo 'Acción Técnica' a esa entidad.",
      "Filtra por Usuario Operador, Acción Técnica y rango de fechas (Desde / Hasta) y presiona 'Filtrar Historial'.",
      "Haz clic sobre cualquier fila para desplegar el Visor JSON y comparar los valores anteriores (old) frente a los nuevos (new)."
    ],
    donde: [
      "Supervisión de Seguridad e Inspección Forense de la Administración.",
      "Seguimiento de Cambios en Casos de Prueba, Ejecuciones, Usuarios, Roles y APIs.",
      "Auditoría de Cumplimiento Institucional (RF-00.4)."
    ],
    ejemplos: [
      { titulo: "Edición de Caso de Prueba", categoria: "UPDATE", valor: "Acción: UPDATE_CASO_PRUEBA | Entidad: CASO_PRUEBA #12", desc: "Muestra el diff: porcentaje_aceptacion cambió de 80.0 a 90.0." },
      { titulo: "Ejecución registrada", categoria: "CREATE", valor: "Acción: CREATE_EJECUCION | Entidad: EJECUCION #450", desc: "Registra quién lanzó la ejecución y su configuración inicial." }
    ]
  }
};

const AYUDA_CONFIG_AUDITORIA = {
  title: "Configuración Dinámica de Auditoría (Grabar vs Ver)",
  subtitle: "Control en caliente de qué eventos se registran en base de datos y cuáles se visualizan",
  icon: <TuneIcon color="primary" fontSize="large" />,
  data: {
    significado:
      "Este panel descubre automáticamente todas las entidades del modelo de datos del sistema (sin necesidad de programar ni republicar cuando se agregan tablas nuevas) y permite controlar de forma independiente la grabación y la visualización de cada acción técnica.",
    uso: [
      "Switch GRABAR (rojo): Activa o desactiva en caliente si el backend guarda nuevos registros de esa acción en la tabla de auditoría de PostgreSQL. Los cambios aplican de inmediato sin reiniciar el servidor.",
      "Switch VER (azul): Activa o desactiva si los eventos de esa acción se muestran en el historial y en el combo 'Acción Técnica'. Ocultar una acción NO borra ningún registro histórico de la base de datos.",
      "Switches en la cabecera de cada tarjeta: Activan o desactivan de una sola vez todas las acciones (CREATE, UPDATE, DELETE) de esa entidad completa.",
      "Buscador superior: Permite localizar rápidamente cualquier entidad o acción (ej: EJECUCION, ROL, USUARIO, login).",
      "Seguridad automática: Campos sensibles (password, secret, token, hash) se enmascaran automáticamente como '***' antes de guardarse. Requiere permiso 'parametro_editar' para guardar cambios."
    ],
    donde: [
      "Optimización de volumen: Desactivar 'Grabar' en entidades operativas muy frecuentes (como EJECUCION_PASO) para evitar crecimiento innecesario de la base.",
      "Limpieza visual: Mantener 'Grabar' encendido en 'login' por seguridad, pero apagar 'Ver' cuando solo querés auditar cambios CRUD.",
      "Incorporación de módulos futuros: Cualquier tabla nueva del sistema aparecerá automáticamente disponible en este panel."
    ],
    ejemplos: [
      { titulo: "Grabar ON + Ver OFF (ej. login)", categoria: "SEGURIDAD", valor: "Grabar: Sí | Ver: No", desc: "Los inicios de sesión siguen quedando guardados como respaldo forense, pero no ensucian tu vista diaria de cambios CRUD." },
      { titulo: "Grabar OFF + Ver ON", categoria: "HISTÓRICO", valor: "Grabar: No | Ver: Sí", desc: "Deja de registrar nuevos eventos a partir de ahora, pero seguís viendo los registros históricos anteriores." },
      { titulo: "Grabar ON + Ver ON (ej. EJECUCION / ROL)", categoria: "COMPLETO", valor: "Grabar: Sí | Ver: Sí", desc: "Se registran todos los eventos nuevos y se muestran inmediatamente en el historial de auditoría." }
    ]
  }
};

export default function AuditoriaPage() {
  const { can } = usePermission();
  const puedeConfigurar = can("parametro_editar");

  const [eventos, setEventos] = useState([]);
  const [totalEventos, setTotalEventos] = useState(0);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(50);
  const [usuarios, setUsuarios] = useState([]);
  const [loading, setLoading] = useState(false);

  // Catálogo dinámico de entidades y acciones descubierto desde backend
  const [catalogoPorPantalla, setCatalogoPorPantalla] = useState({});
  const [accionesVisibles, setAccionesVisibles] = useState([]);
  const [accionesGrabar, setAccionesGrabar] = useState([]);

  // Modal de configuración dinámica (Grabar / Ver)
  const [configModalOpen, setConfigModalOpen] = useState(false);
  const [draftVisibles, setDraftVisibles] = useState([]);
  const [draftGrabar, setDraftGrabar] = useState([]);
  const [busquedaConfig, setBusquedaConfig] = useState("");
  const [savingConfig, setSavingConfig] = useState(false);
  const [configFeedback, setConfigFeedback] = useState({ type: "", msg: "" });

  const [filtros, setFiltros] = useState({
    usuario_id: "",
    accion: "",
    entidad_tipo: "",
    fecha_desde: "",
    fecha_hasta: "",
  });

  const [openHelpGuide, setOpenHelpGuide] = useState(false);
  const [openConfigHelpGuide, setOpenConfigHelpGuide] = useState(false);

  const pantallasDisponibles = useMemo(
    () => Object.keys(catalogoPorPantalla),
    [catalogoPorPantalla]
  );

  // Pantallas filtradas por búsqueda dentro del modal de configuración
  const pantallasModalFiltradas = useMemo(() => {
    const q = busquedaConfig.trim().toLowerCase();
    if (!q) return pantallasDisponibles;
    return pantallasDisponibles.filter((ent) => {
      const label = formatEntidadLabel(ent).toLowerCase();
      const accs = catalogoPorPantalla[ent] || [];
      return (
        ent.toLowerCase().includes(q) ||
        label.includes(q) ||
        accs.some((a) => a.toLowerCase().includes(q))
      );
    });
  }, [pantallasDisponibles, catalogoPorPantalla, busquedaConfig]);

  // Acciones técnicas disponibles en el combo según la entidad seleccionada y las visibles
  const accionesComboDisponibles = useMemo(() => {
    const visiblesSet = new Set(accionesVisibles);
    if (filtros.entidad_tipo && catalogoPorPantalla[filtros.entidad_tipo]) {
      return catalogoPorPantalla[filtros.entidad_tipo].filter((a) =>
        visiblesSet.has(a)
      );
    }
    return [...visiblesSet].sort();
  }, [catalogoPorPantalla, accionesVisibles, filtros.entidad_tipo]);

  const totalAccionesCatalogo = useMemo(() => {
    const all = new Set();
    Object.values(catalogoPorPantalla).forEach((arr) => arr.forEach((a) => all.add(a)));
    return all.size;
  }, [catalogoPorPantalla]);

  const cargar = async (targetPage = page, targetLimit = rowsPerPage, customFiltros = filtros) => {
    setLoading(true);
    try {
      const cleanParams = Object.fromEntries(
        Object.entries(customFiltros).filter(([_, v]) => v !== "")
      );
      cleanParams.skip = targetPage * targetLimit;
      cleanParams.limit = targetLimit;

      const res = await auditoriaApi.listar(cleanParams);
      const data = Array.isArray(res.data) ? res.data : [];
      setEventos(data);

      const headerTotal = res.headers?.["x-total-count"];
      setTotalEventos(headerTotal !== undefined ? Number(headerTotal) : data.length);
    } catch (err) {
      console.error("Error cargando logs:", err);
    } finally {
      setLoading(false);
    }
  };

  const cargarCatalogo = async () => {
    try {
      const res = await auditoriaApi.obtenerCatalogoAcciones();
      setCatalogoPorPantalla(res.data?.por_pantalla || {});
      setAccionesVisibles(
        res.data?.acciones_visibles || res.data?.acciones_habilitadas || []
      );
      setAccionesGrabar(res.data?.acciones_grabar || []);
    } catch (err) {
      console.error("Error cargando catálogo de acciones:", err);
    }
  };

  const cargarUsuarios = async () => {
    try {
      const data = await getUsuarios();
      setUsuarios(Array.isArray(data) ? data : (data?.items || []));
    } catch (err) {
      console.error("Error cargando usuarios para el combo:", err);
    }
  };

  useEffect(() => {
    cargarCatalogo();
    cargarUsuarios();
    cargar(0, rowsPerPage, filtros);
  }, []);

  const handleFiltrar = () => {
    setPage(0);
    cargar(0, rowsPerPage, filtros);
  };

  const handleLimpiar = () => {
    const empty = {
      usuario_id: "",
      accion: "",
      entidad_tipo: "",
      fecha_desde: "",
      fecha_hasta: "",
    };
    setFiltros(empty);
    setPage(0);
    cargar(0, rowsPerPage, empty);
  };

  const handleChangePage = (_, newPage) => {
    setPage(newPage);
    cargar(newPage, rowsPerPage, filtros);
  };

  const handleChangeRowsPerPage = (e) => {
    const newLimit = parseInt(e.target.value, 10);
    setRowsPerPage(newLimit);
    setPage(0);
    cargar(0, newLimit, filtros);
  };

  // Gestión del Modal de Configuración Dinámica
  const handleOpenConfigModal = () => {
    setDraftVisibles([...accionesVisibles]);
    setDraftGrabar([...accionesGrabar]);
    setBusquedaConfig("");
    setConfigFeedback({ type: "", msg: "" });
    setConfigModalOpen(true);
  };

  const toggleItem = (setter, accion) => {
    setter((prev) =>
      prev.includes(accion) ? prev.filter((a) => a !== accion) : [...prev, accion]
    );
  };

  const toggleEntidad = (setter, currentList, entidad) => {
    const accionesEntidad = catalogoPorPantalla[entidad] || [];
    const todasActivas = accionesEntidad.every((a) => currentList.includes(a));
    if (todasActivas) {
      setter((prev) => prev.filter((a) => !accionesEntidad.includes(a)));
    } else {
      setter((prev) => Array.from(new Set([...prev, ...accionesEntidad])));
    }
  };

  const handleSaveConfig = async () => {
    if (!puedeConfigurar) return;
    setSavingConfig(true);
    setConfigFeedback({ type: "", msg: "" });
    try {
      const res = await auditoriaApi.guardarConfiguracionAcciones({
        acciones_visibles: draftVisibles,
        acciones_grabar: draftGrabar,
      });
      const nuevasVisibles = res.data?.acciones_visibles || [];
      const nuevasGrabar = res.data?.acciones_grabar || [];
      setAccionesVisibles(nuevasVisibles);
      setAccionesGrabar(nuevasGrabar);

      const nextFiltros =
        filtros.accion && !nuevasVisibles.includes(filtros.accion)
          ? { ...filtros, accion: "" }
          : filtros;
      setFiltros(nextFiltros);
      setPage(0);
      await cargar(0, rowsPerPage, nextFiltros);
      setConfigFeedback({
        type: "success",
        msg: "Configuración aplicada en caliente (grabación y visualización actualizadas).",
      });
      setTimeout(() => setConfigModalOpen(false), 800);
    } catch (err) {
      const msg =
        err.response?.data?.detail ||
        "No se pudo guardar la configuración de auditoría.";
      setConfigFeedback({ type: "error", msg });
    } finally {
      setSavingConfig(false);
    }
  };

  const getActionColor = (accion) => {
    if (accion.includes("CREATE")) return "success";
    if (accion.includes("UPDATE")) return "warning";
    if (accion.includes("DELETE")) return "error";
    return "info";
  };

  return (
    <Box p={3}>
      {/* ENCABEZADO DE SECCIÓN */}
      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "flex-start", sm: "center" }}
        spacing={2}
        sx={{ mb: 3 }}
      >
        <Stack direction="row" spacing={1.5} alignItems="center">
          <HistoryIcon color="primary" fontSize="large" />
          <Typography variant="h4" fontWeight={700} color="primary">
            Trazabilidad Forense
          </Typography>
          <Tooltip title="Guía de ayuda: Trazabilidad y Auditoría">
            <IconButton
              color="primary"
              onClick={() => setOpenHelpGuide(true)}
              sx={{ bgcolor: "rgba(0,92,162,0.08)" }}
            >
              <HelpOutlineIcon fontSize="medium" />
            </IconButton>
          </Tooltip>
        </Stack>

        <Tooltip
          title={
            !puedeConfigurar
              ? "Solo lectura: podés inspeccionar qué se graba y muestra, pero necesitás permiso 'parametro_editar' para modificarlo"
              : "Definir en caliente qué acciones se graban en BD y cuáles se ven en el historial"
          }
        >
          <Button
            variant="outlined"
            startIcon={<TuneIcon />}
            onClick={handleOpenConfigModal}
          >
            Configurar Auditoría ({accionesGrabar.length} grabando · {accionesVisibles.length}/{totalAccionesCatalogo} visibles)
          </Button>
        </Tooltip>
      </Stack>

      {/* TARJETA DE FILTROS */}
      <Paper
        elevation={3}
        sx={{
          p: 3,
          mb: 4,
          borderRadius: 3,
          background: (theme) =>
            theme.palette.mode === "light"
              ? "rgba(255,255,255,0.8)"
              : "rgba(30,30,30,0.8)",
          backdropFilter: "blur(10px)",
        }}
      >
        <Grid container spacing={2}>
          {/* Filtro: Pantalla / Entidad */}
          <Grid size={{ xs: 12, sm: 6, md: 2.5 }}>
            <TextField
              fullWidth
              select
              label="Pantalla / Entidad"
              value={filtros.entidad_tipo}
              onChange={(e) => {
                setFiltros({
                  ...filtros,
                  entidad_tipo: e.target.value,
                  accion: "",
                });
              }}
            >
              <MenuItem value="">Todas</MenuItem>
              {pantallasDisponibles.map((ent) => (
                <MenuItem key={ent} value={ent}>
                  {formatEntidadLabel(ent)} ({ent})
                </MenuItem>
              ))}
            </TextField>
          </Grid>

          {/* Filtro: Usuario */}
          <Grid size={{ xs: 12, sm: 6, md: 2.5 }}>
            <TextField
              fullWidth
              select
              label="Usuario"
              value={filtros.usuario_id}
              onChange={(e) =>
                setFiltros({ ...filtros, usuario_id: e.target.value })
              }
            >
              <MenuItem value="">Todos</MenuItem>
              {usuarios.map((u) => (
                <MenuItem key={u.id} value={u.id}>
                  {u.nombre}
                </MenuItem>
              ))}
            </TextField>
          </Grid>

          {/* Filtro: Acción Técnica (DINÁMICO POR ENTIDAD) */}
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <TextField
              fullWidth
              select
              label="Acción Técnica"
              value={filtros.accion}
              onChange={(e) =>
                setFiltros({ ...filtros, accion: e.target.value })
              }
            >
              <MenuItem value="">Todas las visibles</MenuItem>
              {accionesComboDisponibles.map((acc) => (
                <MenuItem key={acc} value={acc}>
                  {acc}
                </MenuItem>
              ))}
            </TextField>
          </Grid>

          {/* Filtro: Desde */}
          <Grid size={{ xs: 12, sm: 6, md: 2 }}>
            <TextField
              fullWidth
              type="date"
              label="Desde"
              InputLabelProps={{ shrink: true }}
              value={filtros.fecha_desde}
              onChange={(e) =>
                setFiltros({ ...filtros, fecha_desde: e.target.value })
              }
            />
          </Grid>

          {/* Filtro: Hasta */}
          <Grid size={{ xs: 12, sm: 6, md: 2 }}>
            <TextField
              fullWidth
              type="date"
              label="Hasta"
              InputLabelProps={{ shrink: true }}
              value={filtros.fecha_hasta}
              onChange={(e) =>
                setFiltros({ ...filtros, fecha_hasta: e.target.value })
              }
            />
          </Grid>
        </Grid>

        <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mt: 2 }}>
          <Button
            variant="contained"
            startIcon={<SearchIcon />}
            onClick={handleFiltrar}
            disabled={loading}
          >
            Filtrar Historial
          </Button>
          <Button
            variant="outlined"
            startIcon={<ClearAllIcon />}
            onClick={handleLimpiar}
            disabled={loading}
          >
            Limpiar
          </Button>
          <Chip
            label={`Total encontrados: ${totalEventos}`}
            color="primary"
            variant="outlined"
            sx={{ ml: "auto", fontWeight: 700 }}
          />
        </Stack>
      </Paper>

      {/* LISTADO DE EVENTOS */}
      {loading ? (
        <Box textAlign="center" py={10}>
          <CircularProgress />
        </Box>
      ) : eventos.length === 0 ? (
        <Paper sx={{ p: 4, textAlign: "center", borderRadius: 2 }}>
          <Typography color="text.secondary">
            No se encontraron registros de auditoría para los filtros y acciones visibles actuales.
          </Typography>
        </Paper>
      ) : (
        <>
          {eventos.map((ev) => (
            <Accordion key={ev.id} sx={{ mb: 1, borderRadius: 2 }}>
              <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                <Stack
                  direction="row"
                  spacing={2}
                  alignItems="center"
                  sx={{ width: "100%" }}
                >
                  <Typography variant="caption" sx={{ width: 150, fontWeight: 700 }}>
                    {new Date(ev.fecha).toLocaleString()}
                  </Typography>

                  <Chip
                    label={ev.accion}
                    size="small"
                    color={getActionColor(ev.accion)}
                    sx={{ width: 215, fontWeight: 700 }}
                  />

                  <Typography variant="body2">
                    <strong>{ev.entidad_tipo}</strong>{" "}
                    {ev.entidad_id ? `#${ev.entidad_id}` : ""}
                  </Typography>

                  <Typography variant="caption" sx={{ ml: "auto", opacity: 0.7 }}>
                    Usuario: {ev.usuario_nombre || "Sistema"}
                  </Typography>
                </Stack>
              </AccordionSummary>

              <AccordionDetails>
                <AuditJsonViewer data={ev.detalles} />
              </AccordionDetails>
            </Accordion>
          ))}

          <Paper sx={{ mt: 2, borderRadius: 2 }}>
            <TablePagination
              component="div"
              count={totalEventos}
              page={page}
              onPageChange={handleChangePage}
              rowsPerPage={rowsPerPage}
              onRowsPerPageChange={handleChangeRowsPerPage}
              rowsPerPageOptions={[25, 50, 100, 250]}
              labelRowsPerPage="Registros por página"
              labelDisplayedRows={({ from, to, count }) =>
                `${from}–${to} de ${count !== -1 ? count : `más de ${to}`}`
              }
            />
          </Paper>
        </>
      )}

      {/* MODAL DE CONFIGURACIÓN DINÁMICA (GRABAR EN BD + VER EN HISTORIAL) */}
      <Dialog
        open={configModalOpen}
        onClose={() => !savingConfig && setConfigModalOpen(false)}
        maxWidth="lg"
        fullWidth
      >
        <DialogTitle sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Stack direction="row" spacing={1} alignItems="center">
            <TuneIcon color="primary" />
            <Typography variant="h6" fontWeight={700}>
              Configuración Dinámica de Auditoría por Entidad
            </Typography>
          </Stack>
          <Stack direction="row" spacing={1} alignItems="center">
            <Tooltip title="Guía de ayuda: Cómo funciona Grabar vs Ver">
              <IconButton
                color="info"
                size="small"
                onClick={() => setOpenConfigHelpGuide(true)}
                sx={{ bgcolor: "rgba(0,92,162,0.08)" }}
              >
                <HelpOutlineIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <IconButton
              size="small"
              disabled={savingConfig}
              onClick={() => setConfigModalOpen(false)}
            >
              <CloseIcon />
            </IconButton>
          </Stack>
        </DialogTitle>

        <DialogContent dividers>
          {!puedeConfigurar && (
            <Alert severity="warning" sx={{ mb: 2 }}>
              <strong>Modo Solo Lectura:</strong> No poseés permiso para modificar la configuración de auditoría (requiere permiso <code>parametro_editar</code>).
            </Alert>
          )}

          {configFeedback.msg && (
            <Alert severity={configFeedback.type || "info"} sx={{ mb: 2 }}>
              {configFeedback.msg}
            </Alert>
          )}

          <Alert severity="info" sx={{ mb: 2 }}>
            <strong>Descubrimiento automático:</strong> Todas las entidades del sistema aparecen automáticamente aquí.
            <br />
            • <strong>Grabar</strong>: decide en caliente si el backend registra nuevos eventos de esa acción en PostgreSQL.
            <br />
            • <strong>Ver</strong>: decide si los eventos existentes de esa acción se muestran en esta pantalla (no borra registros).
          </Alert>

          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={2}
            alignItems={{ xs: "stretch", sm: "center" }}
            justifyContent="space-between"
            sx={{ mb: 2 }}
          >
            <TextField
              size="small"
              placeholder="Buscar entidad o acción (ej: EJECUCION, ROL, login)..."
              value={busquedaConfig}
              onChange={(e) => setBusquedaConfig(e.target.value)}
              sx={{ minWidth: { sm: 340 } }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon fontSize="small" />
                  </InputAdornment>
                ),
              }}
            />

            <Stack direction="row" spacing={1} flexWrap="wrap">
              <Button
                size="small"
                variant="outlined"
                color="error"
                disabled={!puedeConfigurar || savingConfig}
                onClick={() =>
                  setDraftGrabar(Array.from(new Set(Object.values(catalogoPorPantalla).flat())))
                }
              >
                Grabar Todas
              </Button>
              <Button
                size="small"
                variant="outlined"
                color="primary"
                disabled={!puedeConfigurar || savingConfig}
                onClick={() =>
                  setDraftVisibles(Array.from(new Set(Object.values(catalogoPorPantalla).flat())))
                }
              >
                Ver Todas
              </Button>
            </Stack>
          </Stack>

          <Grid container spacing={2}>
            {pantallasModalFiltradas.map((entidad) => {
              const acciones = catalogoPorPantalla[entidad] || [];
              const grabarCount = acciones.filter((a) => draftGrabar.includes(a)).length;
              const verCount = acciones.filter((a) => draftVisibles.includes(a)).length;
              const allGrabar = acciones.length > 0 && grabarCount === acciones.length;
              const allVer = acciones.length > 0 && verCount === acciones.length;

              return (
                <Grid key={entidad} size={{ xs: 12, md: 6 }}>
                  <Paper variant="outlined" sx={{ p: 1.75, borderRadius: 2, height: "100%" }}>
                    <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 0.5 }}>
                      <Box>
                        <Typography variant="subtitle2" fontWeight={700}>
                          {formatEntidadLabel(entidad)}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {entidad}
                        </Typography>
                      </Box>
                      <Stack direction="row" spacing={1.5} alignItems="center">
                        <Tooltip title="Activar/Desactivar GRABAR para toda esta entidad">
                          <Stack direction="row" spacing={0.25} alignItems="center">
                            <FiberManualRecordIcon sx={{ fontSize: 12, color: "error.main" }} />
                            <Typography variant="caption" fontWeight={700}>Grabar</Typography>
                            <Switch
                              size="small"
                              color="error"
                              checked={allGrabar}
                              disabled={!puedeConfigurar || savingConfig}
                              onChange={() => toggleEntidad(setDraftGrabar, draftGrabar, entidad)}
                            />
                          </Stack>
                        </Tooltip>
                        <Tooltip title="Activar/Desactivar VER para toda esta entidad">
                          <Stack direction="row" spacing={0.25} alignItems="center">
                            <VisibilityIcon sx={{ fontSize: 14, color: "primary.main" }} />
                            <Typography variant="caption" fontWeight={700}>Ver</Typography>
                            <Switch
                              size="small"
                              color="primary"
                              checked={allVer}
                              disabled={!puedeConfigurar || savingConfig}
                              onChange={() => toggleEntidad(setDraftVisibles, draftVisibles, entidad)}
                            />
                          </Stack>
                        </Tooltip>
                      </Stack>
                    </Stack>

                    <Divider sx={{ my: 1 }} />

                    <Stack spacing={0.5}>
                      {acciones.map((acc) => {
                        const isGrabar = draftGrabar.includes(acc);
                        const isVer = draftVisibles.includes(acc);
                        return (
                          <Stack
                            key={acc}
                            direction="row"
                            alignItems="center"
                            justifyContent="space-between"
                            sx={{
                              px: 1,
                              py: 0.25,
                              borderRadius: 1,
                              "&:hover": { bgcolor: "action.hover" },
                            }}
                          >
                            <Chip
                              size="small"
                              label={acc}
                              color={getActionColor(acc)}
                              variant={isGrabar || isVer ? "filled" : "outlined"}
                              sx={{ fontSize: "0.74rem", height: 22 }}
                            />
                            <Stack direction="row" spacing={2.5} alignItems="center">
                              <Tooltip title={isGrabar ? "Grabando en BD" : "No se graba en BD"}>
                                <Switch
                                  size="small"
                                  color="error"
                                  checked={isGrabar}
                                  disabled={!puedeConfigurar || savingConfig}
                                  onChange={() => toggleItem(setDraftGrabar, acc)}
                                />
                              </Tooltip>
                              <Tooltip title={isVer ? "Visible en historial" : "Oculta en historial"}>
                                <Switch
                                  size="small"
                                  color="primary"
                                  checked={isVer}
                                  disabled={!puedeConfigurar || savingConfig}
                                  onChange={() => toggleItem(setDraftVisibles, acc)}
                                />
                              </Tooltip>
                            </Stack>
                          </Stack>
                        );
                      })}
                    </Stack>
                  </Paper>
                </Grid>
              );
            })}
          </Grid>
        </DialogContent>

        <DialogActions sx={{ p: 2, px: 3 }}>
          <Button
            onClick={() => setConfigModalOpen(false)}
            disabled={savingConfig}
          >
            Cancelar
          </Button>
          <Tooltip
            title={
              !puedeConfigurar
                ? "No tenés permiso para guardar cambios (requiere 'parametro_editar')"
                : ""
            }
          >
            <span>
              <Button
                variant="contained"
                startIcon={savingConfig ? <CircularProgress size={16} color="inherit" /> : <SaveIcon />}
                disabled={!puedeConfigurar || savingConfig}
                onClick={handleSaveConfig}
              >
                {savingConfig ? "Guardando..." : "Guardar Configuración"}
              </Button>
            </span>
          </Tooltip>
        </DialogActions>
      </Dialog>

      {/* MODAL DE AYUDA CONTEXTUAL INTERACTIVO */}
      <HelpGuideModal
        open={openHelpGuide}
        onClose={() => setOpenHelpGuide(false)}
        title={AYUDA_AUDITORIA.title}
        subtitle={AYUDA_AUDITORIA.subtitle}
        icon={AYUDA_AUDITORIA.icon}
        data={AYUDA_AUDITORIA.data}
      />

      {/* MODAL DE AYUDA CONTEXTUAL PARA CONFIGURACIÓN DINÁMICA */}
      <HelpGuideModal
        open={openConfigHelpGuide}
        onClose={() => setOpenConfigHelpGuide(false)}
        title={AYUDA_CONFIG_AUDITORIA.title}
        subtitle={AYUDA_CONFIG_AUDITORIA.subtitle}
        icon={AYUDA_CONFIG_AUDITORIA.icon}
        data={AYUDA_CONFIG_AUDITORIA.data}
      />
    </Box>
  );
}
