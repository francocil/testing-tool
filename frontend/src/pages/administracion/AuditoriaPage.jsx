// ============================================================
//  AUDITORIA PAGE - ESTÁNDAR PRO ULTRA UNIFICADO (Task 156)
//  ✔ Zebra Rows ✔ Glassmorphism Unificado ✔ Micro-acciones
//  ✔ Filtro "Acción Técnica" como COMBO/SELECT
//  ✔ Ayuda Contextual Integrada (HelpGuideModal)
// ============================================================

import { useEffect, useState } from "react";
import {
  Box, Typography, Paper, TextField, Button, Grid, Chip, Accordion,
  AccordionSummary, AccordionDetails, Stack, MenuItem, CircularProgress,
  Tooltip, IconButton
} from "@mui/material";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import SearchIcon from "@mui/icons-material/Search";
import HistoryIcon from "@mui/icons-material/History";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";

import { auditoriaApi } from "../../api/auditoria";
import { getUsuarios } from "../../api/usuario";
import AuditJsonViewer from "./components/AuditJsonViewer";
import usePermission from "/src/hooks/usePermission";

// Importar Componente de Ayuda Contextual (Task 156)
import HelpGuideModal from "../../components/HelpGuideModal";

// 📚 DATOS DE AYUDA CONTEXTUAL PARA AUDITORÍA (LOS 4 PILARES)
const AYUDA_AUDITORIA = {
  title: "Trazabilidad Forense y Registro de Auditoría",
  subtitle: "Inspección inmutable de operaciones CRUD, cambios de estado y accesos",
  icon: <HistoryIcon color="primary" fontSize="large" />,
  data: {
    significado: "La Trazabilidad Forense es el registro inmutable del sistema donde se almacena cada operación realizada en la plataforma (quién, cuándo, qué recurso fue afectado y cuál fue el cambio exacto). Captura eventos de autenticación y operaciones CRUD sobre entidades críticas.",
    uso: [
      "Selecciona el Módulo / Entidad (PROYECTO, CASO_PRUEBA, PASO, API, AGENTE, PARAMETRO) para acotar la búsqueda.",
      "Filtra por el Usuario Operador responsable de la acción.",
      "Elige la Acción Técnica (CREATE, UPDATE, DELETE, login, etc.).",
      "Establece un rango de fechas (Desde / Hasta) y presiona 'Filtrar Historial'.",
      "Haz clic sobre cualquier fila para desplegar el Visor JSON y comparar los valores anteriores (old) frente a los nuevos (new)."
    ],
    donde: [
      "Supervisión de Seguridad e Inspección Forense de la Administración.",
      "Seguimiento de Cambios en definiciones de Casos de Prueba y APIs.",
      "Auditoría de Cumplimiento Institucional (RF-00.4)."
    ],
    ejemplos: [
      { titulo: "Edición de Caso de Prueba", categoria: "UPDATE", valor: "Acción: UPDATE_CASO_PRUEBA | Entidad: CASO_PRUEBA #12", desc: "Muestra el diff: porcentaje_aceptacion cambió de 80.0 a 90.0." },
      { titulo: "Creación de Agente", categoria: "CREATE", valor: "Acción: CREATE_AGENTE | Entidad: AGENTE #45", desc: "Muestra el snapshot completo de la entidad creada en formato JSON." }
    ]
  }
};

