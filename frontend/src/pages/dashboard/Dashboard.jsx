import React, { useState, useEffect } from "react";
import {
  Box,
  Typography,
  Paper,
  Stack,
  Button,
  Grid,
  Chip,
  CircularProgress,
  Tooltip,
  IconButton,
  TextField,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  useTheme,
  Alert,
  LinearProgress,
} from "@mui/material";
import { useNavigate } from "react-router-dom";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import ErrorIcon from "@mui/icons-material/Error";
import WarningIcon from "@mui/icons-material/Warning";
import HourglassEmptyIcon from "@mui/icons-material/HourglassEmpty";
import AddIcon from "@mui/icons-material/Add";
import VisibilityIcon from "@mui/icons-material/Visibility";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import AssessmentIcon from "@mui/icons-material/Assessment";
import FilterAltIcon from "@mui/icons-material/FilterAlt";
import RefreshIcon from "@mui/icons-material/Refresh";
import CalendarTodayIcon from "@mui/icons-material/CalendarToday";
import SpeedIcon from "@mui/icons-material/Speed";
import BugReportIcon from "@mui/icons-material/BugReport";

import {
  getDashboardSummary,
  getQualityTrend,
  getExecutionTrend,
  getLastExecutions,
  getFailureHotspots,
  getProjectRanking,
  getFlakyTests,
} from "../../api/reportesDashboard";

import ResultsPieChart from "../../components/dashboard/ResultsPieChart";
import QualityTrendChart from "../../components/dashboard/QualityTrendChart";

