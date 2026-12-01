import { useEffect, useState, useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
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
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
} from "@mui/material";

import SearchIcon from "@mui/icons-material/Search";
import AddIcon from "@mui/icons-material/Add";
import VisibilityIcon from "@mui/icons-material/Visibility";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import GroupIcon from "@mui/icons-material/Group";
import CloseIcon from "@mui/icons-material/Close";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";
import FactCheckIcon from "@mui/icons-material/FactCheck";

import CaseAssignmentEditor from "./components/CaseAssignmentEditor";
import { getCasosPorModulo, deleteCasoPrueba, clonarCasoPrueba } from "../../api/casosPrueba";
import { getModulosPorProyecto } from "../../api/modulos";
import usePermission from "/src/hooks/usePermission";
import HelpGuideModal from "../../components/HelpGuideModal";

const AYUDA_CASOS_GRILLA = {
  title: "Guía de Casos de Prueba y Acciones de la Grilla",
  subtitle: "Referencia técnica del ciclo de vida de casos, significado de columnas y funcionamiento de cada botón de acción",
  icon: <FactCheckIcon color="primary" fontSize="large" />,
  data: {
    significado: (
      <Box sx={{ typography: "body2", lineHeight: 1.7 }}>
        La <strong>Grilla de Casos de Prueba del Módulo</strong> es el centro de control operativo donde se listan, organizan y gestionan los escenarios de validación funcional, automatizada y técnica asociados a este módulo del sistema.
        <br /><br />
        Cada fila representa una prueba independiente que valida un comportamiento esperado de la pantalla o servicio backend (UI/UX, endpoints REST, consultas SQL o scripts de validación), registrando su porcentaje de tolerancia de éxito y su historial de corridas.
      </Box>
    ),
    uso: [
      "1. 👥 USUARIOS ASIGNADOS (Ícono Grupo): Abre el diálogo de asignación múltiple para vincular testers, desarrolladores o responsables de calidad específicos a este caso.",
      "2. 👁️ VER DETALLE TÉCNICO (Ícono Ojo): Accede al 'Centro de Diseño y Ejecución' donde se configuran los pasos del caso (llamadas API, queries SQL, scripts Python o pasos manuales), variables de entorno, aserciones y corridas bajo demanda.",
      "3. ✏️ EDITAR CASO (Ícono Lápiz): Permite modificar las propiedades generales del caso: nombre, objetivo, precondiciones, postcondiciones, estado (activo/inactivo/borrador), porcentaje de aceptación y perfil de prueba.",
      "4. 📋 CLONAR CASO (Ícono Copiar / Clonar): Genera una copia en profundidad ('deep copy') del caso y de la totalidad de sus pasos y aserciones. Requiere un nuevo nombre obligatorio y reinicia a cero el historial de ejecuciones y evidencias.",
      "5. 🗑️ ELIMINAR CASO (Ícono Papelera): Borra de forma definitiva el caso de prueba, todos sus pasos configurados y el histórico de ejecuciones.",
      "6. ➕ BOTÓN NUEVO CASO: Abre el formulario asistido para dar de alta un caso de prueba en blanco dentro del módulo actual.",
      "7. RESALTADO VISUAL DE RENGLONES: Si un caso posee '0 (Sin ejecutar)', la fila completa se destaca con color de acento/aviso institucional para alertar visualmente al equipo de que la prueba nunca ha sido corrida."
    ],
    donde: [
      "• En el día a día de QA: Para supervisar el estado de cobertura de pruebas de cada módulo antes de un pase a producción.",
      "• Al duplicar pantallas similares: Usando el botón 'Clonar Caso' para ahorrar tiempo al testear formularios o vistas homogéneas.",
      "• Para priorizar tareas de testing: Identificando rápidamente los renglones resaltados en amarillo/aviso que indican casos nuevos pendientes de su primera ejecución."
    ],
    ejemplos: [
      {
        titulo: "👥 Asignación de Responsables",
        valor: "Acción: Asignar Tester",
        desc: "Permite delimitar qué miembros del equipo deben resolver los pasos manuales o verificar los fallos del caso."
      },
      {
        titulo: "📋 Clonado Profundo (Deep Copy)",
        valor: "Original: 'Pantalla Facturación' ➔ Clon: 'Pantalla Facturación - Modales'",
        desc: "Hereda los pasos y aserciones del original con 0 ejecuciones y versión 1 lista para probar."
      },
      {
        titulo: "⚡ Resaltado '0 (Sin ejecutar)'",
        valor: "Estado de ejecución: 0 corridas",
        desc: "Renglón con fondo y tipografía en color de aviso configurado para guiar la atención del tester."
      },
      {
        titulo: "🎯 Porcentaje de Aceptación",
        valor: "Aceptación: 100% (o rango 1%-100%)",
        desc: "Umbral mínimo de validaciones que deben cumplirse para dar el caso por Exitoso."
      }
    ]
  }
};

