import { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Box,
  Typography,
  Paper,
  Button,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Stack,
  Tooltip,
  IconButton,
  TextField,
  MenuItem,
  InputAdornment,
  Grid,
  TablePagination,
  FormControlLabel,
  Checkbox,
  Chip,
  Alert,
  CircularProgress,
  Card,
  CardContent,
} from "@mui/material";

import SearchIcon from "@mui/icons-material/Search";
import VisibilityIcon from "@mui/icons-material/Visibility";
import FactCheckIcon from "@mui/icons-material/FactCheck";
import RefreshIcon from "@mui/icons-material/Refresh";
import BugReportIcon from "@mui/icons-material/BugReport";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import FolderIcon from "@mui/icons-material/Folder";
import ViewModuleIcon from "@mui/icons-material/ViewModule";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";
import PersonIcon from "@mui/icons-material/Person";
import TaskAltIcon from "@mui/icons-material/TaskAlt";
import HourglassEmptyIcon from "@mui/icons-material/HourglassEmpty";

import { getCasosFallidos } from "../../api/casosPrueba";
import usePermission from "/src/hooks/usePermission";
import HelpGuideModal from "../../components/HelpGuideModal";

const AYUDA_CASOS_FALLIDOS = {
  title: "Bandeja de Casos Fallidos para Desarrolladores",
  subtitle: "Guía de diagnóstico, seguimiento de incidencias y ciclo de corrección de software",
  icon: <BugReportIcon color="error" fontSize="large" />,
  data: {
    significado: (
      <Box sx={{ typography: "body2", lineHeight: 1.7 }}>
        Esta pantalla centraliza todos los <strong>Casos de Prueba con ejecuciones fallidas</strong> en el sistema,
        filtrando prioritariamente aquellos asignados a tu usuario para que puedas reproducir y resolver los defectos rápidamente.
      </Box>
    ),
    pilares: [
      {
        titulo: "1. Diagnóstico del Defecto",
        detalle: "Al hacer clic en 'Ver Caso' serás dirigido a la pantalla completa de diseño y ejecución del caso de prueba para examinar la URL, los parámetros y los asserts que fallaron."
      },
      {
        titulo: "2. Filtro por Proyecto y Módulo",
        detalle: "Utiliza los selectores superiores para aislar los casos fallidos pertenecientes a un proyecto o módulo de tu competencia directa."
      },
      {
        titulo: "3. Trazabilidad de Última Falla",
        detalle: "Cada fila muestra la fecha exacta de la última ejecución fallida, el tester responsable y el porcentaje de aceptación registrado."
      },
      {
        titulo: "4. Asignación y Re-ejecución",
        detalle: "Una vez corregido el código en tu entorno de desarrollo, el tester o tú mismo podrán re-ejecutar el caso para que vuelva al estado de éxito y salga de esta bandeja."
      }
    ],
    consejos: [
      "Los casos activos se visualizan con chip verde y los inactivos con chip rojo.",
      "Puedes desmarcar 'Mis casos asignados' si tu rol de administrador o supervisor te autoriza a inspeccionar fallas de todo el equipo.",
      "Haz clic directamente en el nombre del caso para ir a su detalle completo."
    ]
  }
};

