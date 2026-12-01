// ============================================================
//  ADMIN DASHBOARD - CONSOLA DE ADMINISTRACIÓN Y SEGURIDAD PRO
//  ✔ Trazabilidad y Comportamiento de Usuarios
//  ✔ Interacción con Casos de Prueba, Módulos y Proyectos
//  ✔ Tasa de Accesos (Logins) y Mutaciones CRUD (Insert, Update, Delete)
//  ✔ Análisis forense: Quién, Cuándo y Sobre Qué
//  ✔ Compatible 100% con Modo Claro y Oscuro
// ============================================================

import React, { useEffect, useState, useMemo } from "react";
import {
  Box,
  Typography,
  Grid,
  CircularProgress,
  useTheme,
  Paper,
  Button,
  Stack,
  Tooltip,
  IconButton,
  TextField,
  MenuItem,
  Chip,
  Avatar,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  TablePagination,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Divider,
  Card,
  CardContent,
} from "@mui/material";
import { useNavigate } from "react-router-dom";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
} from "recharts";

// Icons
import PeopleIcon from "@mui/icons-material/People";
import SecurityIcon from "@mui/icons-material/Security";
import HistoryIcon from "@mui/icons-material/History";
import SettingsIcon from "@mui/icons-material/Settings";
import PersonIcon from "@mui/icons-material/Person";
import RefreshIcon from "@mui/icons-material/Refresh";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";
import LoginIcon from "@mui/icons-material/Login";
import EditNoteIcon from "@mui/icons-material/EditNote";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import PieChartIcon from "@mui/icons-material/PieChart";
import AccountTreeIcon from "@mui/icons-material/AccountTree";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import CloseIcon from "@mui/icons-material/Close";
import VisibilityIcon from "@mui/icons-material/Visibility";

// APIs
import {
  fetchAdminSummary,
  getUserActivityAnalytics,
} from "../../api/reportesDashboard";
import { getUsuarios } from "../../api/usuario";

// Custom Dashboard Components
import UserActivityTrendChart from "../../components/dashboard/UserActivityTrendChart";
import EntityInteractionBarChart from "../../components/dashboard/EntityInteractionBarChart";
import QuickActionCard from "../../components/dashboard/QuickActionCard";