const CaseList = () => {
    const { id, moduloId } = useParams();
    const navigate = useNavigate();
    const { can, user } = usePermission();

    const [casos, setCasos] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [filtroNombre, setFiltroNombre] = useState("");
    const [filtroEstado, setFiltroEstado] = useState("");
    const [misCasos, setMisCasos] = useState(true);
    const [assignmentModalCaso, setAssignmentModalCaso] = useState(null);
    const [page, setPage] = useState(0);
    const [rowsPerPage, setRowsPerPage] = useState(10);
    const [openHelpGuide, setOpenHelpGuide] = useState(false);

    const [cloneModalOpen, setCloneModalOpen] = useState(false);
    const [casoAClonar, setCasoAClonar] = useState(null);
    const [nuevoNombreClon, setNuevoNombreClon] = useState("");
    const [modulosProyecto, setModulosProyecto] = useState([]);
    const [moduloDestinoId, setModuloDestinoId] = useState(Number(moduloId) || "");
    const [loadingModulos, setLoadingModulos] = useState(false);
    const [cloningLoading, setCloningLoading] = useState(false);
    const [cloneError, setCloneError] = useState("");
    const [cloneSuccessMsg, setCloneSuccessMsg] = useState("");

    const handleOpenCloneModal = async (caso) => {
        setCasoAClonar(caso);
        setNuevoNombreClon(`${caso.nombre} (Copia)`);
        setModuloDestinoId(Number(moduloId) || "");
        setCloneError("");
        setCloneSuccessMsg("");
        setCloneModalOpen(true);

        if (id) {
            try {
                setLoadingModulos(true);
                const mods = await getModulosPorProyecto(id);
                setModulosProyecto(Array.isArray(mods) ? mods : []);
            } catch (err) {
                console.error("Error cargando módulos del proyecto:", err);
                setModulosProyecto([]);
            } finally {
                setLoadingModulos(false);
            }
        }
    };

    const handleConfirmClone = async () => {
        const trimmed = nuevoNombreClon.trim();
        const targetModuloId = Number(moduloDestinoId) || Number(moduloId);
        if (!trimmed) {
            setCloneError("El nombre del nuevo caso es obligatorio.");
            return;
        }
        if (
            targetModuloId === Number(moduloId) &&
            trimmed.toLowerCase() === (casoAClonar?.nombre || "").toLowerCase()
        ) {
            setCloneError("Debes especificar un nombre diferente al caso original en el mismo módulo.");
            return;
        }
        try {
            setCloningLoading(true);
            setCloneError("");
            const nuevoCaso = await clonarCasoPrueba(casoAClonar.id, {
                nombre: trimmed,
                modulo_id: targetModuloId,
            });
            const esOtroModulo = targetModuloId !== Number(moduloId);
            const modDest = modulosProyecto.find((m) => Number(m.id) === targetModuloId);
            setCloneSuccessMsg(
                esOtroModulo
                    ? `¡Caso "${nuevoCaso.nombre}" clonado exitosamente en el módulo "${modDest?.nombre || `#${targetModuloId}`}"!`
                    : `¡Caso "${nuevoCaso.nombre}" clonado exitosamente con todos sus pasos!`
            );
            if (!esOtroModulo) {
                await loadCasos();
            }
            setTimeout(() => {
                setCloneModalOpen(false);
                setCloneSuccessMsg("");
            }, 1300);
        } catch (err) {
            const msg = err.response?.data?.detail || "Error al clonar el caso de prueba.";
            setCloneError(msg);
        } finally {
            setCloningLoading(false);
        }
    };

    const casosFiltrados = useMemo(() => {
        return casos.filter((c) => {
            const matchNombre = !filtroNombre ||
                (c.nombre && c.nombre.toLowerCase().includes(filtroNombre.toLowerCase())) ||
                (c.objetivo && c.objetivo.toLowerCase().includes(filtroNombre.toLowerCase())) ||
                (c.descripcion && c.descripcion.toLowerCase().includes(filtroNombre.toLowerCase()));
            const matchEstado = !filtroEstado || c.estado === filtroEstado;
            const matchMisCasos = !misCasos || (
                c.usuarios_relacion?.some(u => (u.usuario_id || u.usuario?.id) === user?.id) ||
                c.asignado_a_usuario_id === user?.id ||
                c.asignado_a?.id === user?.id
            );
            return matchNombre && matchEstado && matchMisCasos;
        });
    }, [casos, filtroNombre, filtroEstado, misCasos, user]);

    const paginated = useMemo(() => {
        const start = page * rowsPerPage;
        return casosFiltrados.slice(start, start + rowsPerPage);
    }, [casosFiltrados, page, rowsPerPage]);

    const loadCasos = async () => {
        try {
            setLoading(true);
            const data = await getCasosPorModulo(moduloId);
            setCasos(data || []);
            setError(null);
        } catch {
            setError("No se pudieron cargar los casos de prueba.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadCasos();
    }, [moduloId]);

    if (loading)
        return (
            <Box sx={{ mt: 2 }}>
                <Typography>Cargando casos...</Typography>
            </Box>
        );

    if (error)
        return (
            <Box sx={{ mt: 2 }}>
                <Typography color="error">{error}</Typography>
            </Box>
        );

    return (
        <>
            {/* BARRA DE FILTROS ESTILO APIS */}
            <Paper elevation={3} sx={{ p: 2, mb: 3, borderRadius: 3 }}>
                <Grid container spacing={2}>
                    <Grid size={{ xs: 12, md: 5 }}>
                        <TextField
                            fullWidth
                            size="small"
                            label="Buscar por nombre u objetivo"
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

                    <Grid size={{ xs: 12, sm: 6, md: 3 }} sx={{ display: "flex", alignItems: "center" }}>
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
                                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                    Mis casos de prueba
                                </Typography>
                            }
                        />
                    </Grid>

                    <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                        <TextField
                            select
                            fullWidth
                            size="small"
                            label="Estado"
                            InputLabelProps={{ shrink: true }}
                            value={filtroEstado}
                            onChange={(e) => {
                                setFiltroEstado(e.target.value);
                                setPage(0);
                            }}
                        >
                            <MenuItem value="">Todos los Estados</MenuItem>
                            <MenuItem value="activo">Activo</MenuItem>
                            <MenuItem value="inactivo">Inactivo</MenuItem>
                            <MenuItem value="borrador">Borrador</MenuItem>
                        </TextField>
                    </Grid>
                </Grid>
            </Paper>

            {/* TABLA DE CASOS */}
            <Paper
                elevation={3}
                sx={{
                    p: 2,
                    borderRadius: 3,
                    background: (theme) =>
                        theme.palette.mode === "light"
                            ? "rgba(255,255,255,0.85)"
                            : "rgba(15,15,15,0.9)",
                    backdropFilter: "blur(10px)",
                }}
            >
                {/* HEADER */}
                <Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                    sx={{ mb: 2 }}
                >
                    <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                        Casos de Prueba del Módulo ({casosFiltrados.length})
                    </Typography>

                    <Stack direction="row" spacing={1.5} alignItems="center">
                        <Tooltip title="Guía y Ayuda: Acciones de la Grilla y Casos de Prueba">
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
                                    }
                                }}
                            >
                                <HelpOutlineIcon fontSize="small" />
                            </IconButton>
                        </Tooltip>

                        <Tooltip title={!can("caso_crear") ? "No tenés permiso para crear casos de prueba (requiere 'caso_crear')" : ""}>
                            <span>
                                <Button
                                    variant="outlined"
                                    startIcon={<AddIcon />}
                                    disabled={!can("caso_crear")}
                                    onClick={() =>
                                        navigate(`/proyectos/${id}/modulos/${moduloId}/casos/crear`)
                                    }
                                >
                                    Nuevo Caso
                                </Button>
                            </span>
                        </Tooltip>
                    </Stack>
                </Stack>

                {/* ESTADO VACÍO */}
                {casosFiltrados.length === 0 ? (
                <Box sx={{ py: 4, textAlign: "center" }}>
                    <Typography variant="body1" sx={{ mb: 1 }}>
                        No hay casos registrados.
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                        Creá el primer caso de prueba para comenzar.
                    </Typography>
                </Box>
            ) : (
                <>
                <Table size="small">
                    <TableHead sx={{ bgcolor: "rgba(0, 92, 162, 0.05)" }}>
                        <TableRow>
                            <TableCell><strong>Nombre</strong></TableCell>
                            <TableCell><strong>Estado</strong></TableCell>
                            <TableCell><strong>Aceptación</strong></TableCell>
                            <TableCell align="center"><strong>Ejecuciones</strong></TableCell>
                            <TableCell align="right"><strong>Acciones</strong></TableCell>
                        </TableRow>
                    </TableHead>

                    <TableBody>
                        {paginated.map((caso, index) => {
                            const cantEjecuciones = caso.cantidad_ejecuciones ?? (caso.ejecuciones ? caso.ejecuciones.length : 0);
                            const sinEjecutar = cantEjecuciones === 0;

                            const highlightTextColor = (theme) =>
                                theme.palette.mode === "dark"
                                    ? (theme.palette.secondary.main || "#FEC800")
                                    : (theme.palette.warning.dark || "#C75100");

                            return (
                                <TableRow
                                    key={caso.id}
                                    hover
                                    sx={{
                                        backgroundColor: (theme) => {
                                            if (sinEjecutar) {
                                                return theme.palette.mode === "dark"
                                                    ? "rgba(254, 200, 0, 0.06)"
                                                    : "rgba(237, 108, 2, 0.05)";
                                            }
                                            return index % 2 === 0
                                                ? "rgba(0,0,0,0.02)"
                                                : "transparent";
                                        },
                                        transition: "background-color 0.2s",
                                    }}
                                >
                                    <TableCell sx={{ color: (theme) => sinEjecutar ? highlightTextColor(theme) : "inherit" }}>
                                        <Typography
                                            variant="body2"
                                            fontWeight={600}
                                            sx={{ color: (theme) => sinEjecutar ? highlightTextColor(theme) : "inherit" }}
                                        >
                                            {caso.nombre}
                                        </Typography>
                                    </TableCell>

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
                                                    ? caso.estado.charAt(0).toUpperCase() + caso.estado.slice(1).toLowerCase()
                                                    : "-"
                                            }
                                            sx={{
                                                fontWeight: 600,
                                                fontSize: "0.75rem",
                                            }}
                                        />
                                    </TableCell>

                                    <TableCell sx={{ color: (theme) => sinEjecutar ? highlightTextColor(theme) : "inherit", fontWeight: sinEjecutar ? 600 : "normal" }}>
                                        {caso.porcentaje_aceptacion != null
                                            ? `${caso.porcentaje_aceptacion}%`
                                            : "-"}
                                    </TableCell>

                                    <TableCell align="center">
                                        {sinEjecutar ? (
                                            <Chip
                                                size="small"
                                                label="0 (Sin ejecutar)"
                                                variant="outlined"
                                                sx={{
                                                    fontWeight: 700,
                                                    fontSize: "0.75rem",
                                                    color: (theme) => highlightTextColor(theme),
                                                    borderColor: (theme) => highlightTextColor(theme),
                                                    bgcolor: (theme) =>
                                                        theme.palette.mode === "dark"
                                                            ? "rgba(254, 200, 0, 0.12)"
                                                            : "rgba(237, 108, 2, 0.08)",
                                                }}
                                            />
                                        ) : (
                                            <Chip
                                                size="small"
                                                label={`${cantEjecuciones} ${cantEjecuciones === 1 ? "ejecución" : "ejecuciones"}`}
                                                color="primary"
                                                variant="outlined"
                                                sx={{ fontWeight: 600, fontSize: "0.75rem" }}
                                            />
                                        )}
                                    </TableCell>

                                    <TableCell align="right">
                                        <Stack direction="row" spacing={1} justifyContent="flex-end">
                                            <Tooltip title="Usuarios Asignados">
                                                <IconButton
                                                    size="small"
                                                    color="info"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setAssignmentModalCaso(caso);
                                                    }}
                                                >
                                                    <GroupIcon fontSize="small" />
                                                </IconButton>
                                            </Tooltip>

                                            <Tooltip title="Ver caso">
                                                <IconButton
                                                    size="small"
                                                    color="primary"
                                                    onClick={() =>
                                                        navigate(
                                                            `/proyectos/${id}/modulos/${moduloId}/casos/${caso.id}`
                                                        )
                                                    }
                                                >
                                                    <VisibilityIcon fontSize="small" />
                                                </IconButton>
                                            </Tooltip>

                                            <Tooltip title={!can("caso_editar") ? "No tenés permiso para editar casos (requiere 'caso_editar')" : "Editar caso"}>
                                                <span>
                                                    <IconButton
                                                        size="small"
                                                        color="primary"
                                                        disabled={!can("caso_editar")}
                                                        onClick={() =>
                                                            navigate(
                                                                `/proyectos/${id}/modulos/${moduloId}/casos/${caso.id}/editar`
                                                            )
                                                        }
                                                    >
                                                        <EditIcon fontSize="small" />
                                                    </IconButton>
                                                </span>
                                            </Tooltip>

                                            <Tooltip title={!can("caso_crear") ? "No tenés permiso para clonar casos (requiere 'caso_crear')" : "Clonar caso (copia con todos sus pasos)"}>
                                                <span>
                                                    <IconButton
                                                        size="small"
                                                        color="secondary"
                                                        disabled={!can("caso_crear")}
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            if (can("caso_crear")) handleOpenCloneModal(caso);
                                                        }}
                                                    >
                                                        <ContentCopyIcon fontSize="small" />
                                                    </IconButton>
                                                </span>
                                            </Tooltip>

                                            <Tooltip title={!can("caso_eliminar") ? "No tenés permiso para eliminar casos (requiere 'caso_eliminar')" : "Eliminar caso"}>
                                                <span>
                                                    <IconButton
                                                        size="small"
                                                        color="error"
                                                        disabled={!can("caso_eliminar")}
                                                        onClick={() => {
                                                            if (!can("caso_eliminar")) return;
                                                            if (
                                                                !window.confirm("¿Eliminar caso de prueba?")
                                                            )
                                                                return;
                                                            deleteCasoPrueba(caso.id).then(loadCasos);
                                                        }}
                                                    >
                                                        <DeleteIcon fontSize="small" />
                                                    </IconButton>
                                                </span>
                                            </Tooltip>
                                        </Stack>
                                    </TableCell>
                                </TableRow>
                            );
                        })}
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

        {/* DIALOG DE ASIGNACIÓN DE USUARIOS AL CASO */}
        <Dialog
            open={Boolean(assignmentModalCaso)}
            onClose={() => setAssignmentModalCaso(null)}
            maxWidth="md"
            fullWidth
        >
            <DialogTitle sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <Stack direction="row" spacing={1} alignItems="center">
                    <GroupIcon color="primary" />
                    <Typography variant="h6" fontWeight={700}>
                        Usuarios Asignados: {assignmentModalCaso?.nombre}
                    </Typography>
                </Stack>
                <IconButton onClick={() => setAssignmentModalCaso(null)} size="small">
                    <CloseIcon />
                </IconButton>
            </DialogTitle>
            <DialogContent dividers sx={{ p: 2 }}>
                {assignmentModalCaso && (
                    <CaseAssignmentEditor casoId={assignmentModalCaso.id} />
                )}
            </DialogContent>
            <DialogActions>
                <Button onClick={() => setAssignmentModalCaso(null)}>Cerrar</Button>
            </DialogActions>
        </Dialog>

        {/* DIALOG DE CLONAR CASO DE PRUEBA */}
        <Dialog
            open={cloneModalOpen}
            onClose={() => !cloningLoading && setCloneModalOpen(false)}
            maxWidth="sm"
            fullWidth
        >
            <DialogTitle sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <Stack direction="row" spacing={1} alignItems="center">
                    <ContentCopyIcon color="primary" />
                    <Typography variant="h6" fontWeight={700}>
                        Clonar Caso de Prueba
                    </Typography>
                </Stack>
                <IconButton
                    disabled={cloningLoading}
                    onClick={() => setCloneModalOpen(false)}
                    size="small"
                >
                    <CloseIcon />
                </IconButton>
            </DialogTitle>

            <DialogContent dividers sx={{ p: 3 }}>
                {!can("caso_crear") && (
                    <Alert severity="warning" sx={{ mb: 2 }}>
                        <strong>Modo Solo Lectura:</strong> No poseés permisos para clonar o crear casos de prueba (requiere permiso <code>caso_crear</code>).
                    </Alert>
                )}

                <Typography variant="body2" color="text.secondary" sx={{ mb: 2, lineHeight: 1.6 }}>
                    Se generará una copia completa del caso <strong>"{casoAClonar?.nombre}"</strong> incluyendo todos sus pasos, orden, aserciones y configuraciones de prueba. Las ejecuciones pasadas y evidencias visuales se reinician a cero.
                </Typography>

                {cloneError && (
                    <Alert severity="error" sx={{ mb: 2 }}>
                        {cloneError}
                    </Alert>
                )}

                {cloneSuccessMsg && (
                    <Alert severity="success" sx={{ mb: 2 }}>
                        {cloneSuccessMsg}
                    </Alert>
                )}

                <TextField
                    select
                    fullWidth
                    required
                    label="Módulo Destino"
                    value={moduloDestinoId}
                    onChange={(e) => {
                        setModuloDestinoId(Number(e.target.value));
                        if (cloneError) setCloneError("");
                    }}
                    disabled={cloningLoading || loadingModulos}
                    helperText={
                        Number(moduloDestinoId) === Number(moduloId)
                            ? "Por defecto se clona en el módulo actual. Podés elegir otro módulo del proyecto."
                            : "El caso y todos sus pasos se clonarán en el módulo seleccionado."
                    }
                    sx={{ mt: 1, mb: 2 }}
                >
                    {modulosProyecto.length === 0 ? (
                        <MenuItem value={Number(moduloId)}>
                            {loadingModulos ? "Cargando módulos..." : `Módulo actual (#${moduloId})`}
                        </MenuItem>
                    ) : (
                        modulosProyecto.map((m) => (
                            <MenuItem key={m.id} value={Number(m.id)}>
                                {m.nombre}{Number(m.id) === Number(moduloId) ? " (Actual)" : ""}
                            </MenuItem>
                        ))
                    )}
                </TextField>

                <TextField
                    fullWidth
                    required
                    autoFocus
                    label="Nuevo Nombre del Caso de Prueba"
                    placeholder="Ej: Pantalla Pagos - Validación de Formulario..."
                    value={nuevoNombreClon}
                    onChange={(e) => {
                        setNuevoNombreClon(e.target.value);
                        if (cloneError) setCloneError("");
                    }}
                    disabled={cloningLoading}
                    helperText={
                        Number(moduloDestinoId) === Number(moduloId)
                            ? "El nombre es obligatorio y debe ser diferente al original en este módulo."
                            : "El nombre es obligatorio y no debe repetirse en el módulo destino."
                    }
                    error={Boolean(cloneError)}
                    sx={{ mt: 0.5 }}
                />
            </DialogContent>

            <DialogActions sx={{ p: 2, px: 3 }}>
                <Button
                    onClick={() => setCloneModalOpen(false)}
                    disabled={cloningLoading}
                >
                    Cancelar
                </Button>
                <Button
                    variant="contained"
                    color="primary"
                    onClick={handleConfirmClone}
                    disabled={cloningLoading || !nuevoNombreClon.trim() || !can("caso_crear")}
                    startIcon={cloningLoading ? <CircularProgress size={18} color="inherit" /> : <ContentCopyIcon />}
                    sx={{ fontWeight: 700 }}
                >
                    {cloningLoading ? "Clonando..." : "Clonar Caso"}
                </Button>
            </DialogActions>
        </Dialog>

        {/* MODAL DE AYUDA CONTEXTUAL INSTITUCIONAL (LOS 4 PILARES) */}
        <HelpGuideModal
            open={openHelpGuide}
            onClose={() => setOpenHelpGuide(false)}
            title={AYUDA_CASOS_GRILLA.title}
            subtitle={AYUDA_CASOS_GRILLA.subtitle}
            icon={AYUDA_CASOS_GRILLA.icon}
            data={AYUDA_CASOS_GRILLA.data}
        />
        </>
    );
};

export default CaseList;
