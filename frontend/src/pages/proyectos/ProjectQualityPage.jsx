import { useEffect, useState, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
    Box,
    Typography,
    Grid,
    CircularProgress,
    Button,
    Stack,
    Paper,
    Table,
    TableHead,
    TableRow,
    TableCell,
    TableBody,
    TablePagination,
    Chip,
    TextField,
    InputAdornment,
    FormControl,
    InputLabel,
    Select,
    MenuItem,
    Tooltip,
    IconButton,
    Card,
    CardContent,
    LinearProgress
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import SearchIcon from "@mui/icons-material/Search";
import VisibilityIcon from "@mui/icons-material/Visibility";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutline";
import HourglassEmptyIcon from "@mui/icons-material/HourglassEmpty";
import AssignmentTurnedInIcon from "@mui/icons-material/AssignmentTurnedIn";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import RefreshIcon from "@mui/icons-material/Refresh";

import { reportesApi } from "../../api/reportes";
import QualityTrendChart from "../../components/dashboard/QualityTrendChart";
import ProjectHealthGauge from "../../components/dashboard/ProjectHealthGauge";

export default function ProjectQualityPage() {
    const { id } = useParams();
    const navigate = useNavigate();

    const [tendencia, setTendencia] = useState([]);
    const [salud, setSalud] = useState(0);
    const [casosCalidad, setCasosCalidad] = useState([]);
    const [resumen, setResumen] = useState({
        total_casos: 0,
        casos_ok: 0,
        casos_error: 0,
        casos_sin_ejecutar: 0,
        cobertura: 0,
    });
    const [loading, setLoading] = useState(true);

    // Filtros de la grilla
    const [search, setSearch] = useState("");
    const [moduloFiltro, setModuloFiltro] = useState("");
    const [estadoFiltro, setEstadoFiltro] = useState("");

    // Paginación
    const [page, setPage] = useState(0);
    const [rowsPerPage, setRowsPerPage] = useState(10);

    const loadData = async () => {
        setLoading(true);
        try {
            const resp = await reportesApi.calidadProyecto(id);
            setTendencia(resp.data.tendencia || []);
            setSalud(resp.data.salud || 0);
            setCasosCalidad(resp.data.casos_calidad || []);
            if (resp.data.resumen) {
                setResumen(resp.data.resumen);
            }
        } catch (err) {
            console.error("Error cargando reporte de calidad:", err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, [id]);

    // Opciones únicas de módulos para el filtro desplegable
    const modulosDisponibles = useMemo(() => {
        const setMods = new Set();
        casosCalidad.forEach((c) => {
            if (c.modulo_nombre) setMods.add(c.modulo_nombre);
        });
        return Array.from(setMods).sort();
    }, [casosCalidad]);

    // Casos filtrados
    const casosFiltrados = useMemo(() => {
        return casosCalidad.filter((item) => {
            // Filtro texto libre
            if (search.trim()) {
                const term = search.toLowerCase();
                const matchNombre = item.caso_nombre?.toLowerCase().includes(term);
                const matchModulo = item.modulo_nombre?.toLowerCase().includes(term);
                if (!matchNombre && !matchModulo) return false;
            }

            // Filtro por módulo
            if (moduloFiltro && item.modulo_nombre !== moduloFiltro) {
                return false;
            }

            // Filtro por estado de última ejecución
            if (estadoFiltro) {
                const tieneExec = !!item.ultima_ejecucion;
                const res = (item.ultima_ejecucion?.resultado_global || item.ultima_ejecucion?.estado || "").toLowerCase();
                if (estadoFiltro === "ok") {
                    if (!tieneExec || !["exitoso", "aprobado", "ok", "exito"].includes(res)) return false;
                } else if (estadoFiltro === "error") {
                    if (!tieneExec || !["error", "fallido", "fallo"].includes(res)) return false;
                } else if (estadoFiltro === "sin_ejecutar") {
                    if (tieneExec) return false;
                }
            }

            return true;
        });
    }, [casosCalidad, search, moduloFiltro, estadoFiltro]);

    // Paginación sobre casos filtrados
    const paginatedCasos = useMemo(() => {
        const start = page * rowsPerPage;
        return casosFiltrados.slice(start, start + rowsPerPage);
    }, [casosFiltrados, page, rowsPerPage]);

    const getResultadoChip = (item) => {
        if (!item.ultima_ejecucion) {
            return (
                <Chip
                    label="Sin Ejecutar"
                    size="small"
                    variant="outlined"
                    sx={{ color: "text.secondary", borderColor: "rgba(0,0,0,0.15)" }}
                />
            );
        }

        const res = (item.ultima_ejecucion.resultado_global || item.ultima_ejecucion.estado || "").toLowerCase();
        if (["exitoso", "aprobado", "ok", "exito"].includes(res)) {
            return (
                <Chip
                    icon={<CheckCircleOutlineIcon fontSize="small" />}
                    label="Exitoso (OK)"
                    size="small"
                    color="success"
                    sx={{ fontWeight: 600 }}
                />
            );
        } else if (["error", "fallido", "fallo"].includes(res)) {
            return (
                <Chip
                    icon={<ErrorOutlineIcon fontSize="small" />}
                    label="Con Error"
                    size="small"
                    color="error"
                    sx={{ fontWeight: 600 }}
                />
            );
        } else {
            return (
                <Chip
                    icon={<HourglassEmptyIcon fontSize="small" />}
                    label={item.ultima_ejecucion.estado || "En Proceso"}
                    size="small"
                    color="warning"
                    sx={{ fontWeight: 600 }}
                />
            );
        }
    };

    const formatearFecha = (fechaStr) => {
        if (!fechaStr) return "-";
        try {
            const d = new Date(fechaStr);
            return d.toLocaleString("es-AR", {
                day: "2-digit",
                month: "2-digit",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit"
            });
        } catch {
            return fechaStr;
        }
    };

    if (loading) {
        return (
            <Box display="flex" justifyContent="center" alignItems="center" minHeight="50vh">
                <CircularProgress />
            </Box>
        );
    }

    return (
        <Box sx={{ p: { xs: 2, md: 3 } }}>
            {/* Header */}
            <Stack direction="row" justifyContent="space-between" alignItems="center" mb={3}>
                <Stack direction="row" spacing={2} alignItems="center">
                    <Button
                        variant="outlined"
                        startIcon={<ArrowBackIcon />}
                        onClick={() => navigate(`/proyectos/${id}`)}
                        sx={{ textTransform: "none", borderRadius: 2 }}
                    >
                        Volver al Proyecto
                    </Button>
                    <Box>
                        <Typography variant="h5" fontWeight={700}>
                            Panel de Calidad y Ejecuciones
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                            Métricas de salud, tendencia histórica y matriz de estado de casos de prueba
                        </Typography>
                    </Box>
                </Stack>
                <IconButton onClick={loadData} title="Refrescar métricas" color="primary">
                    <RefreshIcon />
                </IconButton>
            </Stack>

            {/* KPI Cards de Enriquecimiento (4.5) */}
            <Grid container spacing={2} sx={{ mb: 3 }}>
                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                    <Card sx={{ borderRadius: 3, boxShadow: 1, borderLeft: "4px solid #1976d2" }}>
                        <CardContent sx={{ py: 2 }}>
                            <Stack direction="row" justifyContent="space-between" alignItems="center">
                                <Box>
                                    <Typography variant="caption" color="text.secondary" fontWeight={600}>
                                        TOTAL CASOS
                                    </Typography>
                                    <Typography variant="h4" fontWeight={700}>
                                        {resumen.total_casos}
                                    </Typography>
                                </Box>
                                <AssignmentTurnedInIcon sx={{ fontSize: 40, color: "primary.main", opacity: 0.8 }} />
                            </Stack>
                        </CardContent>
                    </Card>
                </Grid>

                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                    <Card sx={{ borderRadius: 3, boxShadow: 1, borderLeft: "4px solid #2e7d32" }}>
                        <CardContent sx={{ py: 2 }}>
                            <Stack direction="row" justifyContent="space-between" alignItems="center">
                                <Box>
                                    <Typography variant="caption" color="text.secondary" fontWeight={600}>
                                        CASOS OK / EXITOSOS
                                    </Typography>
                                    <Typography variant="h4" fontWeight={700} sx={{ color: "success.main" }}>
                                        {resumen.casos_ok}
                                    </Typography>
                                </Box>
                                <CheckCircleOutlineIcon sx={{ fontSize: 40, color: "success.main", opacity: 0.8 }} />
                            </Stack>
                        </CardContent>
                    </Card>
                </Grid>

                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                    <Card sx={{ borderRadius: 3, boxShadow: 1, borderLeft: "4px solid #d32f2f" }}>
                        <CardContent sx={{ py: 2 }}>
                            <Stack direction="row" justifyContent="space-between" alignItems="center">
                                <Box>
                                    <Typography variant="caption" color="text.secondary" fontWeight={600}>
                                        CASOS CON ERROR
                                    </Typography>
                                    <Typography variant="h4" fontWeight={700} sx={{ color: "error.main" }}>
                                        {resumen.casos_error}
                                    </Typography>
                                </Box>
                                <ErrorOutlineIcon sx={{ fontSize: 40, color: "error.main", opacity: 0.8 }} />
                            </Stack>
                        </CardContent>
                    </Card>
                </Grid>

                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                    <Card sx={{ borderRadius: 3, boxShadow: 1, borderLeft: "4px solid #ed6c02" }}>
                        <CardContent sx={{ py: 2 }}>
                            <Stack direction="row" justifyContent="space-between" alignItems="center">
                                <Box>
                                    <Typography variant="caption" color="text.secondary" fontWeight={600}>
                                        SIN EJECUTAR
                                    </Typography>
                                    <Typography variant="h4" fontWeight={700} sx={{ color: "warning.main" }}>
                                        {resumen.casos_sin_ejecutar}
                                    </Typography>
                                </Box>
                                <HourglassEmptyIcon sx={{ fontSize: 40, color: "warning.main", opacity: 0.8 }} />
                            </Stack>
                        </CardContent>
                    </Card>
                </Grid>
            </Grid>

            {/* Gráficos de Salud y Tendencia */}
            <Grid container spacing={3} sx={{ mb: 4 }}>
                <Grid size={{ xs: 12, md: 4 }}>
                    <ProjectHealthGauge value={salud} />
                </Grid>
                <Grid size={{ xs: 12, md: 8 }}>
                    <QualityTrendChart data={tendencia} />
                </Grid>
            </Grid>

            {/* Barra de Filtros (Estilo ApiList) */}
            <Paper elevation={3} sx={{ p: 2, mb: 3, borderRadius: 3 }}>
                <Grid container spacing={2} alignItems="center">
                    <Grid size={{ xs: 12, md: 5 }}>
                        <TextField
                            fullWidth
                            size="small"
                            placeholder="Buscar por módulo o caso de prueba..."
                            value={search}
                            onChange={(e) => {
                                setSearch(e.target.value);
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

                    <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                        <FormControl fullWidth size="small">
                            <InputLabel shrink>Módulo</InputLabel>
                            <Select
                                value={moduloFiltro}
                                label="Módulo"
                                displayEmpty
                                onChange={(e) => {
                                    setModuloFiltro(e.target.value);
                                    setPage(0);
                                }}
                            >
                                <MenuItem value="">Todos los módulos</MenuItem>
                                {modulosDisponibles.map((mod) => (
                                    <MenuItem key={mod} value={mod}>
                                        {mod}
                                    </MenuItem>
                                ))}
                            </Select>
                        </FormControl>
                    </Grid>

                    <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                        <FormControl fullWidth size="small">
                            <InputLabel shrink>Resultado Última Ejecución</InputLabel>
                            <Select
                                value={estadoFiltro}
                                label="Resultado Última Ejecución"
                                displayEmpty
                                onChange={(e) => {
                                    setEstadoFiltro(e.target.value);
                                    setPage(0);
                                }}
                            >
                                <MenuItem value="">Todos</MenuItem>
                                <MenuItem value="ok">Exitoso (OK)</MenuItem>
                                <MenuItem value="error">Con Error</MenuItem>
                                <MenuItem value="sin_ejecutar">Sin Ejecutar</MenuItem>
                            </Select>
                        </FormControl>
                    </Grid>
                </Grid>
            </Paper>

            {/* Grilla / Matriz de Casos de Calidad */}
            <Paper elevation={3} sx={{ borderRadius: 3, overflow: "hidden" }}>
                <Box sx={{ px: 2.5, py: 2, borderBottom: "1px solid rgba(0,0,0,0.08)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <Typography variant="h6" fontWeight={700}>
                        Matriz de Ejecución y Calidad por Caso
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                        Mostrando {casosFiltrados.length} de {casosCalidad.length} casos
                    </Typography>
                </Box>

                {casosFiltrados.length === 0 ? (
                    <Box sx={{ py: 6, textAlign: "center" }}>
                        <Typography variant="body1" color="text.secondary">
                            No se encontraron casos de prueba que coincidan con los filtros aplicados.
                        </Typography>
                    </Box>
                ) : (
                    <>
                        <Table size="small">
                            <TableHead sx={{ bgcolor: "rgba(0, 92, 162, 0.05)" }}>
                                <TableRow>
                                    <TableCell><strong>4.1 Módulo</strong></TableCell>
                                    <TableCell><strong>4.2 Caso de Prueba</strong></TableCell>
                                    <TableCell><strong>4.3 Última Ejecución</strong></TableCell>
                                    <TableCell><strong>Aceptación</strong></TableCell>
                                    <TableCell><strong>Fecha Última Ejec.</strong></TableCell>
                                    <TableCell align="center"><strong>Total Ejecs.</strong></TableCell>
                                    <TableCell align="right"><strong>4.4 Acciones</strong></TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {paginatedCasos.map((item, index) => (
                                    <TableRow
                                        key={`${item.modulo_id}-${item.caso_id}`}
                                        hover
                                        sx={{
                                            bgcolor: index % 2 === 0 ? "rgba(0,0,0,0.02)" : "transparent",
                                            transition: "background-color 0.2s"
                                        }}
                                    >
                                        {/* 4.1 Nombre del módulo */}
                                        <TableCell>
                                            <Chip
                                                label={item.modulo_nombre}
                                                size="small"
                                                variant="outlined"
                                                color="primary"
                                                onClick={() => navigate(`/proyectos/${id}/modulos/${item.modulo_id}`)}
                                                sx={{ cursor: "pointer", fontWeight: 600 }}
                                            />
                                        </TableCell>

                                        {/* 4.2 Caso de prueba de ese módulo */}
                                        <TableCell>
                                            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                                                <Typography variant="body2" fontWeight={600}>
                                                    {item.caso_nombre}
                                                </Typography>
                                                <Chip
                                                    label={`v${item.version_actual || 1}`}
                                                    size="small"
                                                    variant="outlined"
                                                    sx={{ height: 20, fontSize: "0.7rem" }}
                                                />
                                            </Box>
                                        </TableCell>

                                        {/* 4.3 Estado de la última ejecución */}
                                        <TableCell>
                                            {getResultadoChip(item)}
                                        </TableCell>

                                        {/* Porcentaje de aceptación */}
                                        <TableCell>
                                            {item.ultima_ejecucion?.porcentaje_aceptacion != null ? (
                                                <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                                                    <LinearProgress
                                                        variant="determinate"
                                                        value={item.ultima_ejecucion.porcentaje_aceptacion}
                                                        color={item.ultima_ejecucion.porcentaje_aceptacion >= 75 ? "success" : item.ultima_ejecucion.porcentaje_aceptacion >= 50 ? "warning" : "error"}
                                                        sx={{ width: 60, height: 6, borderRadius: 3 }}
                                                    />
                                                    <Typography variant="caption" fontWeight={600}>
                                                        {item.ultima_ejecucion.porcentaje_aceptacion}%
                                                    </Typography>
                                                </Box>
                                            ) : (
                                                <Typography variant="caption" color="text.secondary">-</Typography>
                                            )}
                                        </TableCell>

                                        {/* Fecha de última ejecución */}
                                        <TableCell>
                                            <Typography variant="caption" color="text.secondary">
                                                {formatearFecha(item.ultima_ejecucion?.fecha)}
                                            </Typography>
                                        </TableCell>

                                        {/* Total ejecuciones */}
                                        <TableCell align="center">
                                            <Chip
                                                label={item.total_ejecuciones}
                                                size="small"
                                                sx={{ minWidth: 28, height: 22, fontSize: "0.75rem", bgcolor: "rgba(0,0,0,0.06)" }}
                                            />
                                        </TableCell>

                                        {/* 4.4 Botón / Link a la página de las ejecuciones */}
                                        <TableCell align="right">
                                            <Stack direction="row" spacing={1} justifyContent="flex-end">
                                                <Button
                                                    size="small"
                                                    variant="contained"
                                                    color="primary"
                                                    startIcon={<PlayArrowIcon fontSize="small" />}
                                                    onClick={() => navigate(`/proyectos/${id}/modulos/${item.modulo_id}/casos/${item.caso_id}`)}
                                                    sx={{
                                                        textTransform: "none",
                                                        fontSize: "0.75rem",
                                                        borderRadius: 2,
                                                        py: 0.5,
                                                        px: 1.5,
                                                        boxShadow: "none"
                                                    }}
                                                >
                                                    Ver / Ejecutar
                                                </Button>

                                                <Tooltip title="Ir al caso">
                                                    <IconButton
                                                        size="small"
                                                        color="primary"
                                                        onClick={() => navigate(`/proyectos/${id}/modulos/${item.modulo_id}/casos/${item.caso_id}`)}
                                                    >
                                                        <VisibilityIcon fontSize="small" />
                                                    </IconButton>
                                                </Tooltip>
                                            </Stack>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>

                        <TablePagination
                            component="div"
                            count={casosFiltrados.length}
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
        </Box>
    );
}