export default function AuditoriaPage() {
  const { can } = usePermission();
  const [eventos, setEventos] = useState([]);
  const [usuarios, setUsuarios] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filtros, setFiltros] = useState({
    usuario_id: "",
    accion: "",
    entidad_tipo: "",
    fecha_desde: "",
    fecha_hasta: "",
  });

  // Task 156: Ayuda Contextual
  const [openHelpGuide, setOpenHelpGuide] = useState(false);

  const ENTIDADES_AUDITABLES = [
    "PROYECTO",
    "MODULO",
    "CASO_PRUEBA",
    "PASO",
    "API",
    "AGENTE",
    "PARAMETRO"
  ];

  const cargar = async () => {
    setLoading(true);
    try {
      const cleanParams = Object.fromEntries(
        Object.entries(filtros).filter(([_, v]) => v !== "")
      );
      const res = await auditoriaApi.listar(cleanParams);
      setEventos(res.data);
    } catch (err) {
      console.error("Error cargando logs:", err);
    } finally {
      setLoading(false);
    }
  };

  const cargarUsuarios = async () => {
    try {
      const data = await getUsuarios();
      setUsuarios(data || []);
    } catch (err) {
      console.error("Error cargando usuarios para el combo:", err);
    }
  };

  useEffect(() => {
    cargar();
    cargarUsuarios();
  }, []);

  const getActionColor = (accion) => {
    if (accion.includes("CREATE")) return "success";
    if (accion.includes("UPDATE")) return "warning";
    if (accion.includes("DELETE")) return "error";
    return "info";
  };

  return (
    <Box p={3}>
      {/* ENCABEZADO DE SECCIÓN + BOTÓN DE AYUDA CONTEXTUAL (Task 156) */}
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="center"
        sx={{ mb: 3 }}
      >
        <Stack direction="row" spacing={1.5} alignItems="center">
          <HistoryIcon color="primary" fontSize="large" />
          <Typography variant="h4" fontWeight={700} color="primary">
            Trazabilidad Forense
          </Typography>
          <Tooltip title="Guía de ayuda: Trazabilidad y Auditoría">
            <IconButton color="primary" onClick={() => setOpenHelpGuide(true)} sx={{ bgcolor: "rgba(0,92,162,0.08)" }}>
              <HelpOutlineIcon fontSize="medium" />
            </IconButton>
          </Tooltip>
        </Stack>
      </Stack>

      {/* TARJETA DE FILTROS (ESTILO PRO ULTRA CON COMBOS) */}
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
          {/* Filtro: Módulo / Entidad */}
          <Grid size={{ xs: 12, sm: 6, md: 2.5 }}>
            <TextField
              fullWidth
              select
              label="Módulo"
              value={filtros.entidad_tipo}
              onChange={(e) =>
                setFiltros({ ...filtros, entidad_tipo: e.target.value })
              }
            >
              <MenuItem value="">Todos</MenuItem>
              {ENTIDADES_AUDITABLES.map((e) => (
                <MenuItem key={e} value={e}>
                  {e}
                </MenuItem>
              ))}
            </TextField>
          </Grid>

          {/* Filtro: Usuario */}
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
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

          {/* Filtro: Acción Técnica (COMBO/SELECT) */}
          <Grid size={{ xs: 12, sm: 6, md: 2.5 }}>
            <TextField
              fullWidth
              select
              label="Acción Técnica"
              value={filtros.accion}
              onChange={(e) =>
                setFiltros({ ...filtros, accion: e.target.value })
              }
            >
              <MenuItem value="">Todas</MenuItem>
              <MenuItem value="CREATE">Creación (CREATE)</MenuItem>
              <MenuItem value="UPDATE">Actualización (UPDATE)</MenuItem>
              <MenuItem value="DELETE">Eliminación (DELETE)</MenuItem>
              <MenuItem value="login">Login Exitoso (login)</MenuItem>
              <MenuItem value="login_failed">Login Fallido (login_failed)</MenuItem>
              <MenuItem value="password_reset_requested">
                Solicitud Recuperación
              </MenuItem>
              <MenuItem value="password_reset_completed">
                Recuperación Completada
              </MenuItem>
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

        <Button
          variant="contained"
          startIcon={<SearchIcon />}
          sx={{ mt: 2 }}
          onClick={cargar}
          disabled={loading}
        >
          Filtrar Historial
        </Button>
      </Paper>

      {/* LISTADO DE EVENTOS */}
      {loading ? (
        <Box textAlign="center" py={10}>
          <CircularProgress />
        </Box>
      ) : (
        eventos.map((ev) => (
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
                  sx={{ width: 180, fontWeight: 700 }}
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
        ))
      )}

      {/* MODAL DE AYUDA CONTEXTUAL INTERACTIVO (TASK 156) */}
      <HelpGuideModal
        open={openHelpGuide}
        onClose={() => setOpenHelpGuide(false)}
        title={AYUDA_AUDITORIA.title}
        subtitle={AYUDA_AUDITORIA.subtitle}
        icon={AYUDA_AUDITORIA.icon}
        data={AYUDA_AUDITORIA.data}
      />
    </Box>
  );
}
