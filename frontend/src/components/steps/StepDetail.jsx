// ============================================================
//  StepDetail.jsx - VERSIÓN INSTITUCIONAL COMPLETA (FIX TASK 73)
//  ✔ Migración Grid v2  ✔ Fix Hydration (div in p)  ✔ Full Technical Data
// ============================================================

import { useEffect, useState } from "react";
import {
    Box, Typography, Paper, Divider, Button, Stack, Link, Chip,
    Grid, CircularProgress, IconButton, Tooltip
} from "@mui/material";
import { useNavigate, useParams, Link as RouterLink } from "react-router-dom";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import axios from "../../api/axiosClient";

import DocumentList from "../../components/documents/DocumentList";
import DocumentUploader from "../../components/documents/DocumentUploader";
import {
    getDocumentosByPaso,
    uploadPasoDocumento,
    deletePasoDocumento,
    downloadPasoDocumento,
} from "../../api/pasoDocumentos";
import usePermission from "/src/hooks/usePermission";

export default function StepDetail() {
    const { id, moduloId, casoId, pasoId } = useParams();
    const navigate = useNavigate();
    const { can } = usePermission();

    const [paso, setPaso] = useState(null);
    const [api, setApi] = useState(null);
    const [asserts, setAsserts] = useState([]);
    const [documentos, setDocumentos] = useState([]);
    const [loading, setLoading] = useState(true);

    const canViewDocs = can("ver_documentos");
    const canCreateDocs = can("crear_documentos");
    const canDeleteDocs = can("eliminar_documentos");

    const loadData = async () => {
        try {
            setLoading(true);
            const resPaso = await axios.get(`/pasos/${pasoId}`);
            setPaso(resPaso.data);

            const [resAsserts, resDocs] = await Promise.all([
                axios.get(`/paso-assert/by-paso/${pasoId}`),
                canViewDocs ? getDocumentosByPaso(pasoId) : Promise.resolve([])
            ]);

            setAsserts(resAsserts.data);
            setDocumentos(resDocs);

            if (resPaso.data.api_id) {
                const resApi = await axios.get(`/apis/${resPaso.data.api_id}`);
                setApi(resApi.data);
            }
        } catch (err) {
            console.error("Error cargando detalle del paso:", err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (pasoId) loadData();
    }, [pasoId, canViewDocs]);

    const handleUpload = async (pid, file) => { await uploadPasoDocumento(pid, file); loadData(); };
    const handleDeleteDoc = async (did) => { await deletePasoDocumento(did); loadData(); };

    if (loading) return <Box p={4} display="flex" justifyContent="center"><CircularProgress /></Box>;
    if (!paso) return <Box p={4}><Typography color="error">No se encontró la información del paso.</Typography></Box>;

    return (
        <Box sx={{ p: 3 }}>
            {/* BREADCRUMB INSTITUCIONAL */}
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 3 }}>
                <Link component={RouterLink} to="/proyectos" underline="hover">Proyectos</Link>
                <Typography>/</Typography>
                <Link component={RouterLink} to={`/proyectos/${id}`} underline="hover">Proyecto</Link>
                <Typography>/</Typography>
                <Link component={RouterLink} to={`/proyectos/${id}/modulos/${moduloId}`} underline="hover">Módulo</Link>
                <Typography>/</Typography>
                <Link component={RouterLink} to={`/proyectos/${id}/modulos/${moduloId}/casos/${casoId}`} underline="hover">Caso</Link>
                <Typography>/</Typography>
                <Typography fontWeight={700} color="primary">Paso {paso.orden}</Typography>
            </Stack>

            <Grid container spacing={3}>
                {/* COLUMNA IZQUIERDA: INFORMACIÓN GENERAL Y API */}
                <Grid size={{ xs: 12, md: 7 }}>
                    <Paper elevation={3} sx={{ p: 3, borderRadius: 3, mb: 3, backdropFilter: "blur(10px)", background: "rgba(255,255,255,0.05)" }}>
                        <Typography variant="h6" fontWeight={700} gutterBottom color="primary">
                            Información del Paso
                        </Typography>
                        <Divider sx={{ mb: 2 }} />
                        <Stack spacing={1.5}>
                            <Typography><strong>Nombre:</strong> {paso.nombre}</Typography>
                            
                            {/* 🔥 FIX HYDRATION: Cambiado de Typography a Box para contener el Chip */}
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                <Typography><strong>Tipo Técnico:</strong></Typography>
                                <Chip label={paso.tipo.toUpperCase()} size="small" color="info" />
                            </Box>

                            {paso.url && (
                                <Typography sx={{ wordBreak: "break-all" }}>
                                    <strong>URL:</strong>{" "}
                                    <a href={paso.url} target="_blank" rel="noopener noreferrer" style={{ color: "#005CA2", textDecoration: "underline" }}>
                                        {paso.url}
                                    </a>
                                </Typography>
                            )}

                            {paso.detalle_adicional && (
                                <Typography sx={{ wordBreak: "break-word" }}>
                                    <strong>Detalle Adicional:</strong> {paso.detalle_adicional}
                                </Typography>
                            )}

                            <Typography><strong>Descripción:</strong></Typography>
                            <Typography variant="body2" sx={{ p: 2, bgcolor: "rgba(0,0,0,0.03)", borderRadius: 2 }}>
                                {paso.descripcion || "Sin descripción detallada."}
                            </Typography>
                        </Stack>
                    </Paper>

                    <Paper elevation={3} sx={{ p: 3, borderRadius: 3, backdropFilter: "blur(10px)", background: "rgba(255,255,255,0.05)" }}>
                        <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
                            <Typography variant="h6" fontWeight={700} color="primary">API Asociada</Typography>
                            {api && (
                                <Button size="small" variant="outlined" startIcon={<OpenInNewIcon />} onClick={() => navigate(`/apis/${api.id}`)}>
                                    Ver API Completa
                                </Button>
                            )}
                        </Stack>
                        <Divider sx={{ mb: 2 }} />
                        {!api ? (
                            <Typography variant="body2" color="text.secondary">Este paso no tiene una ejecución de API vinculada.</Typography>
                        ) : (
                            <Stack spacing={1}>
                                <Typography><strong>Nombre:</strong> {api.nombre}</Typography>
                                
                                {/* 🔥 FIX HYDRATION: Cambiado de Typography a Box */}
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                    <Typography><strong>Método:</strong></Typography>
                                    <Chip label={api.metodo} size="small" variant="outlined" color="primary" />
                                </Box>

                                <Typography><strong>Base URL:</strong> <code>{api.base_url || "Heredada del proyecto"}</code></Typography>
                                <Typography><strong>Endpoint:</strong> <code>{api.endpoint}</code></Typography>
                                <Typography><strong>Versión:</strong> {api.version}</Typography>
                            </Stack>
                        )}
                    </Paper>
                </Grid>

                {/* COLUMNA DERECHA: PARÁMETROS Y DOCUMENTOS */}
                <Grid size={{ xs: 12, md: 5 }}>
                    <Paper elevation={3} sx={{ p: 3, borderRadius: 3, mb: 3, background: "rgba(0, 92, 162, 0.03)" }}>
                        <Typography variant="h6" fontWeight={700} gutterBottom color="primary">
                            Parámetros del Paso
                        </Typography>
                        <Divider sx={{ mb: 2 }} />
                        {(!paso.parametros || paso.parametros.length === 0) ? (
                            <Typography variant="body2" color="text.secondary">No hay parámetros de entrada definidos.</Typography>
                        ) : (
                            <Stack spacing={1.5}>
                                {paso.parametros.map((p) => (
                                    <Paper key={p.id} variant="outlined" sx={{ p: 1.5, borderRadius: 2 }}>
                                        <Typography variant="subtitle2" fontWeight={700}>{p.nombre}</Typography>
                                        <Typography variant="caption" display="block">Tipo: {p.tipo} — Origen: {p.origen}</Typography>
                                        {p.valor_entrada && <Typography variant="body2" sx={{ mt: 0.5 }}>Val: <code>{p.valor_entrada}</code></Typography>}
                                    </Paper>
                                ))}
                            </Stack>
                        )}
                    </Paper>

                    {canViewDocs && (
                        <Box sx={{ mb: 3 }}>
                            <Typography variant="h6" fontWeight={700} gutterBottom>Evidencias y Documentos</Typography>
                            {canCreateDocs && <DocumentUploader pasoId={pasoId} onUpload={handleUpload} />}
                            <Box sx={{ mt: 2 }}>
                                <DocumentList documents={documentos} onDownload={downloadPasoDocumento} onDelete={canDeleteDocs ? handleDeleteDoc : null} />
                            </Box>
                        </Box>
                    )}
                </Grid>

                {/* SECCIÓN INFERIOR: ASSERTS (VALIDACIONES) */}
                <Grid size={{ xs: 12 }}>
                    <Paper elevation={3} sx={{ p: 3, borderRadius: 3 }}>
                        <Typography variant="h6" fontWeight={700} gutterBottom color="primary">
                            Validaciones Técnicas (Asserts)
                        </Typography>
                        <Divider sx={{ mb: 2 }} />
                        {asserts.length === 0 ? (
                            <Typography variant="body2" color="text.secondary">No hay validaciones automáticas configuradas para este paso.</Typography>
                        ) : (
                            <Grid container spacing={2}>
                                {asserts.map((a) => (
                                    <Grid size={{ xs: 12, sm: 6, md: 4 }} key={a.id}>
                                        <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, position: 'relative', borderLeft: '5px solid #005CA2' }}>
                                            <Typography variant="caption" sx={{ position: 'absolute', right: 8, top: 8, opacity: 0.5 }}>Orden: {a.orden}</Typography>
                                            <Typography variant="subtitle2" fontWeight={700} color="primary">{a.tipo.toUpperCase()}</Typography>
                                            <Typography variant="body2" sx={{ mt: 1 }}>
                                                <strong>Expresión:</strong> <code>{a.expresion || "(Literal)"}</code>
                                            </Typography>
                                            <Typography variant="body2">
                                                <strong>Operador:</strong> <code>{a.operador}</code>
                                            </Typography>
                                            <Typography variant="body2" fontWeight={700}>
                                                Esperado: <span style={{ color: '#27ae60' }}>{a.valor_esperado}</span>
                                            </Typography>
                                            {a.mensaje_error && (
                                                <Typography variant="caption" color="error" display="block" sx={{ mt: 1, fontStyle: 'italic' }}>
                                                    Err: {a.mensaje_error}
                                                </Typography>
                                            )}
                                        </Paper>
                                    </Grid>
                                ))}
                            </Grid>
                        )}
                    </Paper>
                </Grid>
            </Grid>
        </Box>
    );
}