export default function FailedCasesPage() {
  const navigate = useNavigate();
  const { user, hasRole } = usePermission();

  const [casos, setCasos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filtros
  const [filtroTexto, setFiltroTexto] = useState("");
  const [filtroProyecto, setFiltroProyecto] = useState("todos");
  const [filtroModulo, setFiltroModulo] = useState("todos");
  const [filtroEstado, setFiltroEstado] = useState("todos");
  const [filtroResolucion, setFiltroResolucion] = useState("todos");
  const [misCasos, setMisCasos] = useState(true);

  // Paginación
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // Modal de Ayuda
  const [openHelp, setOpenHelp] = useState(false);

  const esAdmin = hasRole("ADMINISTRADOR");

  // Carga de datos
  const cargarCasosFallidos = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getCasosFallidos({
        solo_asignados: misCasos,
      });
      setCasos(data || []);
    } catch (err) {
      console.error("Error al cargar casos fallidos:", err);
      setError("No se pudieron cargar los casos fallidos. Verifique su conexión y permisos.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarCasosFallidos();
  }, [misCasos]);

  // Proyectos y Módulos únicos para los dropdowns
  const proyectosDisponibles = useMemo(() => {
    const map = new Map();
    casos.forEach((c) => {
      if (c.proyecto_id && c.proyecto_nombre) {
        map.set(c.proyecto_id, c.proyecto_nombre);
      }
    });
    return Array.from(map.entries()).map(([id, nombre]) => ({ id, nombre }));
  }, [casos]);

  const modulosDisponibles = useMemo(() => {
    const map = new Map();
    casos.forEach((c) => {
      if (filtroProyecto === "todos" || c.proyecto_id === Number(filtroProyecto)) {
        if (c.modulo_id && c.modulo_nombre) {
          map.set(c.modulo_id, c.modulo_nombre);
        }
      }
    });
    return Array.from(map.entries()).map(([id, nombre]) => ({ id, nombre }));
  }, [casos, filtroProyecto]);

  // Filtrado en memoria
  const casosFiltrados = useMemo(() => {
    return casos.filter((c) => {
      // Texto: nombre, objetivo, descripcion, proyecto o modulo
      const search = filtroTexto.toLowerCase();
      const matchTexto =
        !filtroTexto ||
        (c.nombre && c.nombre.toLowerCase().includes(search)) ||
        (c.objetivo && c.objetivo.toLowerCase().includes(search)) ||
        (c.descripcion && c.descripcion.toLowerCase().includes(search)) ||
        (c.proyecto_nombre && c.proyecto_nombre.toLowerCase().includes(search)) ||
        (c.modulo_nombre && c.modulo_nombre.toLowerCase().includes(search));

      // Proyecto
      const matchProyecto =
        filtroProyecto === "todos" || c.proyecto_id === Number(filtroProyecto);

      // Módulo
      const matchModulo =
        filtroModulo === "todos" || c.modulo_id === Number(filtroModulo);

      // Estado
      const matchEstado =
        filtroEstado === "todos" ||
        c.estado?.toLowerCase() === filtroEstado.toLowerCase();

      // Resolución Dev
      const estadoRes = c.ultima_ejecucion?.estado_resolucion || "pendiente";
      const matchResolucion =
        filtroResolucion === "todos" ||
        (filtroResolucion === "resuelto_dev"
          ? estadoRes === "resuelto_dev"
          : estadoRes !== "resuelto_dev");

      return matchTexto && matchProyecto && matchModulo && matchEstado && matchResolucion;
    });
  }, [casos, filtroTexto, filtroProyecto, filtroModulo, filtroEstado, filtroResolucion]);

  const paginatedCasos = useMemo(() => {
    const start = page * rowsPerPage;
    return casosFiltrados.slice(start, start + rowsPerPage);
  }, [casosFiltrados, page, rowsPerPage]);

  // Métricas
  const totalCasos = casos.length;
  const totalActivos = useMemo(
    () => casos.filter((c) => c.estado?.toLowerCase() === "activo").length,
    [casos]
  );
  const cantProyectosAfectados = proyectosDisponibles.length;

  return (
    <Box sx={{ p: { xs: 2, md: 3 } }}>
      {/* HEADER DE PÁGINA */}
      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "flex-start", sm: "center" }}
        spacing={2}
        sx={{ mb: 3 }}
      >
        <Box>
          <Stack direction="row" spacing={1.5} alignItems="center">
            <BugReportIcon color="error" sx={{ fontSize: 36 }} />
            <Box>
              <Typography variant="h5" fontWeight={700}>
                Casos de Prueba Fallidos
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Bandeja de incidencias y defectos para desarrolladores. Visualiza y accede directamente a los casos asignados con fallas.
              </Typography>
            </Box>
          </Stack>
        </Box>

        <Stack direction="row" spacing={1.5} alignItems="center">
          <Tooltip title="Guía y Ayuda Técnica para Desarrolladores">
            <IconButton
              color="primary"
              onClick={() => setOpenHelp(true)}
              sx={{
                bgcolor: (theme) =>
                  theme.palette.mode === "dark"
                    ? "rgba(255,255,255,0.06)"
                    : "rgba(0,92,162,0.08)",
                border: (theme) =>
                  theme.palette.mode === "dark"
                    ? "1px solid rgba(255,255,255,0.12)"
                    : "1px solid rgba(0,92,162,0.2)",
              }}
            >
              <HelpOutlineIcon fontSize="small" />
            </IconButton>
          </Tooltip>

          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={cargarCasosFallidos}
            disabled={loading}
          >
            Actualizar
          </Button>
        </Stack>
      </Stack>

      {/* KPI CARDS */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card
            variant="outlined"
            sx={{
              borderRadius: 2,
              bgcolor: (theme) =>
                theme.palette.mode === "dark"
                  ? "rgba(211, 47, 47, 0.08)"
                  : "rgba(211, 47, 47, 0.04)",
              borderColor: (theme) =>
                theme.palette.mode === "dark"
                  ? "rgba(211, 47, 47, 0.3)"
                  : "rgba(211, 47, 47, 0.2)",
            }}
          >
            <CardContent sx={{ py: 2, "&:last-child": { pb: 2 } }}>
              <Typography variant="caption" color="text.secondary" fontWeight={600}>
                CASOS CON FALLA
              </Typography>
              <Typography variant="h4" fontWeight={800} color="error.main">
                {totalCasos}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {misCasos ? "Asignados a mi usuario" : "En todos los proyectos"}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card
            variant="outlined"
            sx={{
              borderRadius: 2,
              bgcolor: (theme) =>
                theme.palette.mode === "dark"
                  ? "rgba(46, 125, 50, 0.08)"
                  : "rgba(46, 125, 50, 0.04)",
              borderColor: (theme) =>
                theme.palette.mode === "dark"
                  ? "rgba(46, 125, 50, 0.3)"
                  : "rgba(46, 125, 50, 0.2)",
            }}
          >
            <CardContent sx={{ py: 2, "&:last-child": { pb: 2 } }}>
              <Typography variant="caption" color="text.secondary" fontWeight={600}>
                CASOS ACTIVOS
              </Typography>
              <Typography variant="h4" fontWeight={800} color="success.main">
                {totalActivos}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                En ciclo activo de pruebas
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card
            variant="outlined"
            sx={{
              borderRadius: 2,
              bgcolor: (theme) =>
                theme.palette.mode === "dark"
                  ? "rgba(0, 92, 162, 0.08)"
                  : "rgba(0, 92, 162, 0.04)",
              borderColor: (theme) =>
                theme.palette.mode === "dark"
                  ? "rgba(0, 92, 162, 0.3)"
                  : "rgba(0, 92, 162, 0.2)",
            }}
          >
            <CardContent sx={{ py: 2, "&:last-child": { pb: 2 } }}>
              <Typography variant="caption" color="text.secondary" fontWeight={600}>
                PROYECTOS AFECTADOS
              </Typography>
              <Typography variant="h4" fontWeight={800} color="primary.main">
                {cantProyectosAfectados}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Con defectos reportados
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card
            variant="outlined"
            sx={{
              borderRadius: 2,
              bgcolor: (theme) =>
                theme.palette.mode === "dark"
                  ? "rgba(254, 200, 0, 0.08)"
                  : "rgba(237, 108, 2, 0.04)",
              borderColor: (theme) =>
                theme.palette.mode === "dark"
                  ? "rgba(254, 200, 0, 0.3)"
                  : "rgba(237, 108, 2, 0.2)",
            }}
          >
            <CardContent sx={{ py: 2, "&:last-child": { pb: 2 } }}>
              <Typography variant="caption" color="text.secondary" fontWeight={600}>
                FILTRADOS EN PANTALLA
              </Typography>
              <Typography variant="h4" fontWeight={800} color="warning.main">
                {casosFiltrados.length}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Coincidentes con los filtros
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* CARD DE FILTROS */}
      <Paper sx={{ p: 2, mb: 3 }}>
        <Grid container spacing={2} alignItems="center">
          {/* Búsqueda por texto */}
          <Grid size={{ xs: 12, md: 4 }}>
            <TextField
              size="small"
              fullWidth
              placeholder="Buscar por caso, objetivo, proyecto o módulo..."
              value={filtroTexto}
              onChange={(e) => {
                setFiltroTexto(e.target.value);
                setPage(0);
              }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon fontSize="small" />
                  </InputAdornment>
                ),
              }}
            />
          </Grid>

          {/* Filtro Proyecto */}
          <Grid size={{ xs: 12, sm: 6, md: 2.5 }}>
            <TextField
              select
              size="small"
              fullWidth
              label="Proyecto"
              value={filtroProyecto}
              onChange={(e) => {
                setFiltroProyecto(e.target.value);
                setFiltroModulo("todos");
                setPage(0);
              }}
            >
              <MenuItem value="todos">Todos los proyectos</MenuItem>
              {proyectosDisponibles.map((p) => (
                <MenuItem key={p.id} value={p.id}>
                  {p.nombre}
                </MenuItem>
              ))}
            </TextField>
          </Grid>

          {/* Filtro Módulo */}
          <Grid size={{ xs: 12, sm: 6, md: 2.5 }}>
            <TextField
              select
              size="small"
              fullWidth
              label="Módulo"
              value={filtroModulo}
              onChange={(e) => {
                setFiltroModulo(e.target.value);
                setPage(0);
              }}
            >
              <MenuItem value="todos">Todos los módulos</MenuItem>
              {modulosDisponibles.map((m) => (
                <MenuItem key={m.id} value={m.id}>
                  {m.nombre}
                </MenuItem>
              ))}
            </TextField>
          </Grid>

          {/* Filtro Estado */}
          <Grid size={{ xs: 12, sm: 6, md: 1.5 }}>
            <TextField
              select
              size="small"
              fullWidth
              label="Estado"
              value={filtroEstado}
              onChange={(e) => {
                setFiltroEstado(e.target.value);
                setPage(0);
              }}
            >
              <MenuItem value="todos">Todos</MenuItem>
              <MenuItem value="activo">Activo</MenuItem>
              <MenuItem value="inactivo">Inactivo</MenuItem>
            </TextField>
          </Grid>

          {/* Filtro Resolución Dev */}
          <Grid size={{ xs: 12, sm: 6, md: 2 }}>
            <TextField
              select
              size="small"
              fullWidth
              label="Resolución Dev"
              value={filtroResolucion}
              onChange={(e) => {
                setFiltroResolucion(e.target.value);
                setPage(0);
              }}
            >
              <MenuItem value="todos">Todas</MenuItem>
              <MenuItem value="pendiente">Pendiente de Dev</MenuItem>
              <MenuItem value="resuelto_dev">Resuelto (Re-test)</MenuItem>
            </TextField>
          </Grid>

          {/* Checkbox Mis Casos Asignados */}
          <Grid size={{ xs: 12, sm: 6, md: 1.5 }}>
            <FormControlLabel
              control={
                <Checkbox
                  checked={misCasos}
                  onChange={(e) => {
                    setMisCasos(e.target.checked);
                    setPage(0);
                  }}
                  color="primary"
                />
              }
              label={
                <Typography variant="body2" fontWeight={600}>
                  Mis asignados
                </Typography>
              }
            />
          </Grid>
        </Grid>
      </Paper>

      {/* ALERTA DE ERROR */}
      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {/* GRILLA DE CASOS FALLIDOS */}
      <Paper sx={{ width: "100%", overflow: "hidden" }}>
        {loading ? (
          <Box sx={{ py: 8, textAlign: "center" }}>
            <CircularProgress size={40} />
            <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
              Cargando casos fallidos asignados...
            </Typography>
          </Box>
        ) : casosFiltrados.length === 0 ? (
          <Box sx={{ py: 6, textAlign: "center", px: 2 }}>
            <CheckCircleOutlineIcon color="success" sx={{ fontSize: 48, mb: 1.5 }} />
            <Typography variant="h6" fontWeight={700}>
              {casos.length === 0
                ? "¡Excelente! No hay casos de prueba fallidos pendientes."
                : "No hay casos coincidentes con los filtros seleccionados."}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, maxWidth: 500, mx: "auto" }}>
              {casos.length === 0
                ? "No se registran ejecuciones fallidas en los casos asignados a tu usuario."
                : "Intenta limpiar la búsqueda o cambiar el proyecto o módulo para ver más casos."}
            </Typography>
          </Box>
        ) : (
          <>
            <Table size="small">
              <TableHead sx={{ bgcolor: "rgba(0, 92, 162, 0.05)" }}>
                <TableRow>
                  <TableCell>
                    <strong>Proyecto</strong>
                  </TableCell>
                  <TableCell>
                    <strong>Módulo</strong>
                  </TableCell>
                  <TableCell>
                    <strong>Caso de Prueba</strong>
                  </TableCell>
                  <TableCell>
                    <strong>Estado</strong>
                  </TableCell>
                  <TableCell>
                    <strong>Última Ejecución</strong>
                  </TableCell>
                  <TableCell align="center">
                    <strong>Resolución Dev</strong>
                  </TableCell>
                  <TableCell align="center">
                    <strong>Aceptación</strong>
                  </TableCell>
                  <TableCell>
                    <strong>Asignados</strong>
                  </TableCell>
                  <TableCell align="right">
                    <strong>Acciones</strong>
                  </TableCell>
                </TableRow>
              </TableHead>

              <TableBody>
                {paginatedCasos.map((caso, index) => {
                  const ultEjec = caso.ultima_ejecucion;
                  const fechaStr = ultEjec?.fecha
                    ? new Date(ultEjec.fecha).toLocaleString("es-AR", {
                        day: "2-digit",
                        month: "2-digit",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })
                    : "-";

                  // URL de navegación obligatoria según requerimiento del usuario
                  const casoUrl = `/proyectos/${caso.proyecto_id}/modulos/${caso.modulo_id}/casos/${caso.id}`;

                  return (
                    <TableRow
                      key={caso.id}
                      hover
                      sx={{
                        backgroundColor: (theme) =>
                          index % 2 === 0
                            ? theme.palette.mode === "dark"
                              ? "rgba(255, 255, 255, 0.02)"
                              : "rgba(0, 0, 0, 0.02)"
                            : "transparent",
                        transition: "background-color 0.2s",
                      }}
                    >
                      {/* PROYECTO */}
                      <TableCell>
                        <Stack direction="row" spacing={1} alignItems="center">
                          <FolderIcon fontSize="small" color="primary" />
                          <Typography variant="body2" fontWeight={600}>
                            {caso.proyecto_nombre || `Proyecto #${caso.proyecto_id}`}
                          </Typography>
                        </Stack>
                      </TableCell>

                      {/* MÓDULO */}
                      <TableCell>
                        <Stack direction="row" spacing={1} alignItems="center">
                          <ViewModuleIcon fontSize="small" color="action" />
                          <Typography variant="body2">
                            {caso.modulo_nombre || `Módulo #${caso.modulo_id}`}
                          </Typography>
                        </Stack>
                      </TableCell>

                      {/* CASO DE PRUEBA */}
                      <TableCell>
                        <Box
                          onClick={() => navigate(casoUrl)}
                          sx={{
                            cursor: "pointer",
                            "&:hover": { textDecoration: "underline" },
                          }}
                        >
                          <Typography variant="body2" fontWeight={700} color="primary">
                            {caso.nombre}
                          </Typography>
                        </Box>
                        {caso.objetivo && (
                          <Typography
                            variant="caption"
                            color="text.secondary"
                            sx={{
                              display: "-webkit-box",
                              WebkitLineClamp: 1,
                              WebkitBoxOrient: "vertical",
                              overflow: "hidden",
                            }}
                          >
                            {caso.objetivo}
                          </Typography>
                        )}
                      </TableCell>

                      {/* ESTADO CON FORMATO CHIP PILL (Verde Activo, Rojo Inactivo) */}
                      <TableCell>
                        <Chip
                          size="small"
                          variant="outlined"
                          color={
                            caso.estado?.toLowerCase() === "activo"
                              ? "success"
                              : caso.estado?.toLowerCase() === "inactivo"
                              ? "error"
                              : "default"
                          }
                          label={
                            caso.estado
                              ? caso.estado.charAt(0).toUpperCase() +
                                caso.estado.slice(1).toLowerCase()
                              : "-"
                          }
                          sx={{
                            fontWeight: 600,
                            fontSize: "0.75rem",
                          }}
                        />
                      </TableCell>

                      {/* ÚLTIMA EJECUCIÓN (FECHA + FALLIDO) */}
                      <TableCell>
                        <Stack spacing={0.5}>
                          <Stack direction="row" spacing={1} alignItems="center">
                            <Chip
                              size="small"
                              variant="outlined"
                              color="error"
                              label="Fallido"
                              sx={{
                                fontWeight: 700,
                                fontSize: "0.7rem",
                                height: 20,
                              }}
                            />
                            <Typography variant="caption" fontWeight={600}>
                              {fechaStr}
                            </Typography>
                          </Stack>
                          {ultEjec?.usuario_nombre && (
                            <Typography variant="caption" color="text.secondary">
                              Tester: {ultEjec.usuario_nombre}
                            </Typography>
                          )}
                        </Stack>
                      </TableCell>

                      {/* RESOLUCIÓN DEV */}
                      <TableCell align="center">
                        {ultEjec?.estado_resolucion === "resuelto_dev" ? (
                          <Tooltip
                            arrow
                            title={
                              <Box sx={{ p: 0.5 }}>
                                <Typography variant="caption" fontWeight={700} display="block">
                                  Resuelto por: {ultEjec.resuelto_por_nombre || "Desarrollador"}
                                </Typography>
                                {ultEjec.fecha_resolucion && (
                                  <Typography variant="caption" display="block" sx={{ opacity: 0.85, mb: 0.5 }}>
                                    {new Date(ultEjec.fecha_resolucion).toLocaleString("es-AR")}
                                  </Typography>
                                )}
                                {ultEjec.comentario_resolucion && (
                                  <Typography variant="caption" display="block" sx={{ whiteSpace: "pre-wrap" }}>
                                    {ultEjec.comentario_resolucion}
                                  </Typography>
                                )}
                              </Box>
                            }
                          >
                            <Chip
                              size="small"
                              color="success"
                              icon={<TaskAltIcon fontSize="small" />}
                              label="Resuelto (Re-test)"
                              sx={{ fontWeight: 700, fontSize: "0.72rem" }}
                            />
                          </Tooltip>
                        ) : (
                          <Chip
                            size="small"
                            variant="outlined"
                            color="warning"
                            icon={<HourglassEmptyIcon fontSize="small" />}
                            label="Pendiente"
                            sx={{ fontWeight: 600, fontSize: "0.72rem" }}
                          />
                        )}
                      </TableCell>

                      {/* ACEPTACIÓN */}
                      <TableCell align="center">
                        <Stack spacing={0.2} alignItems="center">
                          <Typography
                            variant="body2"
                            fontWeight={700}
                            color={
                              (ultEjec?.porcentaje_aceptacion ?? 0) === 0
                                ? "error.main"
                                : "warning.main"
                            }
                          >
                            {ultEjec?.porcentaje_aceptacion != null
                              ? `${ultEjec.porcentaje_aceptacion}%`
                              : "-"}
                          </Typography>
                          {ultEjec?.pasos_totales > 0 && (
                            <Typography variant="caption" color="text.secondary">
                              {ultEjec.pasos_fallidos} / {ultEjec.pasos_totales} pasos fallados
                            </Typography>
                          )}
                        </Stack>
                      </TableCell>

                      {/* USUARIOS ASIGNADOS */}
                      <TableCell>
                        <Stack direction="row" spacing={0.5} flexWrap="wrap" sx={{ gap: 0.5 }}>
                          {caso.asignados && caso.asignados.length > 0 ? (
                            caso.asignados.map((asig) => (
                              <Tooltip key={asig.id} title={asig.email || asig.nombre}>
                                <Chip
                                  size="small"
                                  icon={<PersonIcon fontSize="small" />}
                                  label={asig.nombre}
                                  variant={asig.id === user?.id ? "filled" : "outlined"}
                                  color={asig.id === user?.id ? "primary" : "default"}
                                  sx={{
                                    fontSize: "0.7rem",
                                    height: 22,
                                    fontWeight: asig.id === user?.id ? 700 : 500,
                                  }}
                                />
                              </Tooltip>
                            ))
                          ) : (
                            <Typography variant="caption" color="text.secondary">
                              Sin asignar
                            </Typography>
                          )}
                        </Stack>
                      </TableCell>

                      {/* ACCIONES */}
                      <TableCell align="right">
                        <Stack direction="row" spacing={1} justifyContent="flex-end">
                          <Tooltip title="Ir al Caso de Prueba">
                            <Button
                              size="small"
                              variant="outlined"
                              color="primary"
                              startIcon={<VisibilityIcon fontSize="small" />}
                              onClick={() => navigate(casoUrl)}
                              sx={{
                                textTransform: "none",
                                fontWeight: 600,
                                fontSize: "0.75rem",
                                py: 0.4,
                                px: 1.2,
                              }}
                            >
                              Ver Caso
                            </Button>
                          </Tooltip>

                          {ultEjec?.id && (
                            <Tooltip title="Ver Detalle de Ejecución Fallida">
                              <IconButton
                                size="small"
                                color="error"
                                onClick={() =>
                                  navigate(`${casoUrl}/ejecucion/${ultEjec.id}`)
                                }
                                sx={{
                                  border: (theme) =>
                                    `1px solid ${
                                      theme.palette.mode === "dark"
                                        ? "rgba(211,47,47,0.3)"
                                        : "rgba(211,47,47,0.2)"
                                    }`,
                                }}
                              >
                                <FactCheckIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          )}
                        </Stack>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>

            <TablePagination
              rowsPerPageOptions={[5, 10, 25]}
              component="div"
              count={casosFiltrados.length}
              rowsPerPage={rowsPerPage}
              page={page}
              onPageChange={(_, newPage) => setPage(newPage)}
              onRowsPerPageChange={(e) => {
                setRowsPerPage(parseInt(e.target.value, 10));
                setPage(0);
              }}
              labelRowsPerPage="Filas por página"
            />
          </>
        )}
      </Paper>

      {/* MODAL DE AYUDA CONTEXTUAL */}
      <HelpGuideModal
        open={openHelp}
        onClose={() => setOpenHelp(false)}
        title={AYUDA_CASOS_FALLIDOS.title}
        subtitle={AYUDA_CASOS_FALLIDOS.subtitle}
        icon={AYUDA_CASOS_FALLIDOS.icon}
        data={AYUDA_CASOS_FALLIDOS.data}
      />
    </Box>
  );
}
