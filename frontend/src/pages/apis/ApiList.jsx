// cod: frontend\src\pages\apis\ApiList.jsx
// ============================================================
//  APIs INSTITUCIONALES - ESTÁNDAR PRO ULTRA UNIFICADO
//  ✔ Zebra Rows ✔ Glassmorphism Unificado ✔ Micro-acciones
//  ✔ Filtros avanzados por Proyecto, Módulo y Caso de Prueba
// ============================================================

import { useEffect, useState, useMemo } from "react";
import {
    Box,
    Typography,
    Paper,
    Table,
    TableHead,
    TableRow,
    TableCell,
    TableBody,
    Button,
    Stack,
    Chip,
    IconButton,
    TablePagination,
    TextField,
    Tooltip,
    MenuItem,
    InputAdornment,
    Grid,
} from "@mui/material";

import AddIcon from "@mui/icons-material/Add";
import VisibilityIcon from "@mui/icons-material/Visibility";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import LayersIcon from "@mui/icons-material/Layers";
import SearchIcon from "@mui/icons-material/Search";

import { useNavigate } from "react-router-dom";
import axios from "../../api/axiosClient";
import { getProyectos } from "../../api/proyectos";
import { getModulosPorProyecto } from "../../api/modulos";
import { getCasosPorModulo } from "../../api/casosPrueba";
import usePermission from "/src/hooks/usePermission";