export default function Dashboard() {
  const theme = useTheme();
  const navigate = useNavigate();
  const isDark = theme.palette.mode === "dark";

  // Estado de carga y error
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filtro temporal (Task 157)
  const [filtroRango, setFiltroRango] = useState("30"); // 7, 30, 90, todo, custom
  const [fechaDesde, setFechaDesde] = useState("");
  const [fechaHasta, setFechaHasta] = useState("");

  // Datos
  const [summary, setSummary] = useState({
    total_proyectos: 0,
    total_modulos: 0,
    total_casos: 0,
    total_ejecuciones: 0,
    ejecuciones_ok: 0,
    ejecuciones_fail: 0,
    ejecuciones_warning: 0,
    ejecuciones_pendientes: 0,
    porcentaje_aceptacion_global: 0.0,
    total_flaky_cases: 0,
  });

  const [trendData, setTrendData] = useState([]);
  const [lastExecutions, setLastExecutions] = useState([]);
  const [hotspots, setHotspots] = useState([]);
  const [projectRanking, setProjectRanking] = useState([]);
  const [flakyTests, setFlakyTests] = useState([]);

  // Carga de Datos con Filtro
  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Armar parámetros de fecha
      const params = {};
      if (filtroRango === "7") params.days = 7;
      else if (filtroRango === "30") params.days = 30;
      else if (filtroRango === "90") params.days = 90;
      else if (filtroRango === "custom") {
        if (fechaDesde) params.fecha_desde = fechaDesde;
        if (fechaHasta) params.fecha_hasta = fechaHasta;
      }

      // Consultas paralelas
      const [sumRes, trendRes, execsRes, hotspotsRes, rankRes, flakyRes] = await Promise.all([
        getDashboardSummary(params),
        getQualityTrend(params),
        getLastExecutions(10),
        getFailureHotspots(6),
        getProjectRanking(5),
        getFlakyTests(params),
      ]);

      if (sumRes) setSummary(sumRes);
      if (trendRes) setTrendData(trendRes);
      if (execsRes) setLastExecutions(execsRes);
      if (hotspotsRes) setHotspots(hotspotsRes);
      if (rankRes) setProjectRanking(rankRes);
      if (flakyRes) setFlakyTests(flakyRes);
    } catch (err) {
      console.error("Error cargando Dashboard:", err);
      setError("No se pudieron cargar algunas métricas del servidor.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [filtroRango]);

  const handleApplyCustomDates = () => {
    if (filtroRango === "custom") {
      fetchDashboardData();
    }
  };

  const getResultadoChip = (resultado, estado) => {
    const r = (resultado || "").toLowerCase();
    const e = (estado || "").toLowerCase();

    if (r === "ok" || r === "manual_ok" || r === "success") {
      return <Chip label="OK" color="success" size="small" variant="filled" sx={{ fontWeight: 700 }} />;
    }
    if (r === "fail" || r === "error" || r === "manual_error" || r === "fallo_assert" || r === "error_tecnico") {
      return <Chip label="FAIL" color="error" size="small" variant="filled" sx={{ fontWeight: 700 }} />;
    }
    if (r === "warning" || r === "alerta") {
      return <Chip label="WARNING" color="warning" size="small" variant="filled" sx={{ fontWeight: 700 }} />;
    }
    if (e === "en_progreso") {
      return <Chip label="EN PROGRESO" color="info" size="small" variant="outlined" sx={{ fontWeight: 700 }} />;
    }
    return <Chip label="PENDIENTE" color="default" size="small" variant="outlined" sx={{ fontWeight: 700 }} />;
  };

  const getFlakinessChip = (inestabilidad) => {
    if (inestabilidad === "ALTA") {
      return <Chip label="ALTA INESTABILIDAD" color="error" size="small" sx={{ fontWeight: 700 }} />;
    }
    if (inestabilidad === "MEDIA") {
      return <Chip label="INTERMITENTE" color="warning" size="small" sx={{ fontWeight: 700 }} />;
    }
    return <Chip label="BAJA" color="info" size="small" sx={{ fontWeight: 700 }} />;
  };

  return (
    <Box sx={{ p: 3, maxWidth: 1600, margin: "0 auto" }}>
      {/* ENCABEZADO INSTITUCIONAL */}
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 3 }}>
        <Box>
          <Typography variant="h4" fontWeight={700} color="primary" sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
            <SpeedIcon fontSize="large" /> Panel Principal de Control QA
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Visión global del estado de ejecuciones, índice de salud, tasa de intermitencia (Flakiness) y trazabilidad de pruebas.
          </Typography>
        </Box>

        {/* CONTROLES DE FILTRO TEMPORAL */}
        <Paper
          elevation={3}
          sx={{
            p: 1,
            px: 2,
            borderRadius: 3,
            bgcolor: isDark ? "rgba(15,15,15,0.85)" : "rgba(255,255,255,0.85)",
            backdropFilter: "blur(10px)",
            border: "1px solid rgba(0, 92, 162, 0.15)",
          }}
        >
          <Stack direction="row" spacing={1.5} alignItems="center">
            <FilterAltIcon color="primary" fontSize="small" />
            <Typography variant="caption" fontWeight={700} color="text.secondary">
              Periodo:
            </Typography>
            <TextField
              select
              size="small"
              value={filtroRango}
              onChange={(e) => setFiltroRango(e.target.value)}
              sx={{ minWidth: 150 }}
            >
              <MenuItem value="7">Últimos 7 días</MenuItem>
              <MenuItem value="30">Últimos 30 días</MenuItem>
              <MenuItem value="90">Últimos 90 días</MenuItem>
              <MenuItem value="todo">Histórico Completo</MenuItem>
              <MenuItem value="custom">Rango Personalizado</MenuItem>
            </TextField>

            {filtroRango === "custom" && (
              <>
                <TextField
                  type="date"
                  size="small"
                  label="Desde"
                  value={fechaDesde}
                  onChange={(e) => setFechaDesde(e.target.value)}
                  InputLabelProps={{ shrink: true }}
                />
                <TextField
                  type="date"
                  size="small"
                  label="Hasta"
                  value={fechaHasta}
                  onChange={(e) => setFechaHasta(e.target.value)}
                  InputLabelProps={{ shrink: true }}
                />
                <Button variant="outlined" size="small" onClick={handleApplyCustomDates}>
                  Filtrar
                </Button>
              </>
            )}

            <Tooltip title="Actualizar Datos">
              <IconButton color="primary" onClick={fetchDashboardData} size="small">
                <RefreshIcon />
              </IconButton>
            </Tooltip>
          </Stack>
        </Paper>
      </Stack>

      {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

      {/* SECCIÓN 1: TARJETAS DE ESTADO DE EJECUCIONES (KPIs) */}
      <Typography variant="h6" fontWeight={700} sx={{ mb: 1.5 }}>
        Estado de Ejecuciones & Salud QA
      </Typography>

      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Paper
            elevation={3}
            sx={{
              p: 2.5,
              borderRadius: 3,
              bgcolor: isDark ? "rgba(15,15,15,0.85)" : "rgba(255,255,255,0.85)",
              backdropFilter: "blur(10px)",
              borderLeft: "5px solid #2e7d32",
            }}
          >
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Box>
                <Typography variant="caption" fontWeight={700} color="text.secondary">
                  EXITOSAS (OK)
                </Typography>
                <Typography variant="h3" fontWeight={800} color="success.main" sx={{ mt: 0.5 }}>
                  {loading ? <CircularProgress size={28} /> : summary.ejecuciones_ok}
                </Typography>
              </Box>
              <Box sx={{ p: 1.5, bgcolor: "rgba(46, 125, 50, 0.1)", borderRadius: 2 }}>
                <CheckCircleIcon color="success" sx={{ fontSize: 36 }} />
              </Box>
            </Stack>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Paper
            elevation={3}
            sx={{
              p: 2.5,
              borderRadius: 3,
              bgcolor: isDark ? "rgba(15,15,15,0.85)" : "rgba(255,255,255,0.85)",
              backdropFilter: "blur(10px)",
              borderLeft: "5px solid #d32f2f",
            }}
          >
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Box>
                <Typography variant="caption" fontWeight={700} color="text.secondary">
                  CON FALLOS (FAIL)
                </Typography>
                <Typography variant="h3" fontWeight={800} color="error.main" sx={{ mt: 0.5 }}>
                  {loading ? <CircularProgress size={28} /> : summary.ejecuciones_fail}
                </Typography>
              </Box>
              <Box sx={{ p: 1.5, bgcolor: "rgba(211, 47, 47, 0.1)", borderRadius: 2 }}>
                <ErrorIcon color="error" sx={{ fontSize: 36 }} />
              </Box>
            </Stack>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Paper
            elevation={3}
            sx={{
              p: 2.5,
              borderRadius: 3,
              bgcolor: isDark ? "rgba(15,15,15,0.85)" : "rgba(255,255,255,0.85)",
              backdropFilter: "blur(10px)",
              borderLeft: "5px solid #ed6c02",
            }}
          >
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Box>
                <Typography variant="caption" fontWeight={700} color="text.secondary">
                  WARNINGS / ALERTAS
                </Typography>
                <Typography variant="h3" fontWeight={800} color="warning.main" sx={{ mt: 0.5 }}>
                  {loading ? <CircularProgress size={28} /> : summary.ejecuciones_warning}
                </Typography>
              </Box>
              <Box sx={{ p: 1.5, bgcolor: "rgba(237, 108, 2, 0.1)", borderRadius: 2 }}>
                <WarningIcon color="warning" sx={{ fontSize: 36 }} />
              </Box>
            </Stack>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Paper
            elevation={3}
            sx={{
              p: 2.5,
              borderRadius: 3,
              bgcolor: isDark ? "rgba(15,15,15,0.85)" : "rgba(255,255,255,0.85)",
              backdropFilter: "blur(10px)",
              borderLeft: "5px solid #0288d1",
            }}
          >
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Box>
                <Typography variant="caption" fontWeight={700} color="text.secondary">
                  PENDIENTES / EN CURSO
                </Typography>
                <Typography variant="h3" fontWeight={800} color="info.main" sx={{ mt: 0.5 }}>
                  {loading ? <CircularProgress size={28} /> : summary.ejecuciones_pendientes}
                </Typography>
              </Box>
              <Box sx={{ p: 1.5, bgcolor: "rgba(2, 136, 209, 0.1)", borderRadius: 2 }}>
                <HourglassEmptyIcon color="info" sx={{ fontSize: 36 }} />
              </Box>
            </Stack>
          </Paper>
        </Grid>
      </Grid>

      {/* SECCIÓN 2: ACCIONES RÁPIDAS */}
      <Typography variant="h6" fontWeight={700} sx={{ mb: 1.5 }}>
        Acciones Rápidas
      </Typography>

      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Button
            fullWidth
            variant="outlined"
            startIcon={<AddIcon />}
            onClick={() => navigate("/proyectos")}
            sx={{
              p: 2,
              borderRadius: 3,
              justifyContent: "flex-start",
              bgcolor: isDark ? "rgba(15,15,15,0.85)" : "rgba(255,255,255,0.85)",
              backdropFilter: "blur(10px)",
              fontWeight: 700,
            }}
          >
            Nuevo Proyecto
          </Button>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Button
            fullWidth
            variant="outlined"
            startIcon={<VisibilityIcon />}
            onClick={() => navigate("/proyectos")}
            sx={{
              p: 2,
              borderRadius: 3,
              justifyContent: "flex-start",
              bgcolor: isDark ? "rgba(15,15,15,0.85)" : "rgba(255,255,255,0.85)",
              backdropFilter: "blur(10px)",
              fontWeight: 700,
            }}
          >
            Ver Proyectos
          </Button>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Button
            fullWidth
            variant="outlined"
            startIcon={<PlayArrowIcon />}
            onClick={() => navigate("/proyectos")}
            sx={{
              p: 2,
              borderRadius: 3,
              justifyContent: "flex-start",
              bgcolor: isDark ? "rgba(15,15,15,0.85)" : "rgba(255,255,255,0.85)",
              backdropFilter: "blur(10px)",
              fontWeight: 700,
            }}
          >
            Lanzar Ejecución
          </Button>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Button
            fullWidth
            variant="outlined"
            startIcon={<AssessmentIcon />}
            onClick={() => navigate("/administracion/auditoria")}
            sx={{
              p: 2,
              borderRadius: 3,
              justifyContent: "flex-start",
              bgcolor: isDark ? "rgba(15,15,15,0.85)" : "rgba(255,255,255,0.85)",
              backdropFilter: "blur(10px)",
              fontWeight: 700,
            }}
          >
            Auditoría Integral
          </Button>
        </Grid>
      </Grid>

      {/* SECCIÓN 3: GRÁFICOS Y HOTSPOTS */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, md: 7 }}>
          <Paper
            elevation={3}
            sx={{
              p: 3,
              borderRadius: 3,
              bgcolor: isDark ? "rgba(15,15,15,0.85)" : "rgba(255,255,255,0.85)",
              backdropFilter: "blur(10px)",
              height: "100%",
            }}
          >
            <Typography variant="h6" fontWeight={700} color="primary" sx={{ mb: 2 }}>
              Comparativa y Tendencia de Resultados
            </Typography>
            <QualityTrendChart data={trendData} />
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, md: 5 }}>
          <Paper
            elevation={3}
            sx={{
              p: 3,
              borderRadius: 3,
              bgcolor: isDark ? "rgba(15,15,15,0.85)" : "rgba(255,255,255,0.85)",
              backdropFilter: "blur(10px)",
              height: "100%",
            }}
          >
            <Typography variant="h6" fontWeight={700} color="error" sx={{ mb: 2 }}>
              Hotspots: Pasos con más Fallos
            </Typography>
            {hotspots.length === 0 ? (
              <Typography variant="body2" color="text.secondary" textAlign="center" sx={{ py: 4 }}>
                No se registraron fallos de aserción en el periodo.
              </Typography>
            ) : (
              <Table size="small">
                <TableHead sx={{ bgcolor: "rgba(0, 92, 162, 0.05)" }}>
                  <TableRow>
                    <TableCell><strong>Paso</strong></TableCell>
                    <TableCell align="center"><strong>Total Fallos</strong></TableCell>
                    <TableCell align="right"><strong>Criticidad</strong></TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {hotspots.map((h, idx) => (
                    <TableRow key={h.paso_id || idx} hover sx={{ bgcolor: idx % 2 === 0 ? "rgba(0,0,0,0.02)" : "transparent" }}>
                      <TableCell><Typography variant="body2" fontWeight={600}>{h.paso_nombre}</Typography></TableCell>
                      <TableCell align="center"><Typography variant="body2" fontWeight={700}>{h.total_fallos}</Typography></TableCell>
                      <TableCell align="right">
                        <Chip
                          label={h.criticidad}
                          color={h.criticidad === "ALTA" ? "error" : "warning"}
                          size="small"
                          sx={{ fontWeight: 700 }}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </Paper>
        </Grid>
      </Grid>

      {/* SECCIÓN 3.5: PRUEBAS INTERMITENTES / FLAKINESS */}
      <Paper
        elevation={3}
        sx={{
          p: 3,
          mb: 3,
          borderRadius: 3,
          bgcolor: isDark ? "rgba(15,15,15,0.85)" : "rgba(255,255,255,0.85)",
          backdropFilter: "blur(10px)",
        }}
      >
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
          <Typography variant="h6" fontWeight={700} color="warning.main" sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <BugReportIcon /> Pruebas Intermitentes (Flaky Tests - Inestabilidad)
          </Typography>
          <Chip label={`${flakyTests.length} Caso(s) Inestable(s)`} color="warning" size="small" variant="outlined" sx={{ fontWeight: 700 }} />
        </Stack>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Identificación automática de casos de prueba con alternancia de resultados (éxitos y fallos combinados) en sus corridas recientes.
        </Typography>

        {flakyTests.length === 0 ? (
          <Typography variant="body2" color="text.secondary" textAlign="center" sx={{ py: 3, fontStyle: "italic" }}>
            ✔️ No se detectaron pruebas intermitentes en el periodo seleccionado. Todas las ejecuciones presentan consistencia.
          </Typography>
        ) : (
          <Table size="small">
            <TableHead sx={{ bgcolor: "rgba(237, 108, 2, 0.05)" }}>
              <TableRow>
                <TableCell><strong>ID Caso</strong></TableCell>
                <TableCell><strong>Nombre del Caso de Prueba</strong></TableCell>
                <TableCell align="center"><strong>Total Corridas</strong></TableCell>
                <TableCell align="center"><strong>Éxitos (OK)</strong></TableCell>
                <TableCell align="center"><strong>Fallos (FAIL)</strong></TableCell>
                <TableCell align="center"><strong>Tasa de Intermitencia</strong></TableCell>
                <TableCell align="center"><strong>Inestabilidad</strong></TableCell>
                <TableCell align="right"><strong>Acciones</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {flakyTests.map((ft, idx) => (
                <TableRow key={ft.caso_id} hover sx={{ bgcolor: idx % 2 === 0 ? "rgba(0,0,0,0.02)" : "transparent" }}>
                  <TableCell><code>#{ft.caso_id}</code></TableCell>
                  <TableCell>
                    <Typography variant="body2" fontWeight={600}>
                      {ft.caso_nombre}
                    </Typography>
                  </TableCell>
                  <TableCell align="center"><Typography variant="body2">{ft.total_runs}</Typography></TableCell>
                  <TableCell align="center"><Typography variant="body2" color="success.main" fontWeight={700}>{ft.ok_runs}</Typography></TableCell>
                  <TableCell align="center"><Typography variant="body2" color="error.main" fontWeight={700}>{ft.fail_runs}</Typography></TableCell>
                  <TableCell align="center">
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1, justifyContent: "center" }}>
                      <Typography variant="body2" fontWeight={700}>{ft.flakiness_score}%</Typography>
                      <LinearProgress
                        variant="determinate"
                        value={ft.flakiness_score}
                        color={ft.inestabilidad === "ALTA" ? "error" : "warning"}
                        sx={{ width: 60, height: 6, borderRadius: 3 }}
                      />
                    </Box>
                  </TableCell>
                  <TableCell align="center">
                    {getFlakinessChip(ft.inestabilidad)}
                  </TableCell>
                  <TableCell align="right">
                    <Tooltip title="Ver Detalle del Caso">
                      <IconButton
                        size="small"
                        color="primary"
                        onClick={() => navigate(`/proyectos/${ft.proyecto_id}/modulos/${ft.modulo_id}/casos/${ft.caso_id}`)}
                      >
                        <VisibilityIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Paper>

      {/* SECCIÓN 4: WIDGET ÚLTIMAS EJECUCIONES */}
      <Paper
        elevation={3}
        sx={{
          p: 3,
          borderRadius: 3,
          bgcolor: isDark ? "rgba(15,15,15,0.85)" : "rgba(255,255,255,0.85)",
          backdropFilter: "blur(10px)",
        }}
      >
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
          <Typography variant="h6" fontWeight={700} color="primary" sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <CalendarTodayIcon /> Últimas Ejecuciones Realizadas
          </Typography>
          <Button variant="text" size="small" onClick={fetchDashboardData} startIcon={<RefreshIcon />}>
            Actualizar
          </Button>
        </Stack>

        {lastExecutions.length === 0 ? (
          <Typography variant="body2" color="text.secondary" textAlign="center" sx={{ py: 3 }}>
            No hay ejecuciones recientes para mostrar.
          </Typography>
        ) : (
          <Table size="small">
            <TableHead sx={{ bgcolor: "rgba(0, 92, 162, 0.05)" }}>
              <TableRow>
                <TableCell><strong>ID</strong></TableCell>
                <TableCell><strong>Caso de Prueba</strong></TableCell>
                <TableCell><strong>Usuario Operador</strong></TableCell>
                <TableCell><strong>Fecha / Hora</strong></TableCell>
                <TableCell align="center"><strong>Modo</strong></TableCell>
                <TableCell align="center"><strong>Resultado</strong></TableCell>
                <TableCell align="right"><strong>Acciones</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {lastExecutions.map((e, idx) => (
                <TableRow key={e.id} hover sx={{ bgcolor: idx % 2 === 0 ? "rgba(0,0,0,0.02)" : "transparent" }}>
                  <TableCell><code>#{e.id}</code></TableCell>
                  <TableCell>
                    <Typography variant="body2" fontWeight={600}>
                      {e.caso_nombre || "Caso sin nombre"}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">{e.usuario_nombre || "Sistema"}</Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="caption">{e.fecha ? new Date(e.fecha).toLocaleString() : "—"}</Typography>
                  </TableCell>
                  <TableCell align="center">
                    <Chip label={(e.modo || "AUTOMATICO").toUpperCase()} size="small" variant="outlined" />
                  </TableCell>
                  <TableCell align="center">
                    {getResultadoChip(e.resultado_global, e.estado)}
                  </TableCell>
                  <TableCell align="right">
                    <Tooltip title="Ver Detalle de Ejecución">
                      <IconButton
                        size="small"
                        color="primary"
                        onClick={() => {
                          if (e.proyecto_id && e.modulo_id && e.caso_id) {
                            navigate(`/proyectos/${e.proyecto_id}/modulos/${e.modulo_id}/casos/${e.caso_id}`);
                          } else {
                            navigate(`/proyectos`);
                          }
                        }}
                      >
                        <VisibilityIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Paper>
    </Box>
  );
}
