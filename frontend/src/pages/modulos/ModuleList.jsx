import { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
    Box, Typography, Button, Paper, Table, TableHead, TableRow, TableCell,
    TableBody, Stack, TablePagination, Tooltip, IconButton, Chip,
    TextField, MenuItem, InputAdornment, Grid,
    Dialog, DialogTitle, DialogContent, DialogActions,
    FormControlLabel, Checkbox
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import AddIcon from "@mui/icons-material/Add";
import LayersIcon from "@mui/icons-material/Layers";
import VisibilityIcon from "@mui/icons-material/Visibility";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import GroupIcon from "@mui/icons-material/Group";
import CloseIcon from "@mui/icons-material/Close";
import ModuleAssignmentEditor from "./components/ModuleAssignmentEditor";
import { getModulosPorProyecto, deleteModulo } from "../../api/modulos";
import usePermission from "/src/hooks/usePermission";

const ModuleList = ({ proyectoId }) => {
    const [modulos, setModulos] = useState([]);
    const [page, setPage] = useState(0);
    const [rowsPerPage, setRowsPerPage] = useState(10);
    const [assignmentModalModule, setAssignmentModalModule] = useState(null);
    const [filtroNombre, setFiltroNombre] = useState("");
    const [filtroInterfaz, setFiltroInterfaz] = useState("");
    const [filtroGUI, setFiltroGUI] = useState("");
    const navigate = useNavigate();
    const { can, user } = usePermission();
    const [misModulos, setMisModulos] = useState(true);

    const loadData = async () => {
        const data = await getModulosPorProyecto(proyectoId);
        setModulos(data || []);
    };

    useEffect(() => { loadData(); }, [proyectoId]);

    // Opciones dinámicas extraídas de los datos
    const interfacesDisponibles = useMemo(() => {
        const setInt = new Set(modulos.map(m => m.tipo_interfaz).filter(Boolean));
        return Array.from(setInt);
    }, [modulos]);

    const guisDisponibles = useMemo(() => {
        const setGui = new Set(modulos.map(m => m.tipo_gui).filter(Boolean));
        return Array.from(setGui);
    }, [modulos]);

    const modulosFiltrados = useMemo(() => {
        return modulos.filter((m) => {
            const matchNombre = !filtroNombre ||
                (m.nombre && m.nombre.toLowerCase().includes(filtroNombre.toLowerCase())) ||
                (m.descripcion && m.descripcion.toLowerCase().includes(filtroNombre.toLowerCase()));
            const matchInterfaz = !filtroInterfaz || m.tipo_interfaz === filtroInterfaz;
            const matchGUI = !filtroGUI || m.tipo_gui === filtroGUI;
            const matchMisModulos = !misModulos || (
                m.usuarios_relacion?.some(u => (u.usuario_id || u.usuario?.id) === user?.id) ||
                m.responsable_id === user?.id
            );
            return matchNombre && matchInterfaz && matchGUI && matchMisModulos;
        });
    }, [modulos, filtroNombre, filtroInterfaz, filtroGUI, misModulos, user]);

    const paginated = useMemo(() => {
        const start = page * rowsPerPage;
        return modulosFiltrados.slice(start, start + rowsPerPage);
    }, [modulosFiltrados, page, rowsPerPage]);

    return (
        <>
        {/* BARRA DE FILTROS ESTILO APIS */}
        <Paper elevation={3} sx={{ p: 2, mb: 3, borderRadius: 3 }}>
            <Grid container spacing={2}>
                <Grid size={{ xs: 12, md: 4 }}>
                    <TextField
                        fullWidth
                        size="small"
                        label="Buscar por nombre o descripción"
                        InputLabelProps={{ shrink: true }}
                        value={filtroNombre}
                        onChange={(e) => {
                            setFiltroNombre(e.target.value);
                            setPage(0);
                        }}
                        InputProps={{
                            startAdornment: (
                                <InputAdornment position="start">
                                    <SearchIcon color="action" />
                                </InputAdornment>
                            ),
                        }}
                    />
                </Grid>

                <Grid size={{ xs: 12, sm: 6, md: 2 }} sx={{ display: "flex", alignItems: "center" }}>
                    <FormControlLabel
                        control={
                            <Checkbox
                                checked={misModulos}
                                onChange={(e) => {
                                    setMisModulos(e.target.checked);
                                    setPage(0);
                                }}
                                color="primary"
                            />
                        }
                        label={
                            <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                Mis módulos
                            </Typography>
                        }
                    />
                </Grid>

                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                    <TextField
                        select
                        fullWidth
                        size="small"
                        label="Interfaz"
                        InputLabelProps={{ shrink: true }}
                        value={filtroInterfaz}
                        onChange={(e) => {
                            setFiltroInterfaz(e.target.value);
                            setPage(0);
                        }}
                    >
                        <MenuItem value="">Todas las Interfaces</MenuItem>
                        {interfacesDisponibles.map((intf) => (
                            <MenuItem key={intf} value={intf}>
                                {intf}
                            </MenuItem>
                        ))}
                    </TextField>
                </Grid>

                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                    <TextField
                        select
                        fullWidth
                        size="small"
                        label="GUI"
                        InputLabelProps={{ shrink: true }}
                        value={filtroGUI}
                        onChange={(e) => {
                            setFiltroGUI(e.target.value);
                            setPage(0);
                        }}
                    >
                        <MenuItem value="">Todas las GUI</MenuItem>
                        {guisDisponibles.map((gui) => (
                            <MenuItem key={gui} value={gui}>
                                {gui}
                            </MenuItem>
                        ))}
                    </TextField>
                </Grid>
            </Grid>
        </Paper>

        <Paper elevation={3} sx={{
            borderRadius: 3, overflow: "hidden", 
            background: (theme) => theme.palette.mode === "light" ? "rgba(255,255,255,0.85)" : "rgba(15,15,15,0.85)",
            backdropFilter: "blur(10px)",
        }}>
            <Box sx={{ p: 2, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <Typography variant="h6" sx={{ fontWeight: 600 }}>Módulos</Typography>
                {can("modulo_crear") && (
                    <Button variant="contained" startIcon={<AddIcon />} onClick={() => navigate(`/proyectos/${proyectoId}/modulos/crear`)}>
                        Nuevo Módulo
                    </Button>
                )}
            </Box>

            <Table>
                <TableHead sx={{ bgcolor: "rgba(0, 92, 162, 0.05)" }}>
                    <TableRow>
                        <TableCell width={40} />
                        <TableCell><strong>Nombre</strong></TableCell>
                        <TableCell><strong>Interfaz</strong></TableCell>
                        <TableCell><strong>GUI</strong></TableCell>
                        <TableCell align="center"><strong>Casos Activos</strong></TableCell>
                        <TableCell align="center"><strong>Casos Inactivos</strong></TableCell>
                        <TableCell align="center"><strong>Total Casos</strong></TableCell>
                        <TableCell align="right"><strong>Acciones</strong></TableCell>
                    </TableRow>
                </TableHead>
                <TableBody>
                    {paginated.map((m, index) => (
                        <TableRow 
                            key={m.id} hover sx={{ 
                                cursor: "pointer",
                                bgcolor: index % 2 === 0 ? "rgba(0,0,0,0.02)" : "transparent",
                                transition: "background-color 0.2s"
                            }} 
                            onClick={() => navigate(`/proyectos/${proyectoId}/modulos/${m.id}`)}
                        >
                            <TableCell><LayersIcon color="primary" sx={{ opacity: 0.7 }} /></TableCell>
                            <TableCell><Typography variant="body2" fontWeight={600}>{m.nombre}</Typography></TableCell>
                            <TableCell>{m.tipo_interfaz}</TableCell>
                            <TableCell>{m.tipo_gui}</TableCell>
                            <TableCell align="center">
                                <Tooltip title={`${m.casos_activos ?? 0} casos activos`}>
                                    <Chip
                                        size="small"
                                        variant="outlined"
                                        color="success"
                                        label={m.casos_activos ?? 0}
                                        sx={{ fontWeight: 600, minWidth: 38, height: 24 }}
                                    />
                                </Tooltip>
                            </TableCell>
                            <TableCell align="center">
                                <Tooltip title={`${m.casos_inactivos ?? 0} casos inactivos`}>
                                    <Chip
                                        size="small"
                                        variant="outlined"
                                        color={(m.casos_inactivos > 0) ? "error" : "default"}
                                        label={m.casos_inactivos ?? 0}
                                        sx={{
                                            fontWeight: 600,
                                            minWidth: 38,
                                            height: 24,
                                            opacity: (m.casos_inactivos > 0) ? 1 : 0.6
                                        }}
                                    />
                                </Tooltip>
                            </TableCell>
                            <TableCell align="center">
                                <Tooltip title={`${m.total_casos ?? 0} casos de prueba en total`}>
                                    <Chip
                                        size="small"
                                        variant="outlined"
                                        color="info"
                                        label={m.total_casos ?? 0}
                                        sx={{ fontWeight: 600, minWidth: 38, height: 24 }}
                                    />
                                </Tooltip>
                            </TableCell>
                            <TableCell align="right">
                                <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                                    <Tooltip title="Usuarios Asignados">
                                        <IconButton
                                            size="small"
                                            color="info"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setAssignmentModalModule(m);
                                            }}
                                        >
                                            <GroupIcon fontSize="small" />
                                        </IconButton>
                                    </Tooltip>
                                    <Tooltip title="Ver Detalle">
                                        <IconButton size="small" color="primary" onClick={(e) => { e.stopPropagation(); navigate(`/proyectos/${proyectoId}/modulos/${m.id}`); }}>
                                            <VisibilityIcon fontSize="small" />
                                        </IconButton>
                                    </Tooltip>
                                    {can("modulo_editar") && (
                                        <Tooltip title="Editar configuración">
                                            <IconButton size="small" color="primary" onClick={(e) => { e.stopPropagation(); navigate(`/proyectos/${proyectoId}/modulos/${m.id}/editar`); }}>
                                                <EditIcon fontSize="small" />
                                            </IconButton>
                                        </Tooltip>
                                    )}
                                    {can("modulo_eliminar") && (
                                        <Tooltip title="Eliminar módulo">
                                            <IconButton size="small" color="error" onClick={async (e) => { e.stopPropagation(); if(confirm("¿Eliminar módulo?")) { await deleteModulo(m.id); loadData(); } }}>
                                                <DeleteIcon fontSize="small" />
                                            </IconButton>
                                        </Tooltip>
                                    )}
                                </Stack>
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
            <TablePagination component="div" count={modulosFiltrados.length} page={page} onPageChange={(e, n) => setPage(n)} rowsPerPage={rowsPerPage} onRowsPerPageChange={(e) => { setRowsPerPage(e.target.value); setPage(0); }} labelRowsPerPage="Filas por página" />
        </Paper>

        {/* DIALOG DE ASIGNACIÓN DE USUARIOS AL MÓDULO */}
        <Dialog
            open={Boolean(assignmentModalModule)}
            onClose={() => setAssignmentModalModule(null)}
            maxWidth="md"
            fullWidth
        >
            <DialogTitle sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <Stack direction="row" spacing={1} alignItems="center">
                    <GroupIcon color="primary" />
                    <Typography variant="h6" fontWeight={700}>
                        Usuarios Asignados: {assignmentModalModule?.nombre}
                    </Typography>
                </Stack>
                <IconButton onClick={() => setAssignmentModalModule(null)} size="small">
                    <CloseIcon />
                </IconButton>
            </DialogTitle>
            <DialogContent dividers sx={{ p: 2 }}>
                {assignmentModalModule && (
                    <ModuleAssignmentEditor moduloId={assignmentModalModule.id} />
                )}
            </DialogContent>
            <DialogActions>
                <Button onClick={() => setAssignmentModalModule(null)}>Cerrar</Button>
            </DialogActions>
        </Dialog>
        </>
    );
};

export default ModuleList;