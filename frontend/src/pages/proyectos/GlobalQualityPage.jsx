// ============================================================
//  GLOBAL QUALITY PAGE - INTELIGENCIA Y MATRIZ EJECUTIVA
// ============================================================

import React, { useEffect, useState, useMemo } from "react";
import {
  Box,
  Typography,
  Grid,
  CircularProgress,
  useTheme,
  Button,
  Stack,
  Tooltip,
  Paper,
  TextField,
  MenuItem,
  Chip,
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
  IconButton,
  Card,
  CardContent,
  LinearProgress,
} from "@mui/material";
import { useNavigate } from "react-router-dom";

// Icons
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";
import DownloadIcon from "@mui/icons-material/Download";
import HistoryIcon from "@mui/icons-material/History";
import CloseIcon from "@mui/icons-material/Close";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutline";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import HourglassEmptyIcon from "@mui/icons-material/HourglassEmpty";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import RefreshIcon from "@mui/icons-material/Refresh";
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf";

import {
  getQualityTrend,
  getFailureHotspots,
  getMatrizCalidad,
  descargarReporteCalidadPdf,
} from "../../api/reportesDashboard";
import { getProyectos } from "../../api/proyectos";

import QualityTrendChart from "../../components/dashboard/QualityTrendChart";
import FailureHotspotsTable from "../../components/dashboard/FailureHotspotsTable";

