// ============================================================
//  CASE VERSION DIFF - COMPARADOR FORENSE DE VERSIONES PRO ULTRA
//  ✔ Glassmorphism Unificado ✔ Comparador de Pasos y Asserts
//  ✔ Resumen de Cambios (Agregados, Modificados, Eliminados)
//  ✔ Ayuda Contextual Integrada (Modal de 2 Pestañas)
// ============================================================

import React, { useEffect, useState, useMemo } from "react";
import {
  Box, Typography, Paper, Grid, MenuItem, TextField, Button,
  Stack, Divider, Chip, CircularProgress, Accordion, AccordionSummary,
  AccordionDetails, Table, TableHead, TableRow, TableCell, TableBody, useTheme,
  Alert, Tooltip, IconButton, Dialog, DialogTitle, DialogContent, DialogActions,
  Tabs, Tab
} from "@mui/material";

import CompareArrowsIcon from "@mui/icons-material/CompareArrows";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import AddCircleOutlineIcon from "@mui/icons-material/AddCircleOutline";
import RemoveCircleOutlineIcon from "@mui/icons-material/RemoveCircleOutline";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import FlagIcon from "@mui/icons-material/Flag";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";
import CloseIcon from "@mui/icons-material/Close";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import BuildOutlinedIcon from "@mui/icons-material/BuildOutlined";

import { getVersionesPorCaso } from "../../../api/caseVersions";
import axios from "../../../api/axiosClient";

// ------------------------------------------------------------
// MODAL DE AYUDA CONTEXTUAL DE 2 PESTAÑAS (REQUERIMIENTO INSTITUCIONAL)
// ------------------------------------------------------------

function HelpGuideModalDiff({ open, onClose }) {
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";
  const [tab, setTab] = useState(0);

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontWeight: 700 }}>
        <Stack direction="row" spacing={1} alignItems="center">
          <HelpOutlineIcon color="primary" />
          <Typography variant="h6" fontWeight={700}>Ayuda: Comparador Forense de Versiones</Typography>
        </Stack>
        <IconButton size="small" onClick={onClose}><CloseIcon /></IconButton>
      </DialogTitle>
      <DialogContent dividers>
        <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="fullWidth" sx={{ mb: 2 }}>
          <Tab icon={<InfoOutlinedIcon fontSize="small" />} iconPosition="start" label="1. ¿QUÉ SIGNIFICA?" />
          <Tab icon={<BuildOutlinedIcon fontSize="small" />} iconPosition="start" label="2. ¿CÓMO SE USA?" />
        </Tabs>

        {tab === 0 && (
          <Stack spacing={2}>
            <Typography variant="body2" sx={{ lineHeight: 1.6 }}>
              El <strong>Comparador Forense de Versiones</strong> analiza dos puntos de control de un Caso de Prueba para identificar diferencias exactas en objetivos, porcentaje de aceptación requerida, secuencia de pasos y reglas técnicas (Asserts).
            </Typography>
            <Paper variant="outlined" sx={{ p: 2, bgcolor: isDark ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.02)" }}>
              <Typography variant="subtitle2" fontWeight={700} color="primary" gutterBottom>
                Conceptos Clave:
              </Typography>
              <Typography variant="caption" component="div" sx={{ mb: 1 }}>
                • <strong>Snapshot Inmutable:</strong> Cada edición de un caso congela una foto estática e inalterable de los pasos y asserts en ese instante.
              </Typography>
              <Typography variant="caption" component="div" sx={{ mb: 1 }}>
                • <strong>Diff Forense:</strong> Compara la versión previa (Origen) frente a la versión nueva (Destino), resaltando mutaciones en rojo (eliminado), verde (agregado) y naranja (modificado).
              </Typography>
              <Typography variant="caption" component="div">
                • <strong>Trazabilidad:</strong> Garantiza que las auditorías puedan explicar por qué una ejecución pasada falló o aprobó según las reglas de su momento.
              </Typography>
            </Paper>
          </Stack>
        )}

        {tab === 1 && (
          <Stack spacing={2}>
            <Typography variant="body2" sx={{ lineHeight: 1.6 }}>
              Siga estos sencillos pasos para analizar los cambios entre dos versiones:
            </Typography>
            <Paper variant="outlined" sx={{ p: 2, bgcolor: isDark ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.02)" }}>
              <Stack spacing={1.5}>
                <Typography variant="body2">
                  <strong>Paso 1:</strong> Seleccione la <em>Versión Origen (A)</em> (por ejemplo, la versión 1 o previa).
                </Typography>
                <Typography variant="body2">
                  <strong>Paso 2:</strong> Seleccione la <em>Versión Destino (B)</em> (por ejemplo, la versión actual o posterior).
                </Typography>
                <Typography variant="body2">
                  <strong>Paso 3:</strong> Presione el botón <strong>"Analizar Cambios"</strong>.
                </Typography>
                <Typography variant="body2">
                  <strong>Paso 4:</strong> Revise las tarjetas de resumen y despliegue los acordeones de los pasos marcados como ✏️ MODIFICADO, ➕ NUEVO PASO o ➖ ELIMINADO para ver las diferencias en parámetros y asserts.
                </Typography>
              </Stack>
            </Paper>
          </Stack>
        )}
      </DialogContent>
      <DialogActions sx={{ p: 2 }}>
        <Button onClick={onClose} variant="contained">Entendido</Button>
      </DialogActions>
    </Dialog>
  );
}

