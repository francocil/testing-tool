// ============================================================
//  COMMENT SECTION - SISTEMA COLABORATIVO PRO ULTRA UNIFICADO
//  ✔ Glassmorphism Unificado ✔ Zebra Hover Rows ✔ Micro-acciones
//  ✔ Validación de Alcance por Rol (Developer Restriction)
// ============================================================

import { useState, useEffect } from "react";
import {
    Box, Typography, Paper, Stack, Avatar, Button,
    TextField, CircularProgress, IconButton, Divider, Tooltip, Zoom
} from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";
import SendIcon from "@mui/icons-material/Send";
import { getComentariosByEntidad, postComentario, deleteComentario } from "../../api/comentario";
import usePermission from "../../hooks/usePermission";

/**
 * Componente transversal para comentarios institucionales (Task 22).
 * Aplica el estilo PRO ULTRA unificado y las restricciones de seguridad por rol (RF-14).
 */
export default function CommentSection({ entidadTipo, entidadId, ejecucionId = null }) {
    const [comentarios, setComentarios] = useState([]);
    const [nuevoComentario, setNuevoComentario] = useState("");
    const [loading, setLoading] = useState(false);
    const [sending, setSending] = useState(false);

    const { user, roles } = usePermission();
    const isAdmin = roles.includes("administrador");
    const isDeveloper = roles.includes("desarrollador");

    // Normalización de tipos para coincidir con la matriz técnica
    const tipoNormalizado = entidadTipo?.toUpperCase();

    const loadComentarios = async () => {
        setLoading(true);
        try {
            const data = await getComentariosByEntidad(tipoNormalizado, entidadId);
            setComentarios(data);
        } catch (err) {
            console.error("Error al recuperar los comentarios institucionales:", err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (entidadId) loadComentarios();
    }, [entidadId, entidadTipo]);

    // Lógica de Validación de Roles (RF-14): Developer restringido a entidades técnicas
    const entidadesProhibidasDev = ["AGENTE", "REPARTICION", "DIRECCION", "AREA"];
    const puedeEscribir = !(isDeveloper && entidadesProhibidasDev.includes(tipoNormalizado));

    const handleEnviar = async (e) => {
        e.preventDefault();
        if (!nuevoComentario.trim() || !puedeEscribir) return;

        setSending(true);
        try {
            const payload = {
                usuario_id: user.id,
                entidad_tipo: tipoNormalizado,
                entidad_id: Number(entidadId),
                comentario: nuevoComentario.trim(),
                ejecucion_id: ejecucionId
            };
            await postComentario(payload);
            setNuevoComentario("");
            loadComentarios();
        } catch (err) {
            alert("No se pudo registrar el comentario. Verifique su alcance institucional.");
        } finally {
            setSending(false);
        }
    };

    const handleDelete = async (comentarioId) => {
        if (!window.confirm("¿Seguro que deseás eliminar esta observación? Esta acción es irreversible.")) return;

        try {
            await deleteComentario(comentarioId);
            loadComentarios();
        } catch (err) {
            alert("No se pudo eliminar el comentario. Acción de auditoría restringida.");
        }
    };

    // Generar un color único para el avatar basado en el ID de usuario
    const stringToColor = (string) => {
        let hash = 0;
        for (let i = 0; i < string.length; i++) {
            hash = string.charCodeAt(i) + ((hash << 5) - hash);
        }
        let color = '#';
        for (let i = 0; i < 3; i++) {
            const value = (hash >> (i * 8)) & 0xff;
            color += `00${value.toString(16)}`.slice(-2);
        }
        return color;
    };

    return (
        <Paper
            elevation={3}
            sx={{
                p: 3,
                mt: 4,
                borderRadius: 3,
                overflow: "hidden",
                background: (theme) => theme.palette.mode === 'light' ? "rgba(255,255,255,0.85)" : "rgba(15,15,15,0.85)",
                backdropFilter: "blur(10px)",
                border: "1px solid rgba(255, 255, 255, 0.12)"
            }}
        >
            <Typography variant="h6" fontWeight={600} mb={1} color="primary">
                Observaciones y Análisis Técnico
            </Typography>
            <Typography variant="caption" color="text.secondary" display="block" mb={2}>
                Bitácora colaborativa integrada para el seguimiento de la calidad y trazabilidad.
            </Typography>

            <Divider sx={{ mb: 3 }} />

            {loading && comentarios.length === 0 ? (
                <Box textAlign="center" py={4}>
                    <CircularProgress size={30} />
                </Box>
            ) : (
                <Stack spacing={2} mb={puedeEscribir ? 3 : 0}>
                    {comentarios.map((c, index) => {
                        const avatarColor = stringToColor(c.usuario_id.toString());
                        return (
                            <Box
                                key={c.id}
                                sx={{
                                    display: "flex",
                                    gap: 2,
                                    p: 2,
                                    borderRadius: 2,
                                    bgcolor: index % 2 === 0 ? "rgba(0,0,0,0.02)" : "transparent",
                                    transition: "background-color 0.2s",
                                    "&:hover": {
                                        bgcolor: "rgba(0, 92, 162, 0.04)"
                                    }
                                }}
                            >
                                <Avatar sx={{ bgcolor: avatarColor, fontSize: "0.85rem", fontWeight: 700 }}>
                                    OP
                                </Avatar>
                                <Box sx={{ flexGrow: 1 }}>
                                    <Stack direction="row" spacing={1} alignItems="center">
                                        <Typography variant="subtitle2" fontWeight={600}>
                                            Operador #{c.usuario_id}
                                        </Typography>
                                        <Typography variant="caption" color="text.secondary">
                                            {new Date(c.fecha).toLocaleString()}
                                        </Typography>
                                    </Stack>
                                    <Typography variant="body2" sx={{ mt: 0.5, whiteSpace: "pre-wrap", color: "text.primary" }}>
                                        {c.comentario}
                                    </Typography>
                                </Box>

                                {/* Micro-acción institucional con Tooltip obligatorio */}
                                {(isAdmin || user.id === c.usuario_id) && (
                                    <Tooltip title="Eliminar observación" TransitionComponent={Zoom}>
                                        <IconButton size="small" color="error" onClick={() => handleDelete(c.id)}>
                                            <DeleteIcon fontSize="small" />
                                        </IconButton>
                                    </Tooltip>
                                )}
                            </Box>
                        );
                    })}

                    {comentarios.length === 0 && (
                        <Box sx={{ py: 3, textAlign: "center" }}>
                            <Typography variant="body2" color="text.secondary" sx={{ fontStyle: "italic" }}>
                                No se han registrado comentarios técnicos sobre este recurso.
                            </Typography>
                        </Box>
                    )}
                </Stack>
            )}

            {puedeEscribir ? (
                <Box component="form" onSubmit={handleEnviar} sx={{ mt: 2 }}>
                    <TextField
                        fullWidth
                        multiline
                        rows={2}
                        placeholder="Escriba una observación técnica o evidencia..."
                        value={nuevoComentario}
                        onChange={(e) => setNuevoComentario(e.target.value)}
                        variant="outlined"
                        disabled={sending}
                        size="small"
                        sx={{
                            "& .MuiOutlinedInput-root": {
                                borderRadius: 2
                            }
                        }}
                    />
                    <Stack direction="row" justifyContent="flex-end" sx={{ mt: 1.5 }}>
                        <Button
                            type="submit"
                            variant="contained"
                            endIcon={sending ? <CircularProgress size={16} color="inherit" /> : <SendIcon />}
                            disabled={!nuevoComentario.trim() || sending}
                            sx={{ borderRadius: 2, fontWeight: 600, px: 3 }}
                        >
                            {sending ? "Enviando..." : "Comentar"}
                        </Button>
                    </Stack>
                </Box>
            ) : (
                <Box sx={{ p: 2, mt: 2, bgcolor: "rgba(211, 47, 47, 0.05)", borderRadius: 2, border: "1px solid rgba(211, 47, 47, 0.15)" }}>
                    <Typography variant="caption" color="error" sx={{ fontWeight: 600, display: "block" }}>
                        Acceso Restringido para Escritura
                    </Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.5 }}>
                        Su rol institucional (Desarrollador) tiene restringido el registro de observaciones en entidades de carácter administrativo.
                    </Typography>
                </Box>
            )}
        </Paper>
    );
}
