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
import PersonOutlineIcon from "@mui/icons-material/PersonOutline";
import PersonIcon from "@mui/icons-material/Person";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";
import ModuleAssignmentEditor from "./components/ModuleAssignmentEditor";
import HelpGuideModal from "../../components/HelpGuideModal";
import {
    getModulosPorProyecto,
    deleteModulo,
    toggleModuloWorkingOn,
    toggleModuloFinished,
} from "../../api/modulos";
import usePermission from "/src/hooks/usePermission";

const AYUDA_MODULOS_GRILLA = {
    title: "Guía de Módulos del Proyecto y Acciones de la Grilla",
    subtitle: "Significado de columnas, estados operativos (Working On / Finished), filtros y botones de acción",
    icon: <LayersIcon color="primary" fontSize="large" />,
    data: {
        significado: (
            <Box sx={{ typography: "body2", lineHeight: 1.7 }}>
                La <strong>Grilla de Módulos del Proyecto</strong> organiza las distintas pantallas, secciones o servicios que componen el sistema bajo prueba.
                <br /><br />
                Desde aquí podés supervisar la cobertura de casos de prueba de cada módulo, coordinar quién está trabajando activamente en él (<strong>Working On</strong>) y señalar cuándo finalizó su validación (<strong>Finished</strong>).
            </Box>
        ),
        uso: [
            "1. FILTROS SUPERIORES: Permite buscar por nombre o descripción, filtrar por 'Mis módulos' (solo los asignados a tu usuario), y acotar por tipo de Interfaz (Pantalla, API, etc.) y GUI (Web, Mobile, etc.).",
            "2. COBERTURA DE CASOS (Casos Activos / Casos Inactivos / Total Casos): Muestra mediante badges verde (activos), rojo (inactivos) y celeste (total) cuántos casos de prueba tiene diseñados cada módulo.",
            "3. WORKING ON (Ícono silueta de usuario): Indica quién está trabajando actualmente en el módulo. Sin marcar muestra solo el borde de la silueta; al activarlo se rellena en color #84CFED. Al pasar el mouse muestra qué usuario lo activó. Requiere estar previamente asignado al módulo, y solo quien lo activó o un Administrador puede liberarlo.",
            "4. FINISHED (Ícono tilde circular): Indica que el trabajo/validación del módulo fue terminado. Sigue exactamente las mismas reglas que Working On: requiere asignación previa al módulo, muestra en el tooltip quién lo finalizó, y solo quien lo marcó o un Administrador puede revertirlo.",
            "5. ACCIONES DE LA FILA: 👥 Usuarios Asignados (gestiona quién participa en el módulo), 👁 Ver Detalle (abre el módulo y sus casos de prueba), ✏️ Editar configuración y 🗑️ Eliminar módulo (sujetos a permisos)."
        ],
        donde: [
            "Coordinación diaria de QA y Desarrollo: Evita que dos personas trabajen a la vez sobre el mismo módulo sin saberlo usando 'Working On'.",
            "Seguimiento de avance del sprint o release: Permite identificar de un vistazo qué módulos ya están marcados como 'Finished' y cuántos casos activos cubren cada uno."
        ],
        ejemplos: [
            {
                titulo: "Tomar un módulo para trabajar",
                categoria: "WORKING ON",
                valor: "Silueta borde → Fondo #84CFED",
                desc: "Primero asegurate de estar asignado en '👥 Usuarios Asignados'; luego hacé clic en el ícono de 'Working On' para avisar al equipo que estás trabajando en ese módulo."
            },
            {
                titulo: "Marcar módulo como terminado",
                categoria: "FINISHED",
                valor: "Tilde borde → Tilde verde relleno",
                desc: "Cuando termines las pruebas o correcciones del módulo, activá 'Finished'. Al pasar el mouse, el equipo verá tu nombre como responsable del cierre."
            }
        ]
    }
};

