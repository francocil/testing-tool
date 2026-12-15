// ============================================================
//  DETALLE DE PROYECTO - CON NAVEGACIÓN ANALÍTICA (TASK 60)
// ============================================================

import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
    Box,
    Typography,
    Paper,
    Stack,
    Button,
    Divider,
    IconButton,
    Tooltip,
} from "@mui/material";

import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import EditIcon from "@mui/icons-material/Edit";
import BarChartIcon from "@mui/icons-material/BarChart"; // 🔥 Icono para reportes
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";
import FolderSpecialIcon from "@mui/icons-material/FolderSpecial";

import { getProyecto } from "../../api/proyectos";
import {
    getProyectoDocumentos,
    uploadProyectoDocumento,
    deleteProyectoDocumento,
    downloadProyectoDocumento,
} from "../../api/proyectoDocumentos";

import DocumentUploader from "../../components/documents/DocumentUploader";
import DocumentList from "../../components/documents/DocumentList";
import ModuleList from "../modulos/ModuleList";
import ProjectAssignmentEditor from "./components/ProjectAssignmentEditor";
import HelpGuideModal from "../../components/HelpGuideModal";
import usePermission from "/src/hooks/usePermission";

const AYUDA_DETALLE_PROYECTO = {
    title: "Detalle del Proyecto y Gestión Integral",
    subtitle: "Vista central de datos institucionales, documentación, módulos, calidad y equipo asignado",
    icon: <FolderSpecialIcon color="primary" fontSize="large" />,
    data: {
        significado:
            "Esta pantalla concentra toda la información estructural y operativa de un Proyecto de QA: su objetivo y contexto funcional, la pertenencia institucional (Repartición, Dirección y Área), los documentos adjuntos, la grilla completa de Módulos (con casos activos/inactivos, Working On y Finished), el acceso al Reporte de Calidad y la asignación de usuarios del equipo.",
        uso: [
            "1. ACCIONES SUPERIORES: Usa 'Reporte de Calidad' para analizar métricas de aprobación/fallo del proyecto y 'Editar' para actualizar nombre, estado, versión, objetivo, contexto o ubicación institucional.",
            "2. DOCUMENTOS DEL PROYECTO: Arrastrá o seleccioná archivos (planes de prueba, especificaciones, PDFs) para adjuntarlos al proyecto; el equipo puede descargarlos en cualquier momento.",
            "3. MÓDULOS DEL PROYECTO: Creá, buscá o editá los módulos funcionales del sistema. Desde la grilla podés ver la cantidad de casos activos/inactivos/totales, indicar en qué módulo estás trabajando ('Working On') o marcarlo como terminado ('Finished'), y entrar a sus Casos de Prueba.",
            "4. USUARIOS ASIGNADOS AL PROYECTO: Si tenés permiso de administración, vinculá a los Testers, Desarrolladores y Responsables que participan en este proyecto para habilitar su trabajo y trazabilidad."
        ],
        donde: [
            "Como punto de partida para organizar un sistema en módulos y diseñar sus casos de prueba.",
            "Para consultar rápidamente el avance de QA por módulo (casos activos, quién está trabajando y qué módulos ya finalizaron).",
            "Para centralizar documentación oficial del proyecto y generar reportes ejecutivos de calidad."
        ],
        ejemplos: [
            {
                titulo: "Flujo recomendado de trabajo en un Proyecto",
                categoria: "Organización QA",
                desc: "Secuencia habitual desde la creación del proyecto hasta la certificación",
                valor: "1) Adjuntar especificación funcional en 'Documentos del Proyecto'\n2) Asignar Testers y Desarrolladores en 'Usuarios asignados'\n3) Crear Módulos (ej: Login, Novedades, Reportes)\n4) Marcar 'Working On' mientras se testea y 'Finished' al concluir\n5) Revisar métricas globales en 'Reporte de Calidad'"
            },
            {
                titulo: "Control de equipo con Working On / Finished",
                categoria: "Colaboración",
                desc: "Evita que dos testers ejecuten o modifiquen el mismo módulo al mismo tiempo",
                valor: "Silueta sin fondo -> Módulo libre\nÍcono relleno (#84CFED) -> En curso por el usuario indicado en el tooltip\nCheck verde (Finished) -> Módulo finalizado"
            }
        ]
    }
};