export default function AdminDashboard() {
  const theme = useTheme();
  const navigate = useNavigate();
  const isDark = theme.palette.mode === "dark";

  const cardBg = isDark ? "rgba(18,22,28,0.75)" : "rgba(255,255,255,0.85)";
  const titleColor = isDark ? "#84CFED" : "#005CA2";
  const gridColor = isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)";

  // Estado de carga y datos
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState(null);
  const [activity, setActivity] = useState({
    kpis: {},
    tendencia_temporal: [],
    interaccion_entidades: [],
    distribucion_operaciones: [],
    ranking_usuarios: [],
    horas_distribucion: [],
    eventos_recientes: [],
  });
  const [usuariosLista, setUsuariosLista] = useState([]);

  // Filtros interactivos
  const [dias, setDias] = useState(30);
  const [usuarioFiltro, setUsuarioFiltro] = useState("");

  // Paginación para Operadores Más Activos (máx 20 registros)
  const [pageUsuarios, setPageUsuarios] = useState(0);
  const [rowsPerPageUsuarios, setRowsPerPageUsuarios] = useState(20);

  // Paginación para Bitácora Forense (máx 20 registros)
  const [pageEventos, setPageEventos] = useState(0);
  const [rowsPerPageEventos, setRowsPerPageEventos] = useState(20);

  // Modales
  const [openHelp, setOpenHelp] = useState(false);
  const [selectedDetalle, setSelectedDetalle] = useState(null);

  // Cargar lista de usuarios para filtro
  useEffect(() => {
    const loadUsers = async () => {
      try {
        const uList = await getUsuarios();
        setUsuariosLista(Array.isArray(uList) ? uList : []);
      } catch (err) {
        console.error("Error al obtener catálogo de usuarios:", err);
      }
    };
    loadUsers();
  }, []);

  // Cargar analítica completa
  const loadData = async () => {
    try {
      setLoading(true);
      const params = { days: Number(dias) };
      if (usuarioFiltro) {
        params.usuario_id = Number(usuarioFiltro);
      }

      const [sumData, actData] = await Promise.all([
        fetchAdminSummary(),
        getUserActivityAnalytics(params),
      ]);

      setSummary(sumData);
      if (actData) {
        setActivity(actData);
      }
    } catch (err) {
      console.error("Error al cargar analítica de administración:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setPageUsuarios(0);
    setPageEventos(0);
    loadData();
  }, [dias, usuarioFiltro]);

  const paginatedUsuarios = useMemo(() => {
    const list = activity.ranking_usuarios || [];
    const start = pageUsuarios * rowsPerPageUsuarios;
    return list.slice(start, start + rowsPerPageUsuarios);
  }, [activity.ranking_usuarios, pageUsuarios, rowsPerPageUsuarios]);

  const paginatedEventos = useMemo(() => {
    const list = activity.eventos_recientes || [];
    const start = pageEventos * rowsPerPageEventos;
    return list.slice(start, start + rowsPerPageEventos);
  }, [activity.eventos_recientes, pageEventos, rowsPerPageEventos]);

  // Colores para los chips de acciones CRUD / Login
  const getAccionChip = (tipo, label) => {
    switch (tipo) {
      case "CREATE":
        return <Chip label={label || "CREATE"} size="small" sx={{ bgcolor: "rgba(46,125,50,0.15)", color: "#2E7D32", fontWeight: 700, border: "1px solid rgba(46,125,50,0.3)" }} />;
      case "UPDATE":
        return <Chip label={label || "UPDATE"} size="small" sx={{ bgcolor: "rgba(2,136,209,0.15)", color: "#0288D1", fontWeight: 700, border: "1px solid rgba(2,136,209,0.3)" }} />;
      case "DELETE":
        return <Chip label={label || "DELETE"} size="small" sx={{ bgcolor: "rgba(211,47,47,0.15)", color: "#D32F2F", fontWeight: 700, border: "1px solid rgba(211,47,47,0.3)" }} />;
      case "LOGIN":
        return <Chip label={label || "LOGIN"} size="small" sx={{ bgcolor: "rgba(142,36,170,0.15)", color: "#8E24AA", fontWeight: 700, border: "1px solid rgba(142,36,170,0.3)" }} />;
      default:
        return <Chip label={label || "ACCION"} size="small" sx={{ bgcolor: "rgba(120,144,156,0.15)", color: "#546E7A", fontWeight: 700 }} />;
    }
  };

  const formatearFecha = (str) => {
    if (!str) return "—";
    try {
      const d = new Date(str);
      return d.toLocaleString("es-AR", {
        day: "2-digit",
        month: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });
    } catch {
      return str;
    }
  };

  const formatearFechaRelativa = (str) => {
    if (!str) return "Sin actividad";
    try {
      const d = new Date(str);
      const diffMs = Date.now() - d.getTime();
      const diffMin = Math.round(diffMs / 60000);
      if (diffMin < 1) return "Recién";
      if (diffMin < 60) return `Hace ${diffMin} min`;
      const diffHoras = Math.round(diffMin / 60);
      if (diffHoras < 24) return `Hace ${diffHoras} hs`;
      const diffDias = Math.round(diffHoras / 24);
      return `Hace ${diffDias} d`;
    } catch {
      return str;
    }
  };

  // KPIs calculados
  const kpis = activity.kpis || {};
  const totalUsuarios = summary?.total_usuarios || 0;
  const usuariosActivos = kpis.usuarios_activos_periodo || 0;
  const totalLogins = kpis.total_logins || 0;
  const totalMutaciones = kpis.total_mutaciones || 0;
  const eventosHoy = kpis.interacciones_hoy ?? (summary?.eventos_auditoria_hoy || 0);

  return (
    <Box sx={{ p: { xs: 2, md: 3 } }}>
      {/* ENCABEZADO CON FILTROS Y BOTÓN DE AYUDA (?) */}
      <Stack
        direction={{ xs: "column", md: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "flex-start", md: "center" }}
        spacing={2}
        mb={3}
      >
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Typography
            variant="h4"
            sx={{ fontWeight: 700, color: titleColor }}
          >
            Consola de Administración y Trazabilidad Institucional
          </Typography>

          <Tooltip title="Guía y explicaciones de esta consola">
            <IconButton
              color="primary"
              onClick={() => setOpenHelp(true)}
              sx={{ bgcolor: isDark ? "rgba(132,207,237,0.12)" : "rgba(0,92,162,0.08)" }}
              size="small"
            >
              <HelpOutlineIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Stack>

        <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap">
          <Tooltip title="Actualizar analítica">
            <IconButton onClick={loadData} color="primary" disabled={loading}>
              <RefreshIcon />
            </IconButton>
          </Tooltip>

          <Button
            variant="outlined"
            color="primary"
            startIcon={<HistoryIcon />}
            onClick={() => navigate("/admin/auditoria")}
            sx={{ borderRadius: 2, fontWeight: 600, textTransform: "none" }}
          >
            Auditoría Forense
          </Button>

          <Button
            variant="contained"
            color="primary"
            startIcon={<SettingsIcon />}
            onClick={() => navigate("/administracion/parametros")}
            sx={{ borderRadius: 2, fontWeight: 600, textTransform: "none" }}
          >
            Parámetros
          </Button>
        </Stack>
      </Stack>

      {/* BARRA DE FILTROS INTERACTIVOS */}
      <Paper
        elevation={1}
        sx={{
          p: 2,
          mb: 3,
          borderRadius: 2.5,
          background: cardBg,
          backdropFilter: "blur(10px)",
          border: isDark ? "1px solid rgba(255,255,255,0.08)" : "1px solid rgba(0,0,0,0.06)",
        }}
      >
        <Stack direction={{ xs: "column", sm: "row" }} spacing={2} alignItems="center">
          <TextField
            select
            label="Período de análisis"
            size="small"
            value={dias}
            onChange={(e) => setDias(Number(e.target.value))}
            sx={{ minWidth: 180 }}
          >
            <MenuItem value={7}>Últimos 7 días</MenuItem>
            <MenuItem value={15}>Últimos 15 días</MenuItem>
            <MenuItem value={30}>Últimos 30 días</MenuItem>
            <MenuItem value={90}>Últimos 90 días</MenuItem>
            <MenuItem value={0}>Histórico Completo</MenuItem>
          </TextField>

          <TextField
            select
            label="Filtrar por Usuario / Operador"
            size="small"
            value={usuarioFiltro}
            onChange={(e) => setUsuarioFiltro(e.target.value)}
            sx={{ minWidth: 260 }}
          >
            <MenuItem value="">Todos los Usuarios</MenuItem>
            {usuariosLista.map((u) => (
              <MenuItem key={u.id} value={u.id}>
                {u.nombre || u.email || `Usuario #${u.id}`}
              </MenuItem>
            ))}
          </TextField>

          {usuarioFiltro && (
            <Button
              size="small"
              variant="text"
              onClick={() => setUsuarioFiltro("")}
              sx={{ textTransform: "none" }}
            >
              Quitar filtro de usuario
            </Button>
          )}

          <Box sx={{ flexGrow: 1 }} />

          <Typography variant="caption" color="text.secondary" fontWeight={600}>
            {loading ? "Cargando métricas..." : `Total de interacciones analizadas: ${kpis.total_interacciones || 0}`}
          </Typography>
        </Stack>
      </Paper>

      {/* STRIP DE KPIS EJECUTIVOS */}
      <Grid container spacing={2} mb={3}>
        <Grid item xs={12} sm={6} md={2.4}>
          <Card sx={{ borderRadius: 2.5, boxShadow: 1, borderLeft: "4px solid #005CA2", background: cardBg }}>
            <CardContent sx={{ py: 2, "&:last-child": { pb: 2 } }}>
              <Typography variant="caption" color="text.secondary" fontWeight={700}>
                USUARIOS TOTALES
              </Typography>
              <Stack direction="row" alignItems="center" justifyContent="space-between" mt={0.5}>
                <Typography variant="h4" fontWeight={800} color={titleColor}>
                  {totalUsuarios}
                </Typography>
                <PersonIcon sx={{ color: "#005CA2", opacity: 0.8 }} />
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={2.4}>
          <Card sx={{ borderRadius: 2.5, boxShadow: 1, borderLeft: "4px solid #2ecc71", background: cardBg }}>
            <CardContent sx={{ py: 2, "&:last-child": { pb: 2 } }}>
              <Typography variant="caption" color="text.secondary" fontWeight={700}>
                USUARIOS ACTIVOS ({dias ? `${dias}d` : "Hist."})
              </Typography>
              <Stack direction="row" alignItems="center" justifyContent="space-between" mt={0.5}>
                <Typography variant="h4" fontWeight={800} sx={{ color: "#2E7D32" }}>
                  {usuariosActivos}
                </Typography>
                <PeopleIcon sx={{ color: "#2ecc71", opacity: 0.8 }} />
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={2.4}>
          <Card sx={{ borderRadius: 2.5, boxShadow: 1, borderLeft: "4px solid #8E24AA", background: cardBg }}>
            <CardContent sx={{ py: 2, "&:last-child": { pb: 2 } }}>
              <Typography variant="caption" color="text.secondary" fontWeight={700}>
                INICIOS DE SESIÓN (LOGIN)
              </Typography>
              <Stack direction="row" alignItems="center" justifyContent="space-between" mt={0.5}>
                <Typography variant="h4" fontWeight={800} sx={{ color: "#8E24AA" }}>
                  {totalLogins}
                </Typography>
                <LoginIcon sx={{ color: "#8E24AA", opacity: 0.8 }} />
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={2.4}>
          <Card sx={{ borderRadius: 2.5, boxShadow: 1, borderLeft: "4px solid #0288D1", background: cardBg }}>
            <CardContent sx={{ py: 2, "&:last-child": { pb: 2 } }}>
              <Typography variant="caption" color="text.secondary" fontWeight={700}>
                MUTACIONES CRUD (C/U/D)
              </Typography>
              <Stack direction="row" alignItems="center" justifyContent="space-between" mt={0.5}>
                <Typography variant="h4" fontWeight={800} sx={{ color: "#0288D1" }}>
                  {totalMutaciones}
                </Typography>
                <EditNoteIcon sx={{ color: "#0288D1", opacity: 0.8 }} />
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={2.4}>
          <Card sx={{ borderRadius: 2.5, boxShadow: 1, borderLeft: "4px solid #e74c3c", background: cardBg }}>
            <CardContent sx={{ py: 2, "&:last-child": { pb: 2 } }}>
              <Typography variant="caption" color="text.secondary" fontWeight={700}>
                INTERACCIONES DE HOY
              </Typography>
              <Stack direction="row" alignItems="center" justifyContent="space-between" mt={0.5}>
                <Typography variant="h4" fontWeight={800} sx={{ color: "#D32F2F" }}>
                  {eventosHoy}
                </Typography>
                <HistoryIcon sx={{ color: "#e74c3c", opacity: 0.8 }} />
              </Stack>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* FILA 1 DE GRÁFICOS: TASA DE ACCESOS EN EL TIEMPO & INTERACCIÓN CON ENTIDADES */}
      <Grid container spacing={3} mb={3}>
        <Grid item xs={12} lg={7}>
          <UserActivityTrendChart
            data={activity.tendencia_temporal}
            dias={dias}
          />
        </Grid>

        <Grid item xs={12} lg={5}>
          <EntityInteractionBarChart
            data={activity.interaccion_entidades}
          />
        </Grid>
      </Grid>

      {/* FILA 2 DE GRÁFICOS: DISTRIBUCIÓN DE OPERACIONES & HORAS PICO (CUÁNDO) */}
      <Grid container spacing={3} mb={3}>
        {/* DONUT CHART: DISTRIBUCIÓN DE OPERACIONES */}
        <Grid item xs={12} md={5}>
          <Paper
            elevation={2}
            sx={{
              p: { xs: 2, sm: 3 },
              borderRadius: 3,
              background: cardBg,
              backdropFilter: "blur(12px)",
              border: isDark ? "1px solid rgba(255,255,255,0.08)" : "1px solid rgba(0,0,0,0.05)",
              height: "100%",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2 }}>
              <PieChartIcon sx={{ color: titleColor }} />
              <Typography variant="h6" sx={{ fontWeight: 700, color: titleColor }}>
                Distribución Global de Operaciones
              </Typography>
            </Box>

            {activity.distribucion_operaciones.length === 0 || activity.distribucion_operaciones.every((d) => d.value === 0) ? (
              <Box sx={{ py: 6, textAlign: "center", color: "text.secondary", flexGrow: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Typography variant="body2">Sin datos de operaciones en el período.</Typography>
              </Box>
            ) : (
              <Box sx={{ width: "100%", height: 280 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={activity.distribucion_operaciones}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={85}
                      paddingAngle={3}
                    >
                      {activity.distribucion_operaciones.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <RechartsTooltip
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          const p = payload[0];
                          return (
                            <Paper sx={{ p: 1.5, borderRadius: 2, background: isDark ? "rgba(15,23,42,0.95)" : "#fff", boxShadow: 3 }}>
                              <Typography variant="caption" fontWeight={700} sx={{ color: p.payload.color }}>
                                {p.name}
                              </Typography>
                              <Typography variant="body2" fontWeight={800}>
                                {p.value} eventos ({kpis.total_interacciones ? ((p.value / kpis.total_interacciones) * 100).toFixed(1) : 0}%)
                              </Typography>
                            </Paper>
                          );
                        }
                        return null;
                      }}
                    />
                    <Legend verticalAlign="bottom" wrapperStyle={{ fontSize: 11, paddingTop: 10 }} />
                  </PieChart>
                </ResponsiveContainer>
              </Box>
            )}
          </Paper>
        </Grid>

        {/* BARCHART: ACTIVIDAD POR HORA DEL DÍA (CUÁNDO) */}
        <Grid item xs={12} md={7}>
          <Paper
            elevation={2}
            sx={{
              p: { xs: 2, sm: 3 },
              borderRadius: 3,
              background: cardBg,
              backdropFilter: "blur(12px)",
              border: isDark ? "1px solid rgba(255,255,255,0.08)" : "1px solid rgba(0,0,0,0.05)",
              height: "100%",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2, flexWrap: "wrap", gap: 1 }}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <AccessTimeIcon sx={{ color: titleColor }} />
                <Typography variant="h6" sx={{ fontWeight: 700, color: titleColor }}>
                  Picos de Tráfico por Horario (Ciclo 24 Horas)
                </Typography>
              </Box>
              <Chip
                label="Horario Laboral e Inicios de Sesión"
                size="small"
                sx={{ fontWeight: 600, bgcolor: isDark ? "rgba(132,207,237,0.15)" : "rgba(0,92,162,0.08)", color: titleColor }}
              />
            </Box>

            <Box sx={{ width: "100%", height: 280 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={activity.horas_distribucion} margin={{ top: 10, right: 15, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                  <XAxis dataKey="hora" stroke={isDark ? "#94A3B8" : "#64748B"} fontSize={11} interval={2} />
                  <YAxis stroke={isDark ? "#94A3B8" : "#64748B"} fontSize={12} allowDecimals={false} />
                  <RechartsTooltip
                    content={({ active, payload, label }) => {
                      if (active && payload && payload.length) {
                        return (
                          <Paper sx={{ p: 1.5, borderRadius: 2, background: isDark ? "rgba(15,23,42,0.95)" : "#fff", boxShadow: 3 }}>
                            <Typography variant="caption" color="text.secondary" fontWeight={700}>
                              ⏰ Franja Horaria: {label}
                            </Typography>
                            <Typography variant="body2" fontWeight={800} color="primary.main">
                              Total Interacciones: {payload[0].value}
                            </Typography>
                          </Paper>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar dataKey="total" name="Interacciones" fill={isDark ? "#84CFED" : "#005CA2"} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </Box>
          </Paper>
        </Grid>
      </Grid>

      {/* FILA 3: QUIÉN (TOP USUARIOS) & SOBRE QUÉ (BITÁCORA EN VIVO / FEED FORENSE) */}
      <Grid container spacing={3}>
        {/* QUIÉN: TOP OPERADORES ACTIVOS */}
        <Grid item xs={12} lg={5}>
          <Paper
            elevation={2}
            sx={{
              p: 3,
              borderRadius: 3,
              background: cardBg,
              backdropFilter: "blur(12px)",
              border: isDark ? "1px solid rgba(255,255,255,0.08)" : "1px solid rgba(0,0,0,0.05)",
              height: "100%",
            }}
          >
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2 }}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <PeopleIcon sx={{ color: titleColor }} />
                <Typography variant="h6" sx={{ fontWeight: 700, color: titleColor }}>
                  Quién: Operadores Más Activos
                </Typography>
              </Box>
              <Chip label={`Total: ${activity.ranking_usuarios.length}`} size="small" sx={{ fontWeight: 700 }} />
            </Box>

            {activity.ranking_usuarios.length === 0 ? (
              <Box sx={{ py: 4, textAlign: "center", color: "text.secondary" }}>
                <Typography variant="body2">No hay operadores registrados en este período.</Typography>
              </Box>
            ) : (
              <>
                <Box sx={{ overflowX: "auto" }}>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell sx={{ fontWeight: 700 }}>Operador</TableCell>
                        <TableCell align="center" sx={{ fontWeight: 700 }}>Logins</TableCell>
                        <TableCell align="center" sx={{ fontWeight: 700 }}>Mutaciones</TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700 }}>Última Act.</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {paginatedUsuarios.map((u) => {
                        const mutaciones = u.creaciones + u.modificaciones + u.eliminaciones;
                        return (
                          <TableRow key={u.usuario_id} hover>
                            <TableCell>
                              <Stack direction="row" spacing={1.5} alignItems="center">
                                <Avatar
                                  sx={{
                                    width: 32,
                                    height: 32,
                                    fontSize: "0.85rem",
                                    bgcolor: isDark ? "#005CA2" : "#84CFED",
                                    color: isDark ? "#fff" : "#003B70",
                                    fontWeight: 700,
                                  }}
                                >
                                  {u.nombre ? u.nombre.charAt(0).toUpperCase() : "U"}
                                </Avatar>
                                <Box>
                                  <Typography variant="body2" fontWeight={700}>
                                    {u.nombre}
                                  </Typography>
                                  <Typography variant="caption" color="text.secondary">
                                    {u.email}
                                  </Typography>
                                </Box>
                              </Stack>
                            </TableCell>
                            <TableCell align="center">
                              <Chip label={u.logins} size="small" sx={{ bgcolor: "rgba(142,36,170,0.1)", color: "#8E24AA", fontWeight: 700 }} />
                            </TableCell>
                            <TableCell align="center">
                              <Chip label={mutaciones} size="small" sx={{ bgcolor: "rgba(2,136,209,0.1)", color: "#0288D1", fontWeight: 700 }} />
                            </TableCell>
                            <TableCell align="right">
                              <Typography variant="caption" color="text.secondary">
                                {formatearFechaRelativa(u.ultima_actividad)}
                              </Typography>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </Box>
                <TablePagination
                  component="div"
                  count={activity.ranking_usuarios.length}
                  page={pageUsuarios}
                  onPageChange={(e, newPage) => setPageUsuarios(newPage)}
                  rowsPerPage={rowsPerPageUsuarios}
                  onRowsPerPageChange={(e) => {
                    setRowsPerPageUsuarios(parseInt(e.target.value, 10));
                    setPageUsuarios(0);
                  }}
                  rowsPerPageOptions={[5, 10, 20]}
                  labelRowsPerPage="Filas:"
                  labelDisplayedRows={({ from, to, count }) => `${from}-${to} de ${count}`}
                  size="small"
                  sx={{ mt: 1 }}
                />
              </>
            )}
          </Paper>
        </Grid>

        {/* SOBRE QUÉ & CUÁNDO: FEED DE ACTIVIDAD EN VIVO */}
        <Grid item xs={12} lg={7}>
          <Paper
            elevation={2}
            sx={{
              p: 3,
              borderRadius: 3,
              background: cardBg,
              backdropFilter: "blur(12px)",
              border: isDark ? "1px solid rgba(255,255,255,0.08)" : "1px solid rgba(0,0,0,0.05)",
              height: "100%",
            }}
          >
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2 }}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <HistoryIcon sx={{ color: titleColor }} />
                <Typography variant="h6" sx={{ fontWeight: 700, color: titleColor }}>
                  Bitácora Forense: Quién, Cuándo y Sobre Qué
                </Typography>
              </Box>
              <Button
                size="small"
                variant="text"
                endIcon={<OpenInNewIcon fontSize="small" />}
                onClick={() => navigate("/admin/auditoria")}
                sx={{ textTransform: "none", fontWeight: 700 }}
              >
                Ver Todas
              </Button>
            </Box>

            {activity.eventos_recientes.length === 0 ? (
              <Box sx={{ py: 4, textAlign: "center", color: "text.secondary" }}>
                <Typography variant="body2">No hay eventos recientes registrados.</Typography>
              </Box>
            ) : (
              <>
                <Box sx={{ overflowX: "auto" }}>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell sx={{ fontWeight: 700 }}>Quién</TableCell>
                        <TableCell sx={{ fontWeight: 700 }}>Acción</TableCell>
                        <TableCell sx={{ fontWeight: 700 }}>Sobre Qué</TableCell>
                        <TableCell sx={{ fontWeight: 700 }}>Cuándo</TableCell>
                        <TableCell align="center" sx={{ fontWeight: 700 }}>Detalle</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {paginatedEventos.map((evt) => (
                        <TableRow key={evt.id} hover>
                          <TableCell>
                            <Typography variant="body2" fontWeight={700}>
                              {evt.usuario_nombre}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {evt.ip || "IP interna"}
                            </Typography>
                          </TableCell>
                          <TableCell>
                            {getAccionChip(evt.accion_tipo, evt.accion)}
                          </TableCell>
                          <TableCell>
                            <Typography variant="body2" fontWeight={600}>
                              {evt.entidad_nombre_legible}
                            </Typography>
                            {evt.entidad_id && (
                              <Typography variant="caption" color="text.secondary">
                                ID: #{evt.entidad_id}
                              </Typography>
                            )}
                          </TableCell>
                          <TableCell>
                            <Typography variant="caption" color="text.secondary" display="block">
                              {formatearFecha(evt.fecha)}
                            </Typography>
                          </TableCell>
                          <TableCell align="center">
                            {evt.detalles ? (
                              <Tooltip title="Ver payload JSON de cambios">
                                <IconButton
                                  size="small"
                                  color="primary"
                                  onClick={() => setSelectedDetalle(evt)}
                                >
                                  <VisibilityIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                            ) : (
                              <Typography variant="caption" color="text.secondary">—</Typography>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </Box>
                <TablePagination
                  component="div"
                  count={activity.eventos_recientes.length}
                  page={pageEventos}
                  onPageChange={(e, newPage) => setPageEventos(newPage)}
                  rowsPerPage={rowsPerPageEventos}
                  onRowsPerPageChange={(e) => {
                    setRowsPerPageEventos(parseInt(e.target.value, 10));
                    setPageEventos(0);
                  }}
                  rowsPerPageOptions={[5, 10, 20]}
                  labelRowsPerPage="Filas:"
                  labelDisplayedRows={({ from, to, count }) => `${from}-${to} de ${count}`}
                  size="small"
                  sx={{ mt: 1 }}
                />
              </>
            )}
          </Paper>
        </Grid>
      </Grid>

      {/* DIALOG DE INSPECCIÓN DE DETALLES JSON FORENSES */}
      <Dialog
        open={Boolean(selectedDetalle)}
        onClose={() => setSelectedDetalle(null)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Typography variant="h6" fontWeight={700}>
            Detalle Forense de Auditoría #{selectedDetalle?.id}
          </Typography>
          <IconButton onClick={() => setSelectedDetalle(null)} size="small">
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers>
          {selectedDetalle && (
            <Stack spacing={2}>
              <Box>
                <Typography variant="caption" color="text.secondary" fontWeight={700}>
                  OPERADOR Y ACCIÓN
                </Typography>
                <Typography variant="body2" fontWeight={600}>
                  {selectedDetalle.usuario_nombre} ({selectedDetalle.usuario_email || "Sin email"}) ejecutó <b>{selectedDetalle.accion}</b> sobre <b>{selectedDetalle.entidad_nombre_legible}</b> (ID: {selectedDetalle.entidad_id || "N/A"}).
                </Typography>
              </Box>
              <Box>
                <Typography variant="caption" color="text.secondary" fontWeight={700}>
                  FECHA Y TERMINAL
                </Typography>
                <Typography variant="body2">
                  {formatearFecha(selectedDetalle.fecha)} — IP: {selectedDetalle.ip || "Desconocida"}
                </Typography>
              </Box>
              <Divider />
              <Box>
                <Typography variant="caption" color="text.secondary" fontWeight={700}>
                  PAYLOAD DE DATOS / DIFF REGISTRADO (JSON)
                </Typography>
                <Paper
                  sx={{
                    p: 2,
                    mt: 1,
                    bgcolor: isDark ? "rgba(0,0,0,0.4)" : "#F8FAFC",
                    fontFamily: "monospace",
                    fontSize: "0.8rem",
                    overflowX: "auto",
                    maxHeight: 250,
                    borderRadius: 2,
                    border: "1px solid rgba(128,128,128,0.2)",
                  }}
                >
                  <pre style={{ margin: 0 }}>
                    {JSON.stringify(selectedDetalle.detalles, null, 2)}
                  </pre>
                </Paper>
              </Box>
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSelectedDetalle(null)} color="primary">
            Cerrar
          </Button>
        </DialogActions>
      </Dialog>

      {/* MODAL DE AYUDA INSTITUCIONAL (?) */}
      <Dialog
        open={openHelp}
        onClose={() => setOpenHelp(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Stack direction="row" spacing={1} alignItems="center">
            <HelpOutlineIcon color="primary" />
            <Typography variant="h6" fontWeight={700}>
              Guía de Inteligencia: Administración y Trazabilidad de Usuarios
            </Typography>
          </Stack>
          <IconButton onClick={() => setOpenHelp(false)} size="small">
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2.5}>
            <Box>
              <Typography variant="subtitle2" fontWeight={700} color="primary" gutterBottom>
                1. Tasa de Accesos y Evolución Operativa
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Muestra la evolución cronológica de las interacciones en el sistema: <b>Inicios de sesión (Login)</b>,
                creaciones de nuevos registros (<b>CREATE</b>), modificaciones de contenido (<b>UPDATE</b>) y eliminaciones (<b>DELETE</b>). Permite detectar aumentos inusuales de carga o accesos anómalos.
              </Typography>
            </Box>

            <Box>
              <Typography variant="subtitle2" fontWeight={700} color="primary" gutterBottom>
                2. Interacción con Casos de Prueba, Módulos y Proyectos
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Analiza directamente el esfuerzo y las operaciones realizadas sobre las entidades centrales de QA:
                cuántos Casos de Prueba se crean o actualizan, cuántos Módulos sufren cambios y qué actividad se genera en los Proyectos.
              </Typography>
            </Box>

            <Box>
              <Typography variant="subtitle2" fontWeight={700} color="primary" gutterBottom>
                3. Trazabilidad Forense: Quién, Cuándo y Sobre Qué
              </Typography>
              <Typography variant="body2" color="text.secondary">
                • <b>Quién:</b> Identifica con precisión qué operador o usuario autenticado originó la acción.
                <br />
                • <b>Cuándo:</b> Marca temporal exacta y análisis del mapa de horas pico (ciclo 24hs) de labor institucional.
                <br />
                • <b>Sobre Qué:</b> Especifica la entidad y registro afectado (ID y tipo) junto con el payload de cambios para auditorías de cumplimiento normativo.
              </Typography>
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenHelp(false)} variant="contained" color="primary">
            Entendido
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