export default function GlobalQualityPage() {
  const theme = useTheme();
  const navigate = useNavigate();
  const isDark = theme.palette.mode === "dark";

  const [loading, setLoading] = useState(true);
  const [proyectosLista, setProyectosLista] = useState([]);

  // Datos analíticos
  const [trend, setTrend] = useState([]);
  const [hotspots, setHotspots] = useState([]);
  const [matrizData, setMatrizData] = useState({
    kpis: {
      indice_salud_global: 0,
      total_proyectos: 0,
      proyectos_saludables: 0,
      proyectos_en_riesgo: 0,
      proyectos_criticos: 0,
      proyectos_sin_ejecutar: 0,
    },
    proyectos: [],
  });

  // Filtros interactivos funcionales
  const [dias, setDias] = useState(30);
  const [proyectoFiltro, setProyectoFiltro] = useState("");
  const [saludFiltro, setSaludFiltro] = useState("");

  // Paginación de la matriz
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // Modal de Ayuda
  const [openHelp, setOpenHelp] = useState(false);
  const [descargandoPdf, setDescargandoPdf] = useState(false);

  // Cargar lista de proyectos para el filtro
  useEffect(() => {
    const loadProyectos = async () => {
      try {
        const res = await getProyectos();
        const list = Array.isArray(res) ? res : res?.items || [];
        setProyectosLista(list);
      } catch (err) {
        console.error("Error al cargar lista de proyectos:", err);
      }
    };
    loadProyectos();
  }, []);

  // Cargar métricas aplicando filtros
  const loadMetrics = async () => {
    try {
      setLoading(true);

      const paramsTrend = { days: Number(dias) };
      const paramsHotspots = { limit: 6 };
      const paramsMatriz = { days: Number(dias) };

      if (proyectoFiltro) {
        paramsTrend.proyecto_id = Number(proyectoFiltro);
        paramsHotspots.proyecto_id = Number(proyectoFiltro);
        paramsMatriz.proyecto_id = Number(proyectoFiltro);
      }

      const [trendData, spotsData, matData] = await Promise.all([
        getQualityTrend(paramsTrend),
        getFailureHotspots(paramsHotspots),
        getMatrizCalidad(paramsMatriz),
      ]);

      setTrend(trendData || []);
      setHotspots(spotsData || []);
      if (matData?.kpis) {
        setMatrizData(matData);
      }
    } catch (err) {
      console.error("Error cargando analítica institucional:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMetrics();
  }, [dias, proyectoFiltro]);

  // Filtrado en memoria de la matriz por estado de salud
  const proyectosFiltrados = useMemo(() => {
    const list = matrizData.proyectos || [];
    if (!saludFiltro) return list;
    return list.filter((p) => p.estado_salud === saludFiltro);
  }, [matrizData.proyectos, saludFiltro]);

  const paginatedProyectos = useMemo(() => {
    const start = page * rowsPerPage;
    return proyectosFiltrados.slice(start, start + rowsPerPage);
  }, [proyectosFiltrados, page, rowsPerPage]);

  const getSaludChip = (estado, porcentaje) => {
    switch (estado) {
      case "saludable":
        return (
          <Chip
            icon={<CheckCircleIcon fontSize="small" />}
            label={`Saludable (${porcentaje}%)`}
            size="small"
            color="success"
            sx={{ fontWeight: 600 }}
          />
        );
      case "alerta":
        return (
          <Chip
            icon={<WarningAmberIcon fontSize="small" />}
            label={`En Riesgo (${porcentaje}%)`}
            size="small"
            color="warning"
            sx={{ fontWeight: 600 }}
          />
        );
      case "critico":
        return (
          <Chip
            icon={<ErrorOutlineIcon fontSize="small" />}
            label={`Crítico (${porcentaje}%)`}
            size="small"
            color="error"
            sx={{ fontWeight: 600 }}
          />
        );
      default:
        return (
          <Chip
            icon={<HourglassEmptyIcon fontSize="small" />}
            label="Sin Ejecuciones"
            size="small"
            variant="outlined"
            sx={{ color: "text.secondary" }}
          />
        );
    }
  };

  const formatearFecha = (fechaStr) => {
    if (!fechaStr) return "—";
    try {
      const d = new Date(fechaStr);
      return d.toLocaleString("es-AR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return fechaStr;
    }
  };

  // Exportar reporte consolidado real a CSV
  const exportarCSV = () => {
    const rows = [
      ["ID", "Proyecto", "Modulos", "Casos", "Total Ejecuciones", "OK", "Fallo", "Salud %", "Estado", "Ultima Actividad"],
      ...proyectosFiltrados.map((p) => [
        p.proyecto_id,
        `"${p.proyecto_nombre}"`,
        p.total_modulos,
        p.total_casos,
        p.total_ejecuciones,
        p.ejecuciones_ok,
        p.ejecuciones_fail,
        p.salud_porcentaje !== null ? `${p.salud_porcentaje}%` : "N/A",
        p.estado_salud,
        p.ultima_actividad || "Sin actividad",
      ]),
    ];

    const csvContent = "data:text/csv;charset=utf-8," + rows.map((e) => e.join(",")).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `reporte_calidad_institucional_${dias}dias.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Descarga directa del Reporte PDF Ejecutivo Institucional
  const handleDescargarPdf = async () => {
    try {
      setDescargandoPdf(true);
      const res = await descargarReporteCalidadPdf({
        days: dias,
        proyecto_id: proyectoFiltro || undefined,
      });
      const blob = new Blob([res.data], { type: "application/pdf" });
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = downloadUrl;
      const filename = proyectoFiltro
        ? `Reporte_Calidad_Proyecto_${proyectoFiltro}_${dias}dias.pdf`
        : `Reporte_Calidad_Institucional_${dias}dias.pdf`;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => window.URL.revokeObjectURL(downloadUrl), 1000);
    } catch (err) {
      console.error("Error al descargar PDF institucional:", err);
      alert("No se pudo generar el reporte PDF institucional. Por favor, intente nuevamente.");
    } finally {
      setDescargandoPdf(false);
    }
  };

  return (
    <Box sx={{ p: { xs: 2, md: 3 } }}>
      {/* Encabezado con Botón de Ayuda (?) idéntico al del resto del sistema */}
      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "flex-start", sm: "center" }}
        spacing={2}
        mb={3}
      >
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Typography
            variant="h4"
            sx={{ fontWeight: 700, color: isDark ? "#84CFED" : "#005CA2" }}
          >
            Inteligencia de Calidad Institucional
          </Typography>

          <Tooltip title="Ayuda sobre este informe">
            <IconButton
              color="primary"
              onClick={() => setOpenHelp(true)}
              sx={{ bgcolor: "rgba(0,92,162,0.08)" }}
              size="small"
            >
              <HelpOutlineIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Stack>

        <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap">
          <Tooltip title="Actualizar datos">
            <IconButton onClick={loadMetrics} color="primary">
              <RefreshIcon />
            </IconButton>
          </Tooltip>

          <Button
            variant="contained"
            color="error"
            startIcon={descargandoPdf ? <CircularProgress size={16} color="inherit" /> : <PictureAsPdfIcon />}
            disabled={descargandoPdf}
            sx={{ borderRadius: 2, fontWeight: 700, textTransform: "none", boxShadow: 1 }}
            onClick={handleDescargarPdf}
          >
            {descargandoPdf ? "Generando PDF..." : "Exportar PDF"}
          </Button>

          <Button
            variant="outlined"
            color="primary"
            startIcon={<DownloadIcon />}
            sx={{ borderRadius: 2, fontWeight: 600, textTransform: "none" }}
            onClick={exportarCSV}
          >
            Exportar CSV
          </Button>

          <Button
            variant="contained"
            color="primary"
            startIcon={<HistoryIcon />}
            onClick={() => navigate("/ejecuciones")}
            sx={{ borderRadius: 2, fontWeight: 600, textTransform: "none" }}
          >
            Historial Global
          </Button>
        </Stack>
      </Stack>

      {/* Tarjetas KPI de Resumen Ejecutivo */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ borderRadius: 3, boxShadow: 1, borderLeft: "4px solid #1976d2" }}>
            <CardContent sx={{ py: 2 }}>
              <Typography variant="caption" color="text.secondary" fontWeight={600}>
                ÍNDICE DE SALUD GLOBAL
              </Typography>
              <Stack direction="row" alignItems="baseline" spacing={1} sx={{ mt: 0.5 }}>
                <Typography variant="h4" fontWeight={700} color="primary.main">
                  {matrizData.kpis.indice_salud_global}%
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  promedio ponderado
                </Typography>
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ borderRadius: 3, boxShadow: 1, borderLeft: "4px solid #2e7d32" }}>
            <CardContent sx={{ py: 2 }}>
              <Typography variant="caption" color="text.secondary" fontWeight={600}>
                PROYECTOS SALUDABLES (≥80%)
              </Typography>
              <Typography variant="h4" fontWeight={700} color="success.main" sx={{ mt: 0.5 }}>
                {matrizData.kpis.proyectos_saludables}{" "}
                <Typography component="span" variant="body2" color="text.secondary">
                  / {matrizData.kpis.total_proyectos}
                </Typography>
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ borderRadius: 3, boxShadow: 1, borderLeft: "4px solid #ed6c02" }}>
            <CardContent sx={{ py: 2 }}>
              <Typography variant="caption" color="text.secondary" fontWeight={600}>
                PROYECTOS EN RIESGO (50-79%)
              </Typography>
              <Typography variant="h4" fontWeight={700} color="warning.main" sx={{ mt: 0.5 }}>
                {matrizData.kpis.proyectos_en_riesgo}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ borderRadius: 3, boxShadow: 1, borderLeft: "4px solid #d32f2f" }}>
            <CardContent sx={{ py: 2 }}>
              <Typography variant="caption" color="text.secondary" fontWeight={600}>
                PROYECTOS CRÍTICOS (&lt;50%)
              </Typography>
              <Typography variant="h4" fontWeight={700} color="error.main" sx={{ mt: 0.5 }}>
                {matrizData.kpis.proyectos_criticos}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Barra de Filtros Funcionales */}
      <Paper elevation={3} sx={{ p: 2, mb: 3, borderRadius: 3 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid size={{ xs: 12, sm: 4, md: 3 }}>
            <TextField
              select
              fullWidth
              size="small"
              label="Ventana Temporal"
              value={dias}
              onChange={(e) => {
                setDias(Number(e.target.value));
                setPage(0);
              }}
            >
              <MenuItem value={7}>Últimos 7 días</MenuItem>
              <MenuItem value={15}>Últimos 15 días</MenuItem>
              <MenuItem value={30}>Últimos 30 días</MenuItem>
              <MenuItem value={60}>Últimos 60 días</MenuItem>
              <MenuItem value={90}>Últimos 90 días</MenuItem>
            </TextField>
          </Grid>

          <Grid size={{ xs: 12, sm: 4, md: 5 }}>
            <TextField
              select
              fullWidth
              size="small"
              label="Filtrar por Proyecto"
              value={proyectoFiltro}
              onChange={(e) => {
                setProyectoFiltro(e.target.value);
                setPage(0);
              }}
            >
              <MenuItem value="">
                <em>-- Todos los Proyectos Institucionales --</em>
              </MenuItem>
              {proyectosLista.map((p) => (
                <MenuItem key={p.id} value={p.id}>
                  {p.nombre}
                </MenuItem>
              ))}
            </TextField>
          </Grid>

          <Grid size={{ xs: 12, sm: 4, md: 4 }}>
            <TextField
              select
              fullWidth
              size="small"
              label="Estado de Calidad"
              value={saludFiltro}
              onChange={(e) => {
                setSaludFiltro(e.target.value);
                setPage(0);
              }}
            >
              <MenuItem value="">
                <em>-- Todos los Estados --</em>
              </MenuItem>
              <MenuItem value="saludable">Saludables (≥ 80%)</MenuItem>
              <MenuItem value="alerta">En Riesgo (50% - 79%)</MenuItem>
              <MenuItem value="critico">Críticos (&lt; 50%)</MenuItem>
              <MenuItem value="sin_ejecutar">Sin Ejecuciones</MenuItem>
            </TextField>
          </Grid>
        </Grid>
      </Paper>

      {/* MATRIZ COMPARATIVA DE CALIDAD POR PROYECTO (DIFERENCIAL CLAVE) */}
      <Paper elevation={3} sx={{ borderRadius: 3, mb: 4, overflow: "hidden" }}>
        <Box
          sx={{
            p: 2.5,
            borderBottom: "1px solid",
            borderColor: "divider",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <Box>
            <Typography variant="h6" fontWeight={700}>
              Matriz Comparativa de Calidad y Cobertura
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Evaluación consolidada del nivel de salud, pruebas activas y actividad reciente
            </Typography>
          </Box>
          <Typography variant="caption" color="text.secondary">
            Mostrando {proyectosFiltrados.length} de {matrizData.proyectos.length} proyectos
          </Typography>
        </Box>

        {loading ? (
          <Box display="flex" justifyContent="center" py={6}>
            <CircularProgress />
          </Box>
        ) : proyectosFiltrados.length === 0 ? (
          <Box sx={{ p: 5, textAlign: "center" }}>
            <Typography variant="body1" color="text.secondary">
              No se encontraron proyectos con los criterios de filtro aplicados.
            </Typography>
          </Box>
        ) : (
          <>
            <Table size="small">
              <TableHead sx={{ bgcolor: "rgba(0, 92, 162, 0.05)" }}>
                <TableRow>
                  <TableCell><strong>Proyecto</strong></TableCell>
                  <TableCell align="center"><strong>Módulos</strong></TableCell>
                  <TableCell align="center"><strong>Casos</strong></TableCell>
                  <TableCell align="center"><strong>Ejecuciones ({dias}d)</strong></TableCell>
                  <TableCell><strong>Nivel de Salud</strong></TableCell>
                  <TableCell><strong>Semáforo de Riesgo</strong></TableCell>
                  <TableCell><strong>Última Corrida</strong></TableCell>
                  <TableCell align="right"><strong>Acciones</strong></TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {paginatedProyectos.map((p, idx) => (
                  <TableRow
                    key={p.proyecto_id}
                    hover
                    sx={{
                      bgcolor: idx % 2 === 0 ? "rgba(0,0,0,0.02)" : "transparent",
                    }}
                  >
                    <TableCell>
                      <Typography
                        variant="body2"
                        fontWeight={700}
                        sx={{
                          cursor: "pointer",
                          color: "primary.main",
                          "&:hover": { textDecoration: "underline" },
                        }}
                        onClick={() => navigate(`/proyectos/${p.proyecto_id}`)}
                      >
                        {p.proyecto_nombre}
                      </Typography>
                    </TableCell>

                    <TableCell align="center">
                      <Chip label={p.total_modulos} size="small" variant="outlined" />
                    </TableCell>

                    <TableCell align="center">
                      <Chip label={p.total_casos} size="small" variant="outlined" />
                    </TableCell>

                    <TableCell align="center">
                      <Stack direction="row" spacing={0.5} justifyContent="center" alignItems="center">
                        <Typography variant="body2" fontWeight={600}>
                          {p.total_ejecuciones}
                        </Typography>
                        {p.total_ejecuciones > 0 && (
                          <Typography variant="caption" color="text.secondary">
                            ({p.ejecuciones_ok} OK / {p.ejecuciones_fail} err)
                          </Typography>
                        )}
                      </Stack>
                    </TableCell>

                    <TableCell sx={{ minWidth: 140 }}>
                      {p.salud_porcentaje !== null ? (
                        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                          <LinearProgress
                            variant="determinate"
                            value={p.salud_porcentaje}
                            color={
                              p.salud_porcentaje >= 80
                                ? "success"
                                : p.salud_porcentaje >= 50
                                ? "warning"
                                : "error"
                            }
                            sx={{ width: 70, height: 6, borderRadius: 3 }}
                          />
                          <Typography variant="caption" fontWeight={700}>
                            {p.salud_porcentaje}%
                          </Typography>
                        </Box>
                      ) : (
                        <Typography variant="caption" color="text.secondary">
                          —
                        </Typography>
                      )}
                    </TableCell>

                    <TableCell>{getSaludChip(p.estado_salud, p.salud_porcentaje)}</TableCell>

                    <TableCell>
                      <Typography variant="caption" color="text.secondary">
                        {formatearFecha(p.ultima_actividad)}
                      </Typography>
                    </TableCell>

                    <TableCell align="right">
                      <Stack direction="row" spacing={1} justifyContent="flex-end">
                        <Button
                          size="small"
                          variant="outlined"
                          endIcon={<OpenInNewIcon fontSize="small" />}
                          onClick={() => navigate(`/proyectos/${p.proyecto_id}/calidad`)}
                          sx={{ textTransform: "none", borderRadius: 1.5, fontSize: "0.75rem" }}
                        >
                          Ver Calidad
                        </Button>
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            <TablePagination
              component="div"
              count={proyectosFiltrados.length}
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

      {/* Gráficos Complementarios */}
      <Grid container spacing={3}>
        {/* Tendencia filtrable */}
        <Grid size={{ xs: 12, md: 7 }}>
          <Paper elevation={3} sx={{ p: 2.5, borderRadius: 3 }}>
            <Typography variant="h6" fontWeight={700} mb={2}>
              Tendencia de Calidad ({dias} días)
              {proyectoFiltro ? " — Proyecto Filtrado" : " — Consolidado Institucional"}
            </Typography>
            <QualityTrendChart data={trend} />
          </Paper>
        </Grid>

        {/* Hotspots de Fallo */}
        <Grid size={{ xs: 12, md: 5 }}>
          <Paper elevation={3} sx={{ p: 2.5, borderRadius: 3 }}>
            <Typography variant="h6" fontWeight={700} mb={2}>
              Puntos Críticos de Falla (Hotspots)
            </Typography>
            <FailureHotspotsTable hotspots={hotspots} />
          </Paper>
        </Grid>
      </Grid>

      {/* MODAL / POPUP DE AYUDA DE PANTALLA */}
      <Dialog
        open={openHelp}
        onClose={() => setOpenHelp(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle
          sx={{
            fontWeight: 700,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <Stack direction="row" spacing={1.5} alignItems="center">
            <HelpOutlineIcon color="primary" />
            <span>Inteligencia de Calidad Institucional</span>
          </Stack>
          <IconButton size="small" onClick={() => setOpenHelp(false)}>
            <CloseIcon fontSize="small" />
          </IconButton>
        </DialogTitle>

        <DialogContent dividers sx={{ py: 2.5 }}>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2, lineHeight: 1.7 }}>
            Esta pantalla proporciona un <strong>informe gerencial y ejecutivo</strong> para supervisar
            el estado de salud, estabilidad y riesgo de todos los proyectos de software del organismo.
          </Typography>

          <Paper variant="outlined" sx={{ p: 2, mb: 2, bgcolor: "action.hover", borderRadius: 2 }}>
            <Typography variant="subtitle2" fontWeight={700} color="primary.main" gutterBottom>
              Criterios del Semáforo de Riesgo:
            </Typography>
            <Typography variant="body2" sx={{ lineHeight: 1.7 }}>
              • <strong>Saludable (Verde):</strong> Aceptación promedio $\ge 80\%$. Los casos de prueba pasan de forma consistente.
              <br />
              • <strong>En Riesgo (Naranja):</strong> Aceptación entre $50\%$ y $79\%$. Requiere atención y revisión de defectos.
              <br />
              • <strong>Crítico (Rojo):</strong> Aceptación $&lt; 50\%$. Presenta fallas recurrentes que bloquean entregas.
              <br />
              • <strong>Sin Ejecuciones (Gris):</strong> Proyectos activos que no registraron pruebas en el período seleccionado.
            </Typography>
          </Paper>

          <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.7 }}>
            <strong>Uso de filtros y exportación:</strong> Podés seleccionar un proyecto particular para inspeccionar su tendencia y puntos críticos de falla, o descargar la matriz completa en formato CSV para reportes de auditoría externa.
          </Typography>
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button
            variant="contained"
            onClick={() => setOpenHelp(false)}
            sx={{ textTransform: "none", borderRadius: 2, fontWeight: 700 }}
          >
            Entendido
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