const ProjectDetail = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { can } = usePermission();

    const [proyecto, setProyecto] = useState(null);
    const [documentos, setDocumentos] = useState([]);
    const [error, setError] = useState(null);
    const [openHelpGuide, setOpenHelpGuide] = useState(false);

    // 1) PROTECCIÓN DE ACCESO
    if (!can("proyecto_ver_todos")) {
        return (
            <Box sx={{ p: 4 }}>
                <Typography variant="h4" color="error" fontWeight={700}>Acceso denegado</Typography>
                <Typography sx={{ mt: 1 }}>No tenés permiso para ver este proyecto.</Typography>
            </Box>
        );
    }

    const loadProyecto = async () => {
        try {
            const data = await getProyecto(id);
            setProyecto(data);
            setError(null);
        } catch (err) {
            console.error(err);
            setError("No se pudo cargar el proyecto.");
        }
    };

    const loadDocumentos = async () => {
        try {
            const data = await getProyectoDocumentos();
            setDocumentos(data.filter((d) => d.proyecto_id === Number(id)));
        } catch (err) {
            console.error(err);
        }
    };

    useEffect(() => {
        loadProyecto();
        loadDocumentos();
    }, [id]);

    const handleBack = () => navigate("/proyectos");
    
    const handleEdit = () => {
        if (!can("proyecto_editar")) {
            alert("No tenés permiso para editar proyectos.");
            return;
        }
        navigate(`/proyectos/${id}/editar`);
    };

    if (error) return <Box sx={{ p: 3 }}><Typography color="error">{error}</Typography></Box>;
    if (!proyecto) return <Box sx={{ p: 3 }}><Typography>Cargando proyecto...</Typography></Box>;

    const reparticionNombre = proyecto.reparticion?.nombre || "Sin repartición asignada";
    const direccionNombre = proyecto.direccion?.nombre || "Sin dirección asignada";
    const areaNombre = proyecto.area?.nombre || "Sin área asignada";

    return (
        <Box sx={{ p: 3 }}>
            {/* ENCABEZADO */}
            <Box sx={{ mb: 3, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <Stack direction="row" spacing={1.5} alignItems="center">
                    <Button variant="text" startIcon={<ArrowBackIcon />} onClick={handleBack}>Volver</Button>
                    <Typography variant="h5" sx={{ fontWeight: 600 }}>Detalle del Proyecto</Typography>
                    <Tooltip title="Guía de ayuda: Detalle del Proyecto">
                        <IconButton
                            color="primary"
                            size="small"
                            onClick={() => setOpenHelpGuide(true)}
                            sx={{ bgcolor: "rgba(0,92,162,0.08)" }}
                        >
                            <HelpOutlineIcon fontSize="small" />
                        </IconButton>
                    </Tooltip>
                </Stack>

                <Stack direction="row" spacing={2}>
                    {/* 🔥 ACCESO A REPORTES (TASK 60) */}
                    {can("reporte_calidad_ver") && (
                        <Button 
                            variant="outlined" 
                            color="primary" 
                            startIcon={<BarChartIcon />} 
                            onClick={() => navigate(`/proyectos/${id}/calidad`)}
                        >
                            Reporte de Calidad
                        </Button>
                    )}
                    
                    {can("proyecto_editar") && (
                        <Button variant="outlined" startIcon={<EditIcon />} onClick={handleEdit}>
                            Editar
                        </Button>
                    )}
                </Stack>
            </Box>

            {/* TARJETA PRINCIPAL */}
            <Paper elevation={3} sx={{
                p: 3, borderRadius: 3, mb: 3,
                background: (theme) => theme.palette.mode === "light" ? "rgba(255,255,255,0.85)" : "rgba(15,15,15,0.9)",
                backdropFilter: "blur(10px)",
            }}>
                <Typography variant="h6" sx={{ mb: 1, fontWeight: 600 }}>{proyecto.nombre}</Typography>
                <Stack spacing={1} sx={{ mt: 1 }}>
                    <Typography variant="body2" color="text.secondary">ID: {proyecto.id}</Typography>
                    <Typography variant="body2" color="text.secondary">Estado: {proyecto.estado} — Versión: {proyecto.version}</Typography>
                    <Typography variant="body2" color="text.secondary">Fecha de creación: {proyecto.fecha_creacion ? new Date(proyecto.fecha_creacion).toLocaleString() : "-"}</Typography>
                    <Typography variant="body2" color="text.secondary">Última actualización: {proyecto.fecha_actualizacion ? new Date(proyecto.fecha_actualizacion).toLocaleString() : "-"}</Typography>
                    <Divider sx={{ my: 2 }} />
                    <Box sx={{ mt: 1 }}>
                        <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>Objetivo general</Typography>
                        <Typography variant="body1">{proyecto.objetivo_general || "Sin objetivo definido."}</Typography>
                    </Box>
                    <Box sx={{ mt: 2 }}>
                        <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>Contexto</Typography>
                        <Typography variant="body1">{proyecto.contexto || "Sin contexto definido."}</Typography>
                    </Box>
                </Stack>
            </Paper>

            {/* INFORMACIÓN INSTITUCIONAL */}
            <Paper elevation={2} sx={{ p: 3, mb: 3, borderRadius: 3, background: (theme) => theme.palette.mode === "light" ? "rgba(255,255,255,0.9)" : "rgba(20,20,20,0.95)" }}>
                <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>Información institucional</Typography>
                <Stack spacing={1}>
                    <Typography variant="body2"><strong>Repartición:</strong> {reparticionNombre}</Typography>
                    <Typography variant="body2"><strong>Dirección:</strong> {direccionNombre}</Typography>
                    <Typography variant="body2"><strong>Área:</strong> {areaNombre}</Typography>
                </Stack>
            </Paper>

            {/* DOCUMENTOS */}
            <Box sx={{ mt: 4 }}>
                <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>Documentos del Proyecto</Typography>
                {can("proyecto_editar") && (
                    <DocumentUploader pasoId={proyecto.id} onUpload={async (pid, file) => { await uploadProyectoDocumento(pid, file); loadDocumentos(); }} />
                )}
                <Box sx={{ mt: 2 }}>
                    <DocumentList documents={documentos} onDownload={downloadProyectoDocumento} onDelete={can("proyecto_editar") ? async (did) => { await deleteProyectoDocumento(did); loadDocumentos(); } : null} />
                </Box>
            </Box>

            {/* MÓDULOS */}
            <Box sx={{ mt: 4 }}>
                <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>Módulos del Proyecto</Typography>
                <ModuleList proyectoId={proyecto.id} />
            </Box>

            {/* ASIGNACIÓN DE USUARIOS */}
            {can("seguridad_usuario_rol_asignar") && (
                <Box sx={{ mt: 4 }}>
                    <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>Usuarios asignados al proyecto</Typography>
                    <ProjectAssignmentEditor proyectoId={proyecto.id} />
                </Box>
            )}

            {/* MODAL DE AYUDA CONTEXTUAL */}
            <HelpGuideModal
                open={openHelpGuide}
                onClose={() => setOpenHelpGuide(false)}
                title={AYUDA_DETALLE_PROYECTO.title}
                subtitle={AYUDA_DETALLE_PROYECTO.subtitle}
                icon={AYUDA_DETALLE_PROYECTO.icon}
                data={AYUDA_DETALLE_PROYECTO.data}
            />
        </Box>
    );
};

export default ProjectDetail;