export default function ApiList() {
    const navigate = useNavigate();
    const { can } = usePermission();

    const [apis, setApis] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filtroNombre, setFiltroNombre] = useState("");
    const [page, setPage] = useState(0);
    const [rowsPerPage, setRowsPerPage] = useState(10);

    const [proyectos, setProyectos] = useState([]);
    const [modulos, setModulos] = useState([]);
    const [casos, setCasos] = useState([]);

    const [filtroProyecto, setFiltroProyecto] = useState("");
    const [filtroModulo, setFiltroModulo] = useState("");
    const [filtroCaso, setFiltroCaso] = useState("");

    const cargarApis = async () => {
        try {
            setLoading(true);
            const res = await axios.get("/apis");
            setApis(res.data);
        } catch (err) {
            console.error("Error cargando APIs", err);
        } finally {
            setLoading(false);
        }
    };

    const cargarFiltrosIniciales = async () => {
        try {
            const proys = await getProyectos();
            setProyectos(proys.items || proys);
        } catch (err) {
            console.error("Error cargando proyectos para filtros", err);
        }
    };

    useEffect(() => {
        cargarApis();
        cargarFiltrosIniciales();
    }, []);

    const handleProyectoChange = async (proyId) => {
        setFiltroProyecto(proyId);
        setFiltroModulo("");
        setFiltroCaso("");
        setModulos([]);
        setCasos([]);

        if (proyId) {
            try {
                const mods = await getModulosPorProyecto(proyId);
                setModulos(mods);
            } catch (err) {
                console.error("Error cargando módulos", err);
            }
        }
    };

    const handleModuloChange = async (modId) => {
        setFiltroModulo(modId);
        setFiltroCaso("");
        setCasos([]);

        if (modId) {
            try {
                const cs = await getCasosPorModulo(modId);
                setCasos(cs);
            } catch (err) {
                console.error("Error cargando casos", err);
            }
        }
    };

    const apisFiltradas = useMemo(() => {
        return apis.filter((a) => {
            const matchNombre = a.nombre
                .toLowerCase()
                .includes(filtroNombre.toLowerCase());
            const matchProyecto =
                !filtroProyecto || a.proyecto_id === Number(filtroProyecto);
            const matchModulo =
                !filtroModulo || a.modulo_id === Number(filtroModulo);
            const matchCaso = !filtroCaso || a.caso_id === Number(filtroCaso);

            return matchNombre && matchProyecto && matchModulo && matchCaso;
        });
    }, [apis, filtroNombre, filtroProyecto, filtroModulo, filtroCaso]);

    const paginatedApis = useMemo(() => {
        const start = page * rowsPerPage;
        return apisFiltradas.slice(start, start + rowsPerPage);
    }, [apisFiltradas, page, rowsPerPage]);

    const handleDelete = async (id) => {
        if (!can("api_eliminar")) return;
        if (
            !window.confirm(
                "¿Eliminar definición de API? Esta acción es irreversible."
            )
        )
            return;

        try {
            await axios.delete(`/apis/${id}`);
            cargarApis();
        } catch (err) {
            alert(
                "No se pudo eliminar la API porque está asociada a pasos u otros elementos."
            );
        }
    };

    // Helpers para mostrar palabra completa en los selects
    const renderProyectoValue = (value) => {
        if (!value) return "Proyecto";
        const p = proyectos.find(
            (proy) => String(proy.id) === String(value)
        );
        return p?.nombre || "Proyecto";
    };

    const renderModuloValue = (value) => {
        if (!value) return "Módulo";
        const m = modulos.find(
            (mod) => String(mod.id) === String(value)
        );
        return m?.nombre || "Módulo";
    };

    const renderCasoValue = (value) => {
        if (!value) return "Caso de Prueba";
        const c = casos.find(
            (caso) => String(caso.id) === String(value)
        );
        return c?.nombre || "Caso de Prueba";
    };

    return (
        <Box p={3}>
            <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="center"
                mb={3}
            >
                <Typography variant="h5" sx={{ fontWeight: 600 }}>
                    APIs de Prueba Scoped (Casos de Prueba)
                </Typography>

                {can("api_crear") && (
                    <Button
                        variant="contained"
                        startIcon={<AddIcon />}
                        onClick={() => navigate("/apis/nueva")}
                    >
                        Nueva API
                    </Button>
                )}
            </Stack>

            {/* FILTROS AVANZADOS */}
            <Paper elevation={3} sx={{ p: 2, mb: 3, borderRadius: 3 }}>
                <Grid container spacing={2}>
                    <Grid size={{ xs: 12, md: 3 }}>
                        <TextField
                            fullWidth
                            label="Buscar por nombre"
                            InputLabelProps={{ shrink: true }}
                            value={filtroNombre}
                            onChange={(e) => {
                                setFiltroNombre(e.target.value);
                                setPage(0);
                            }}
                            variant="outlined"
                            size="small"
                            InputProps={{
                                startAdornment: (
                                    <InputAdornment position="start">
                                        <SearchIcon color="action" />
                                    </InputAdornment>
                                ),
                            }}
                        />
                    </Grid>

                    <Grid size={{ xs: 12, sm: 4, md: 3 }}>
                        <TextField
                            select
                            fullWidth
                            label="Proyecto"
                            InputLabelProps={{ shrink: true }}
                            value={filtroProyecto}
                            onChange={(e) =>
                                handleProyectoChange(e.target.value)
                            }
                            variant="outlined"
                            size="small"
                            SelectProps={{
                                displayEmpty: true,
                                renderValue: (value) =>
                                    renderProyectoValue(value),
                            }}
                        >
                            <MenuItem value="">
                                Todos los Proyectos
                            </MenuItem>
                            {proyectos.map((p) => (
                                <MenuItem key={p.id} value={p.id}>
                                    {p.nombre}
                                </MenuItem>
                            ))}
                        </TextField>
                    </Grid>

                    <Grid size={{ xs: 12, sm: 4, md: 3 }}>
                        <TextField
                            select
                            fullWidth
                            label="Módulo"
                            InputLabelProps={{ shrink: true }}
                            value={filtroModulo}
                            disabled={!filtroProyecto}
                            onChange={(e) =>
                                handleModuloChange(e.target.value)
                            }
                            variant="outlined"
                            size="small"
                            SelectProps={{
                                displayEmpty: true,
                                renderValue: (value) =>
                                    renderModuloValue(value),
                            }}
                        >
                            <MenuItem value="">
                                Todos los Módulos
                            </MenuItem>
                            {modulos.map((m) => (
                                <MenuItem key={m.id} value={m.id}>
                                    {m.nombre}
                                </MenuItem>
                            ))}
                        </TextField>
                    </Grid>

                    <Grid size={{ xs: 12, sm: 4, md: 3 }}>
                        <TextField
                            select
                            fullWidth
                            label="Caso de Prueba"
                            InputLabelProps={{ shrink: true }}
                            value={filtroCaso}
                            disabled={!filtroModulo}
                            onChange={(e) =>
                                setFiltroCaso(e.target.value)
                            }
                            variant="outlined"
                            size="small"
                            SelectProps={{
                                displayEmpty: true,
                                renderValue: (value) =>
                                    renderCasoValue(value),
                            }}
                        >
                            <MenuItem value="">
                                Todos los Casos
                            </MenuItem>
                            {casos.map((c) => (
                                <MenuItem key={c.id} value={c.id}>
                                    {c.nombre}
                                </MenuItem>
                            ))}
                        </TextField>
                    </Grid>
                </Grid>
            </Paper>

            {/* CONTENEDOR GLASSMORPHISM UNIFICADO */}
            <Paper
                elevation={3}
                sx={{
                    borderRadius: 3,
                    overflow: "hidden",
                    background: (theme) =>
                        theme.palette.mode === "light"
                            ? "rgba(255,255,255,0.85)"
                            : "rgba(15,15,15,0.85)",
                    backdropFilter: "blur(10px)",
                }}
            >
                <Table size="small">
                    <TableHead sx={{ bgcolor: "rgba(0, 92, 162, 0.05)" }}>
                        <TableRow>
                            <TableCell width={40} />
                            <TableCell>
                                <strong>Nombre de API</strong>
                            </TableCell>
                            <TableCell>
                                <strong>
                                    Proyecto / Caso de Prueba
                                </strong>
                            </TableCell>
                            <TableCell>
                                <strong>Método</strong>
                            </TableCell>
                            <TableCell>
                                <strong>Endpoint</strong>
                            </TableCell>
                            <TableCell>
                                <strong>Versión</strong>
                            </TableCell>
                            <TableCell align="right">
                                <strong>Acciones</strong>
                            </TableCell>
                        </TableRow>
                    </TableHead>

                    <TableBody>
                        {paginatedApis.map((api, index) => (
                            <TableRow
                                key={api.id}
                                hover
                                sx={{
                                    bgcolor:
                                        index % 2 === 0
                                            ? "rgba(0,0,0,0.02)"
                                            : "transparent",
                                    transition:
                                        "background-color 0.2s",
                                }}
                            >
                                <TableCell>
                                    <LayersIcon
                                        color="primary"
                                        sx={{ opacity: 0.7 }}
                                    />
                                </TableCell>

                                <TableCell>
                                    <Typography
                                        variant="body2"
                                        fontWeight={600}
                                    >
                                        {api.nombre}
                                    </Typography>

                                    {api.descripcion && (
                                        <Typography
                                            variant="caption"
                                            color="text.secondary"
                                            display="block"
                                        >
                                            {api.descripcion}
                                        </Typography>
                                    )}
                                </TableCell>

                                <TableCell>
                                    {api.proyecto_nombre ? (
                                        <Box>
                                            <Typography
                                                variant="body2"
                                                sx={{
                                                    fontWeight: 500,
                                                }}
                                            >
                                                {api.proyecto_nombre}
                                            </Typography>
                                            <Typography
                                                variant="caption"
                                                color="text.secondary"
                                            >
                                                {api.modulo_nombre} &gt;{" "}
                                                {api.caso_nombre}
                                            </Typography>
                                        </Box>
                                    ) : (
                                        <Typography
                                            variant="caption"
                                            color="text.secondary"
                                            fontStyle="italic"
                                        >
                                            Librería Global / Sin asignar
                                        </Typography>
                                    )}
                                </TableCell>

                                <TableCell>
                                    <Chip
                                        label={api.metodo}
                                        size="small"
                                        color="primary"
                                        variant="outlined"
                                    />
                                </TableCell>

                                <TableCell>
                                    <code>{api.endpoint}</code>
                                </TableCell>

                                <TableCell>
                                    <Chip
                                        label={api.version}
                                        size="small"
                                    />
                                </TableCell>

                                <TableCell align="right">
                                    <Stack
                                        direction="row"
                                        spacing={0.5}
                                        justifyContent="flex-end"
                                    >
                                        <Tooltip title="Ver Detalle">
                                            <IconButton
                                                size="small"
                                                color="primary"
                                                onClick={() =>
                                                    navigate(
                                                        `/apis/${api.id}`
                                                    )
                                                }
                                            >
                                                <VisibilityIcon fontSize="small" />
                                            </IconButton>
                                        </Tooltip>

                                        {can("api_editar") && (
                                            <Tooltip title="Editar configuración">
                                                <IconButton
                                                    size="small"
                                                    color="primary"
                                                    onClick={() =>
                                                        navigate(
                                                            `/apis/${api.id}/editar`
                                                        )
                                                    }
                                                >
                                                    <EditIcon fontSize="small" />
                                                </IconButton>
                                            </Tooltip>
                                        )}

                                        {can("api_eliminar") && (
                                            <Tooltip title="Eliminar API">
                                                <IconButton
                                                    size="small"
                                                    color="error"
                                                    onClick={() =>
                                                        handleDelete(
                                                            api.id
                                                        )
                                                    }
                                                >
                                                    <DeleteIcon fontSize="small" />
                                                </IconButton>
                                            </Tooltip>
                                        )}
                                    </Stack>
                                </TableCell>
                            </TableRow>
                        ))}

                        {apisFiltradas.length === 0 && !loading && (
                            <TableRow>
                                <TableCell
                                    colSpan={7}
                                    align="center"
                                    sx={{ py: 3, opacity: 0.7 }}
                                >
                                    No hay APIs registradas que coincidan
                                    con los filtros seleccionados.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>

                <TablePagination
                    component="div"
                    count={apisFiltradas.length}
                    page={page}
                    onPageChange={(e, newPage) =>
                        setPage(newPage)
                    }
                    rowsPerPage={rowsPerPage}
                    onRowsPerPageChange={(e) => {
                        setRowsPerPage(
                            parseInt(e.target.value, 10)
                        );
                        setPage(0);
                    }}
                    labelRowsPerPage="Filas por página"
                />
            </Paper>
        </Box>
    );
}