// ------------------------------------------------------------
// COMPONENTE PRINCIPAL
// ------------------------------------------------------------

export default function CaseVersionDiff({ casoId }) {
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";

  const [versiones, setVersiones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [versionA, setVersionA] = useState("");
  const [versionB, setVersionB] = useState("");
  const [detalleA, setDetalleA] = useState(null);
  const [detalleB, setDetalleB] = useState(null);
  const [loadingComparar, setLoadingComparar] = useState(false);
  const [comparado, setComparado] = useState(false);
  const [openHelp, setOpenHelp] = useState(false);

  useEffect(() => {
    const loadVersiones = async () => {
      try {
        setLoading(true);
        const data = await getVersionesPorCaso(casoId);
        setVersiones(data || []);
        if (data && data.length >= 2) {
          setVersionA(data[1].id);
          setVersionB(data[0].id);
        } else if (data && data.length === 1) {
          setVersionA(data[0].id);
          setVersionB(data[0].id);
        }
      } catch (err) {
        console.error("Error al cargar versiones de caso de prueba:", err);
      } finally {
        setLoading(false);
      }
    };
    if (casoId) loadVersiones();
  }, [casoId]);

  const handleComparar = async () => {
    if (!versionA || !versionB) return;
    setLoadingComparar(true);
    try {
      const [resA, resB] = await Promise.all([
        axios.get(`/casos-prueba-versiones/${versionA}`),
        axios.get(`/casos-prueba-versiones/${versionB}`)
      ]);
      setDetalleA(resA.data);
      setDetalleB(resB.data);
      setComparado(true);
    } catch (err) {
      console.error("Error al obtener detalles de las versiones:", err);
    } finally {
      setLoadingComparar(false);
    }
  };

  const diffPasos = useMemo(() => {
    if (!detalleA || !detalleB) return [];

    const pasosA = detalleA.pasos_snapshot || [];
    const pasosB = detalleB.pasos_snapshot || [];

    const mapA = new Map(pasosA.map(p => [p.orden || p.id, p]));
    const mapB = new Map(pasosB.map(p => [p.orden || p.id, p]));

    const ordenes = Array.from(new Set([...mapA.keys(), ...mapB.keys()])).sort((a, b) => a - b);

    return ordenes.map(orden => {
      const pA = mapA.get(orden);
      const pB = mapB.get(orden);

      if (!pA && pB) {
        return { orden, estado: "AGREGADO", pasoA: null, pasoB: pB, cambios: {} };
      }
      if (pA && !pB) {
        return { orden, estado: "ELIMINADO", pasoA: pA, pasoB: null, cambios: {} };
      }

      const nombreCambio = pA.nombre !== pB.nombre;
      const tipoCambio = pA.tipo !== pB.tipo;
      const descCambio = pA.descripcion !== pB.descripcion;
      const codeCambio = pA.codigo_fuente !== pB.codigo_fuente;
      const apiCambio = pA.api_id !== pB.api_id;
      const paramsCambio = JSON.stringify(pA.parametros_json || {}) !== JSON.stringify(pB.parametros_json || {});
      const assertsCambio = JSON.stringify(pA.asserts || []) !== JSON.stringify(pB.asserts || []);

      const modificado = nombreCambio || tipoCambio || descCambio || codeCambio || apiCambio || paramsCambio || assertsCambio;

      return {
        orden,
        estado: modificado ? "MODIFICADO" : "SIN_CAMBIOS",
        pasoA: pA,
        pasoB: pB,
        cambios: {
          nombre: nombreCambio,
          tipo: tipoCambio,
          descripcion: descCambio,
          codigo_fuente: codeCambio,
          api_id: apiCambio,
          parametros_json: paramsCambio,
          asserts: assertsCambio
        }
      };
    });
  }, [detalleA, detalleB]);

  const statsDiff = useMemo(() => {
    let agregados = 0;
    let eliminados = 0;
    let modificados = 0;
    let sinCambios = 0;

    diffPasos.forEach(d => {
      if (d.estado === "AGREGADO") agregados++;
      else if (d.estado === "ELIMINADO") eliminados++;
      else if (d.estado === "MODIFICADO") modificados++;
      else sinCambios++;
    });

    return { agregados, eliminados, modificados, sinCambios };
  }, [diffPasos]);

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" p={4}>
        <CircularProgress />
      </Box>
    );
  }

  const buttonIcon = loadingComparar ? (
    <CircularProgress size={20} color="inherit" />
  ) : (
    <CompareArrowsIcon />
  );

  return (
    <Paper
      elevation={3}
      sx={{
        p: 3,
        borderRadius: 3,
        background: isDark ? "rgba(15,15,15,0.85)" : "rgba(255,255,255,0.85)",
        backdropFilter: "blur(10px)",
        border: "1px solid rgba(0, 92, 162, 0.15)"
      }}
    >
      <Stack direction="row" alignItems="center" justifyContent="space-between" mb={3}>
        <Stack direction="row" alignItems="center" spacing={1.5}>
          <CompareArrowsIcon color="primary" fontSize="large" />
          <Typography variant="h6" fontWeight={700} color="primary">
            Comparador Forense de Versiones y Pasos
          </Typography>
        </Stack>
        <Tooltip title="Guía de ayuda: Comparador Forense">
          <IconButton color="primary" onClick={() => setOpenHelp(true)} sx={{ bgcolor: "rgba(0,92,162,0.08)" }}>
            <HelpOutlineIcon />
          </IconButton>
        </Tooltip>
      </Stack>

      <Grid container spacing={2} alignItems="center" mb={3}>
        <Grid size={{ xs: 12, sm: 4 }}>
          <TextField
            select
            fullWidth
            size="small"
            label="Versión Origen (A)"
            value={versionA}
            onChange={(e) => setVersionA(e.target.value)}
          >
            {versiones.map((v) => (
              <MenuItem key={v.id} value={v.id}>
                Versión {v.nro_version} ({new Date(v.fecha).toLocaleDateString()})
              </MenuItem>
            ))}
          </TextField>
        </Grid>

        <Grid size={{ xs: 12, sm: 4 }}>
          <TextField
            select
            fullWidth
            size="small"
            label="Versión Destino (B)"
            value={versionB}
            onChange={(e) => setVersionB(e.target.value)}
          >
            {versiones.map((v) => (
              <MenuItem key={v.id} value={v.id}>
                Versión {v.nro_version} ({new Date(v.fecha).toLocaleDateString()})
              </MenuItem>
            ))}
          </TextField>
        </Grid>

        <Grid size={{ xs: 12, sm: 4 }}>
          <Button
            fullWidth
            variant="contained"
            onClick={handleComparar}
            disabled={loadingComparar || !versionA || !versionB}
            startIcon={buttonIcon}
          >
            Analizar Cambios
          </Button>
        </Grid>
      </Grid>

      {comparado && detalleA && detalleB && (
        <Box>
          <Divider sx={{ my: 3 }} />

          <Paper variant="outlined" sx={{ p: 2, mb: 3, borderRadius: 2, bgcolor: isDark ? "rgba(255,255,255,0.02)" : "rgba(0,0,0,0.01)" }}>
            <Stack direction="row" alignItems="center" spacing={3}>
              <Box>
                <Typography variant="caption" display="block" color="text.secondary">Versión {detalleA.nro_version}</Typography>
                <Chip label={`${detalleA.porcentaje_aceptacion}% Aceptación`} color="info" variant="outlined" size="small" />
              </Box>
              <ArrowForwardIcon color="action" />
              <Box>
                <Typography variant="caption" display="block" color="text.secondary">Versión {detalleB.nro_version}</Typography>
                <Chip
                  label={`${detalleB.porcentaje_aceptacion}% Aceptación`}
                  color={detalleA.porcentaje_aceptacion !== detalleB.porcentaje_aceptacion ? "warning" : "success"}
                  size="small"
                />
              </Box>
            </Stack>
          </Paper>

          <Grid container spacing={3} sx={{ mb: 4 }}>
            <Grid size={{ xs: 12, md: 6 }}>
              <Paper
                variant="outlined"
                sx={{
                  p: 2,
                  borderRadius: 2,
                  minHeight: 100,
                  bgcolor: isDark ? "rgba(255,255,255,0.02)" : "rgba(0,0,0,0.01)"
                }}
              >
                <Typography variant="caption" fontWeight={700} color="text.secondary" display="block" mb={1}>
                  VERSIÓN {detalleA.nro_version} (OBJETIVO)
                </Typography>
                <Typography variant="body2" sx={{ whiteSpace: "pre-wrap" }}>
                  {detalleA.objetivo || "Sin objetivo definido."}
                </Typography>
              </Paper>
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <Paper
                variant="outlined"
                sx={{
                  p: 2,
                  borderRadius: 2,
                  minHeight: 100,
                  borderLeft: "4px solid",
                  borderColor: detalleA.objetivo !== detalleB.objetivo ? "warning.main" : "success.main",
                  bgcolor: detalleA.objetivo !== detalleB.objetivo
                    ? (isDark ? "rgba(241, 196, 15, 0.05)" : "rgba(241, 196, 15, 0.02)")
                    : (isDark ? "rgba(46, 125, 50, 0.05)" : "rgba(46, 125, 50, 0.02)")
                }}
              >
                <Typography
                  variant="caption"
                  fontWeight={700}
                  color={detalleA.objetivo !== detalleB.objetivo ? "warning.main" : "success.main"}
                  display="block"
                  mb={1}
                >
                  VERSIÓN {detalleB.nro_version} (OBJETIVO)
                </Typography>
                <Typography variant="body2" sx={{ whiteSpace: "pre-wrap" }}>
                  {detalleB.objetivo || "Sin objetivo definido."}
                </Typography>
              </Paper>
            </Grid>
          </Grid>

          <Divider sx={{ my: 3 }} />

          <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
            <Typography variant="subtitle2" color="text.secondary" fontWeight={700}>
              DESGLOSE FORENSE DE PASOS Y ASERCIONES (DIFF)
            </Typography>
            <Stack direction="row" spacing={1}>
              {statsDiff.agregados > 0 && (
                <Chip icon={<AddCircleOutlineIcon />} label={`${statsDiff.agregados} Agregado(s)`} color="success" size="small" />
              )}
              {statsDiff.modificados > 0 && (
                <Chip icon={<EditOutlinedIcon />} label={`${statsDiff.modificados} Modificado(s)`} color="warning" size="small" />
              )}
              {statsDiff.eliminados > 0 && (
                <Chip icon={<RemoveCircleOutlineIcon />} label={`${statsDiff.eliminados} Eliminado(s)`} color="error" size="small" />
              )}
              <Chip icon={<CheckCircleOutlineIcon />} label={`${statsDiff.sinCambios} Sin Cambios`} color="default" size="small" variant="outlined" />
            </Stack>
          </Stack>

          {diffPasos.length === 0 ? (
            <Alert severity="info">No hay información de pasos registrada en las versiones seleccionadas.</Alert>
          ) : (
            <Stack spacing={2}>
              {diffPasos.map((item) => {
                const { orden, estado, pasoA, pasoB, cambios } = item;
                const p = pasoB || pasoA;

                return (
                  <Accordion
                    key={orden}
                    defaultExpanded={estado !== "SIN_CAMBIOS"}
                    sx={{
                      borderRadius: 2,
                      border: "1px solid",
                      borderColor:
                        estado === "AGREGADO" ? "success.main" :
                        estado === "ELIMINADO" ? "error.main" :
                        estado === "MODIFICADO" ? "warning.main" : "divider",
                      '&:before': { display: 'none' }
                    }}
                  >
                    <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                      <Stack direction="row" alignItems="center" spacing={2} width="100%">
                        <Typography fontWeight={700} variant="subtitle2">
                          Paso #{orden}: {p?.nombre || "Sin nombre"}
                        </Typography>
                        <Box sx={{ ml: "auto" }}>
                          {estado === "AGREGADO" && (
                            <Chip label="NUEVO PASO EN V2" color="success" size="small" sx={{ fontWeight: 700 }} />
                          )}
                          {estado === "ELIMINADO" && (
                            <Chip label="ELIMINADO EN V2" color="error" size="small" sx={{ fontWeight: 700 }} />
                          )}
                          {estado === "MODIFICADO" && (
                            <Chip label="PASO MODIFICADO" color="warning" size="small" sx={{ fontWeight: 700 }} />
                          )}
                          {estado === "SIN_CAMBIOS" && (
                            <Chip label="SIN CAMBIOS" size="small" variant="outlined" />
                          )}
                        </Box>
                      </Stack>
                    </AccordionSummary>

                    <AccordionDetails sx={{ bgcolor: isDark ? "rgba(0,0,0,0.2)" : "rgba(0,0,0,0.02)", p: 2.5 }}>
                      {estado === "AGREGADO" && (
                        <Box sx={{ p: 1.5, bgcolor: "rgba(46, 125, 50, 0.08)", borderRadius: 2 }}>
                          <Typography variant="body2" color="success.main" fontWeight={700} mb={1}>
                            ➕ Paso Incorporado en la Versión {detalleB.nro_version}:
                          </Typography>
                          <Typography variant="body2"><strong>Nombre:</strong> {pasoB?.nombre}</Typography>
                          <Typography variant="body2"><strong>Tipo:</strong> {(pasoB?.tipo || "").toUpperCase()}</Typography>
                          <Typography variant="body2"><strong>Descripción:</strong> {pasoB?.descripcion}</Typography>
                        </Box>
                      )}

                      {estado === "ELIMINADO" && (
                        <Box sx={{ p: 1.5, bgcolor: "rgba(211, 47, 47, 0.08)", borderRadius: 2 }}>
                          <Typography variant="body2" color="error.main" fontWeight={700} mb={1}>
                            ➖ Paso Quitado en la Versión {detalleB.nro_version} (Estaba presente en Versión {detalleA.nro_version}):
                          </Typography>
                          <Typography variant="body2"><strong>Nombre original:</strong> {pasoA?.nombre}</Typography>
                          <Typography variant="body2"><strong>Tipo:</strong> {(pasoA?.tipo || "").toUpperCase()}</Typography>
                          <Typography variant="body2"><strong>Descripción:</strong> {pasoA?.descripcion}</Typography>
                        </Box>
                      )}

                      {(estado === "MODIFICADO" || estado === "SIN_CAMBIOS") && (
                        <Grid container spacing={2}>
                          <Grid size={{ xs: 12, md: 6 }}>
                            <Typography variant="caption" color="text.secondary" fontWeight={700}>
                              NOMBRE (V{detalleA.nro_version})
                            </Typography>
                            <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 1.5, mt: 0.5 }}>
                              <Typography variant="body2">{pasoA?.nombre || "—"}</Typography>
                            </Paper>
                          </Grid>

                          <Grid size={{ xs: 12, md: 6 }}>
                            <Typography variant="caption" color={cambios?.nombre ? "warning.main" : "text.secondary"} fontWeight={700}>
                              NOMBRE (V{detalleB.nro_version}) {cambios?.nombre && "✏️ MODIFICADO"}
                            </Typography>
                            <Paper
                              variant="outlined"
                              sx={{
                                p: 1.5,
                                borderRadius: 1.5,
                                mt: 0.5,
                                borderLeft: cambios?.nombre ? "4px solid #ed6c02" : undefined
                              }}
                            >
                              <Typography variant="body2" fontWeight={cambios?.nombre ? 700 : 400}>
                                {pasoB?.nombre || "—"}
                              </Typography>
                            </Paper>
                          </Grid>

                          <Grid size={{ xs: 12, md: 6 }}>
                            <Typography variant="caption" color="text.secondary" fontWeight={700}>
                              Naturaleza: {(pasoA?.tipo || "").toUpperCase()}
                            </Typography>
                            <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 1.5, mt: 0.5 }}>
                              <Typography variant="body2">{pasoA?.descripcion || "—"}</Typography>
                            </Paper>
                          </Grid>

                          <Grid size={{ xs: 12, md: 6 }}>
                            <Typography variant="caption" color={cambios?.descripcion || cambios?.tipo ? "warning.main" : "text.secondary"} fontWeight={700}>
                              Naturaleza: {(pasoB?.tipo || "").toUpperCase()} {(cambios?.descripcion || cambios?.tipo) && "✏️ MODIFICADO"}
                            </Typography>
                            <Paper
                              variant="outlined"
                              sx={{
                                p: 1.5,
                                borderRadius: 1.5,
                                mt: 0.5,
                                borderLeft: (cambios?.descripcion || cambios?.tipo) ? "4px solid #ed6c02" : undefined
                              }}
                            >
                              <Typography variant="body2" fontWeight={cambios?.descripcion ? 700 : 400}>
                                {pasoB?.descripcion || "—"}
                              </Typography>
                            </Paper>
                          </Grid>

                          <Grid size={{ xs: 12 }}>
                            <Divider sx={{ my: 1.5 }} />
                            <Typography variant="caption" fontWeight={700} color={cambios?.asserts ? "warning.main" : "text.secondary"}>
                              REGLAS TÉCNICAS Y ASSERTS {cambios?.asserts && "✏️ MODIFICADOS EN V2"}
                            </Typography>

                            <Table size="small" sx={{ mt: 1 }}>
                              <TableHead sx={{ bgcolor: "rgba(0, 92, 162, 0.05)" }}>
                                <TableRow>
                                  <TableCell><strong>Operador / Tipo</strong></TableCell>
                                  <TableCell><strong>Expresión (JSONPath / Key)</strong></TableCell>
                                  <TableCell><strong>Valor Esperado en V{detalleA.nro_version}</strong></TableCell>
                                  <TableCell><strong>Valor Esperado en V{detalleB.nro_version}</strong></TableCell>
                                </TableRow>
                              </TableHead>
                              <TableBody>
                                {((pasoB?.asserts && pasoB.asserts.length > 0) ? pasoB.asserts : (pasoA?.asserts || [])).map((assertItem, aIdx) => {
                                  const assertOld = (pasoA?.asserts || []).find(x => x.orden === assertItem.orden || x.tipo === assertItem.tipo);
                                  const assertNew = (pasoB?.asserts || []).find(x => x.orden === assertItem.orden || x.tipo === assertItem.tipo);

                                  const valOld = assertOld?.valor_esperado ?? "—";
                                  const valNew = assertNew?.valor_esperado ?? "—";
                                  const diffVal = valOld !== valNew;

                                  return (
                                    <TableRow key={assertItem.id || aIdx} hover>
                                      <TableCell>
                                        <Chip label={assertItem.tipo.toUpperCase()} size="small" variant="outlined" color="primary" />
                                      </TableCell>
                                      <TableCell><code>{assertItem.expresion || "(Literal)"}</code> ({assertItem.operador})</TableCell>
                                      <TableCell>{valOld}</TableCell>
                                      <TableCell sx={{ fontWeight: diffVal ? 700 : 400, color: diffVal ? "warning.main" : "text.primary" }}>
                                        {valNew} {diffVal && "✏️"}
                                      </TableCell>
                                    </TableRow>
                                  );
                                })}

                                {(!pasoA?.asserts?.length && !pasoB?.asserts?.length) && (
                                  <TableRow>
                                    <TableCell colSpan={4} align="center" sx={{ opacity: 0.6, py: 1.5, fontStyle: "italic" }}>
                                      Sin reglas de aserción configuradas en este paso.
                                    </TableCell>
                                  </TableRow>
                                )}
                              </TableBody>
                            </Table>
                          </Grid>
                        </Grid>
                      )}
                    </AccordionDetails>
                  </Accordion>
                );
              })}
            </Stack>
          )}
        </Box>
      )}

      <HelpGuideModalDiff open={openHelp} onClose={() => setOpenHelp(false)} />
    </Paper>
  );
}