const ModuleList = ({ proyectoId }) => {
    const [modulos, setModulos] = useState([]);
    const [page, setPage] = useState(0);
    const [rowsPerPage, setRowsPerPage] = useState(10);
    const [assignmentModalModule, setAssignmentModalModule] = useState(null);
    const [filtroNombre, setFiltroNombre] = useState("");
    const [filtroInterfaz, setFiltroInterfaz] = useState("");
    const [filtroGUI, setFiltroGUI] = useState("");
    const navigate = useNavigate();
    const { can, user, hasRole } = usePermission();
    const esAdmin = hasRole("ADMINISTRADOR");
    const [misModulos, setMisModulos] = useState(true);
    const [togglingWorkingId, setTogglingWorkingId] = useState(null);
    const [togglingFinishedId, setTogglingFinishedId] = useState(null);
    const [openHelpGuide, setOpenHelpGuide] = useState(false);

    const handleToggleWorkingOn = async (e, modulo) => {
        e.stopPropagation();
        try {
            setTogglingWorkingId(modulo.id);
            const updated = await toggleModuloWorkingOn(modulo.id);
            setModulos((prev) =>
                prev.map((item) => (item.id === modulo.id ? { ...item, ...updated } : item))
            );
        } catch (err) {
            const msg =
                err.response?.data?.detail ||
                "No se pudo actualizar el estado 'Working On' del módulo.";
            alert(msg);
        } finally {
            setTogglingWorkingId(null);
        }
    };

    const handleToggleFinished = async (e, modulo) => {
        e.stopPropagation();
        try {
            setTogglingFinishedId(modulo.id);
            const updated = await toggleModuloFinished(modulo.id);
            setModulos((prev) =>
                prev.map((item) => (item.id === modulo.id ? { ...item, ...updated } : item))
            );
        } catch (err) {
            const msg =
                err.response?.data?.detail ||
                "No se pudo actualizar el estado 'Finished' del módulo.";
            alert(msg);
        } finally {
            setTogglingFinishedId(null);
        }
    };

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
                <Stack direction="row" spacing={1.5} alignItems="center">
                    <Tooltip title="Guía y Ayuda: Columnas, estados y acciones de la grilla de Módulos">
                        <IconButton
                            color="primary"
                            onClick={() => setOpenHelpGuide(true)}
                            sx={{
                                bgcolor: (theme) =>
                                    theme.palette.mode === "dark"
                                        ? "rgba(255,255,255,0.06)"
                                        : "rgba(0,92,162,0.08)",
                                border: (theme) =>
                                    theme.palette.mode === "dark"
                                        ? "1px solid rgba(255,255,255,0.12)"
                                        : "1px solid rgba(0,92,162,0.2)",
                                "&:hover": {
                                    bgcolor: (theme) =>
                                        theme.palette.mode === "dark"
                                            ? "rgba(255,255,255,0.12)"
                                            : "rgba(0,92,162,0.15)",
                                },
                            }}
                        >
                            <HelpOutlineIcon fontSize="small" />
                        </IconButton>
                    </Tooltip>

                    {can("modulo_crear") && (
                        <Button variant="contained" startIcon={<AddIcon />} onClick={() => navigate(`/proyectos/${proyectoId}/modulos/crear`)}>
                            Nuevo Módulo
                        </Button>
                    )}
                </Stack>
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
                        <TableCell align="center"><strong>Working On</strong></TableCell>
                        <TableCell align="center"><strong>Finished</strong></TableCell>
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
                            <TableCell align="center" onClick={(e) => e.stopPropagation()}>
                                {(() => {
                                    const activo = Boolean(m.is_working_on);
                                    const esAsignado =
                                        m.responsable_id === user?.id ||
                                        Boolean(m.usuarios_relacion?.some((u) => (u.usuario_id || u.usuario?.id) === user?.id));
                                    const esQuienActivo = activo && m.working_on_user_id === user?.id;
                                    const puedeCambiar = activo ? (esQuienActivo || esAdmin) : esAsignado;

                                    let tooltipText = "";
                                    if (activo) {
                                        const nombreTrabajando = m.working_on_user_nombre || "Usuario asignado";
                                        tooltipText = puedeCambiar
                                            ? `Trabajando: ${nombreTrabajando} (Clic para desactivar)`
                                            : `Trabajando: ${nombreTrabajando} (Solo ${nombreTrabajando} o un Administrador puede cambiarlo)`;
                                    } else {
                                        tooltipText = esAsignado
                                            ? "Marcar que estoy trabajando en este módulo (Working On)"
                                            : "Debés estar asignado a este módulo previamente para activar 'Working On'";
                                    }

                                    return (
                                        <Tooltip title={tooltipText} arrow>
                                            <span>
                                                <IconButton
                                                    size="small"
                                                    disabled={!puedeCambiar || togglingWorkingId === m.id}
                                                    onClick={(e) => handleToggleWorkingOn(e, m)}
                                                    sx={{
                                                        width: 34,
                                                        height: 34,
                                                        borderRadius: "50%",
                                                        backgroundColor: activo ? "#84CFED" : "transparent",
                                                        border: activo
                                                            ? "1.5px solid #84CFED"
                                                            : (theme) =>
                                                                `1.5px solid ${
                                                                    theme.palette.mode === "dark"
                                                                        ? "rgba(255,255,255,0.35)"
                                                                        : "rgba(0,0,0,0.3)"
                                                                }`,
                                                        color: activo
                                                            ? "#0B1929"
                                                            : (theme) =>
                                                                theme.palette.mode === "dark"
                                                                    ? "rgba(255,255,255,0.75)"
                                                                    : "rgba(0,0,0,0.6)",
                                                        "&:hover": {
                                                            backgroundColor: activo
                                                                ? "#6EC3E6"
                                                                : "rgba(132, 207, 237, 0.16)",
                                                            borderColor: "#84CFED",
                                                        },
                                                        "&.Mui-disabled": {
                                                            backgroundColor: activo ? "#84CFED" : "transparent",
                                                            color: activo ? "#0B1929" : undefined,
                                                            opacity: activo ? 0.85 : 0.4,
                                                        },
                                                    }}
                                                >
                                                    {activo ? (
                                                        <PersonIcon fontSize="small" />
                                                    ) : (
                                                        <PersonOutlineIcon fontSize="small" />
                                                    )}
                                                </IconButton>
                                            </span>
                                        </Tooltip>
                                    );
                                })()}
                            </TableCell>
                            <TableCell align="center" onClick={(e) => e.stopPropagation()}>
                                {(() => {
                                    const terminado = Boolean(m.is_finished);
                                    const esAsignado =
                                        m.responsable_id === user?.id ||
                                        Boolean(m.usuarios_relacion?.some((u) => (u.usuario_id || u.usuario?.id) === user?.id));
                                    const esQuienTermino = terminado && m.finished_user_id === user?.id;
                                    const puedeCambiar = terminado ? (esQuienTermino || esAdmin) : esAsignado;

                                    let tooltipText = "";
                                    if (terminado) {
                                        const nombreTermino = m.finished_user_nombre || "Usuario asignado";
                                        tooltipText = puedeCambiar
                                            ? `Terminado por: ${nombreTermino} (Clic para desmarcar)`
                                            : `Terminado por: ${nombreTermino} (Solo ${nombreTermino} o un Administrador puede cambiarlo)`;
                                    } else {
                                        tooltipText = esAsignado
                                            ? "Marcar este módulo como terminado (Finished)"
                                            : "Debés estar asignado a este módulo previamente para marcarlo como 'Finished'";
                                    }

                                    return (
                                        <Tooltip title={tooltipText} arrow>
                                            <span>
                                                <IconButton
                                                    size="small"
                                                    disabled={!puedeCambiar || togglingFinishedId === m.id}
                                                    onClick={(e) => handleToggleFinished(e, m)}
                                                    sx={{
                                                        width: 34,
                                                        height: 34,
                                                        borderRadius: "50%",
                                                        backgroundColor: terminado ? "#4CAF50" : "transparent",
                                                        border: terminado
                                                            ? "1.5px solid #4CAF50"
                                                            : (theme) =>
                                                                `1.5px solid ${
                                                                    theme.palette.mode === "dark"
                                                                        ? "rgba(255,255,255,0.35)"
                                                                        : "rgba(0,0,0,0.3)"
                                                                }`,
                                                        color: terminado
                                                            ? "#FFFFFF"
                                                            : (theme) =>
                                                                theme.palette.mode === "dark"
                                                                    ? "rgba(255,255,255,0.75)"
                                                                    : "rgba(0,0,0,0.6)",
                                                        "&:hover": {
                                                            backgroundColor: terminado
                                                                ? "#43A047"
                                                                : "rgba(76, 175, 80, 0.16)",
                                                            borderColor: "#4CAF50",
                                                        },
                                                        "&.Mui-disabled": {
                                                            backgroundColor: terminado ? "#4CAF50" : "transparent",
                                                            color: terminado ? "#FFFFFF" : undefined,
                                                            opacity: terminado ? 0.85 : 0.4,
                                                        },
                                                    }}
                                                >
                                                    {terminado ? (
                                                        <CheckCircleIcon fontSize="small" />
                                                    ) : (
                                                        <CheckCircleOutlineIcon fontSize="small" />
                                                    )}
                                                </IconButton>
                                            </span>
                                        </Tooltip>
                                    );
                                })()}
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

        {/* MODAL DE AYUDA CONTEXTUAL DE MÓDULOS */}
        <HelpGuideModal
            open={openHelpGuide}
            onClose={() => setOpenHelpGuide(false)}
            title={AYUDA_MODULOS_GRILLA.title}
            subtitle={AYUDA_MODULOS_GRILLA.subtitle}
            icon={AYUDA_MODULOS_GRILLA.icon}
            data={AYUDA_MODULOS_GRILLA.data}
        />
        </>
    );
};

export default ModuleList;