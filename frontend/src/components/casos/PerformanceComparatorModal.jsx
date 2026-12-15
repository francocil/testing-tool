import React, { useEffect, useMemo, useState } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  Stack,
  Paper,
  Grid,
  Chip,
  TextField,
  MenuItem,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  CircularProgress,
  Alert,
  IconButton,
  Tooltip,
  Divider,
  useTheme,
} from "@mui/material";
import SpeedIcon from "@mui/icons-material/Speed";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";
import RefreshIcon from "@mui/icons-material/Refresh";
import TrendingDownIcon from "@mui/icons-material/TrendingDown";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import CloseIcon from "@mui/icons-material/Close";

import { getComparadorRendimientoCaso } from "../../api/ejecuciones";
import HelpGuideModal from "../HelpGuideModal";

const AYUDA_COMPARADOR_RENDIMIENTO = {
  title: "Telemetría y Comparador de Rendimiento Multi-Escenario",
  subtitle: "Comparación Línea Base vs Optimizado, curva de degradación (1k → 1M) y consumo CPU / RAM / PostgreSQL",
  icon: <SpeedIcon color="primary" fontSize="large" />,
  data: {
    significado:
      "Esta pantalla consolida automáticamente la telemetría de cada ejecución del caso (tiempo Promedio, P95, Máximo, cantidad de peticiones HTTP, tiempo SQL / Seq Scan, CPU máxima, RAM máxima y conexiones activas de PostgreSQL) para detectar a partir de qué volumen se degrada el rendimiento y validar objetivamente si una optimización mejoró los tiempos.",
    uso: [
      "1. ETIQUETAR ESCENARIOS (Opcional): Creá Perfiles de Entorno en Parámetros (ej. 'E01 - 1.000 reg', 'E02 - 10.000 reg', 'E06 - 1.000.000 reg') o agregá la variable global 'escenario' o 'volumen_registros'. Cada corrida guardará esa etiqueta automáticamente.",
      "2. COMPARAR LÍNEA BASE vs OPTIMIZADO: En los selectores superiores elegí la Ejecución A (Línea Base) y la Ejecución B (Optimizada). Las tarjetas muestran el porcentaje exacto de mejora (verde, negativo en ms) o degradación (rojo, positivo).",
      "3. ANALIZAR LA CURVA MULTI-ESCENARIO: El gráfico de barras compara el Promedio y el Percentil 95 (P95) de todas las corridas recientes para identificar rápidamente el punto de quiebre.",
      "4. REVISAR TELEMETRÍA E INFRAESTRUCTURA: En la tabla inferior auditá CPU %, RAM %, Conexiones PostgreSQL, peticiones HTTP (debounce) y alertas de Sequential Scan."
    ],
    donde: [
      "En pruebas de carga incremental (ej. CP-PERF-001: 1.000 → 10.000 → 50.000 → 100.000 → 500.000 → 1.000.000 registros).",
      "Antes y después de agregar índices PostgreSQL (ej. GIN/pg_trgm) o ajustar el debounce de Filament/Livewire.",
      "Para adjuntar evidencia objetiva de mejora en los informes de QA hacia el equipo de Desarrollo."
    ],
    ejemplos: [
      {
        titulo: "Ejemplo 1 — Cómo correr y etiquetar los 6 escenarios (1k → 1M)",
        categoria: "Multi-Escenario",
        desc: "Usa Perfiles de Entorno con la variable 'escenario' o 'volumen_registros'",
        valor:
`1) En Administración -> Parámetros -> Perfiles de Entorno, creá perfiles con variable:
   • escenario = "E01 (1.000 reg)"
   • escenario = "E04 (100.000 reg)"
   • escenario = "E06 (1.000.000 reg)"
2) Seleccioná el entorno en la barra del Caso y presioná 'Ejecutar Ahora'.
3) Abrí 'Comparador Rendimiento' para ver la curva de degradación completa.`
      },
      {
        titulo: "Ejemplo 2 — Comparar Línea Base vs Optimizado (PostgreSQL + Debounce)",
        categoria: "Línea Base vs Optimizado",
        desc: "Validación objetiva tras crear índice pg_trgm y debounce de 300 ms",
        valor:
`Línea Base (Ejecución #A — ILIKE sin índice, sin debounce):
  • P95: 1.850 ms | HTTP Reqs: 10 | SQL: 1.420 ms (Seq Scan ⚠️) | CPU Máx: 84%

Optimizado (Ejecución #B — Índice GIN pg_trgm + Debounce 300ms):
  • P95:   195 ms (-89.5% ✅) | HTTP Reqs: 2 (-80% ✅) | SQL: 14 ms (Index Scan ✅) | CPU Máx: 22%`
      },
      {
        titulo: "Ejemplo 3 — Interpretar Telemetría de CPU, RAM y PostgreSQL",
        categoria: "Telemetría",
        desc: "Señales de alerta durante corridas concurrentes",
        valor:
`• CPU Máx > 80% sostenido      -> Cuello de botella en PHP/FastAPI o Seq Scan intensivo.
• PG Conexiones Activas > 40   -> Posible saturación del pool de conexiones o queries lentas.
• P95 >> Promedio (ej 5x)      -> Picos intermitentes por bloqueos (locks) o garbage collection.`
      }
    ]
  }
};

const formatDateShort = (iso) => {
  if (!iso) return "-";
  try {
    return new Date(iso).toLocaleString("es-AR", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
};

const calcDeltaPct = (baseVal, optVal) => {
  if (baseVal === null || baseVal === undefined || optVal === null || optVal === undefined) return null;
  const b = Number(baseVal);
  const o = Number(optVal);
  if (!Number.isFinite(b) || !Number.isFinite(o) || b === 0) return null;
  return ((o - b) / b) * 100;
};

export default function PerformanceComparatorModal({ open, onClose, casoId, casoNombre }) {
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [ejecuciones, setEjecuciones] = useState([]);
  const [baseId, setBaseId] = useState("");
  const [optId, setOptId] = useState("");
  const [openHelp, setOpenHelp] = useState(false);

  const cargarDatos = async () => {
    if (!casoId) return;
    setLoading(true);
    setError("");
    try {
      const res = await getComparadorRendimientoCaso(casoId, 25);
      const list = Array.isArray(res?.ejecuciones) ? res.ejecuciones : [];
      setEjecuciones(list);
      if (list.length >= 2) {
        setBaseId(list[0].ejecucion_id);
        setOptId(list[list.length - 1].ejecucion_id);
      } else if (list.length === 1) {
        setBaseId(list[0].ejecucion_id);
        setOptId(list[0].ejecucion_id);
      }
    } catch (err) {
      setError(err.response?.data?.detail || "No se pudo cargar el comparador de rendimiento.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      cargarDatos();
    }
  }, [open, casoId]);

  const baseEj = useMemo(
    () => ejecuciones.find((e) => e.ejecucion_id === Number(baseId)) || null,
    [ejecuciones, baseId]
  );
  const optEj = useMemo(
    () => ejecuciones.find((e) => e.ejecucion_id === Number(optId)) || null,
    [ejecuciones, optId]
  );

  const maxChartMs = useMemo(() => {
    const vals = ejecuciones.flatMap((e) => [Number(e.avg_ms || 0), Number(e.p95_ms || 0)]);
    return Math.max(100, ...vals);
  }, [ejecuciones]);

  const renderDeltaChip = (delta) => {
    if (delta === null) return null;
    const isImprovement = delta < 0;
    const isNeutral = Math.abs(delta) < 0.5;
    if (isNeutral) {
      return <Chip size="small" label="0% (Igual)" variant="outlined" sx={{ height: 20, fontSize: "0.7rem" }} />;
    }
    return (
      <Chip
        size="small"
        icon={isImprovement ? <TrendingDownIcon /> : <TrendingUpIcon />}
        label={`${delta > 0 ? "+" : ""}${delta.toFixed(1)}% ${isImprovement ? "Mejora" : "Degradación"}`}
        color={isImprovement ? "success" : "error"}
        variant="outlined"
        sx={{ height: 22, fontSize: "0.7rem", fontWeight: 700 }}
      />
    );
  };

  return (
    <>
      <Dialog
        open={open}
        onClose={onClose}
        maxWidth="lg"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", pr: 2 }}>
          <Stack direction="row" spacing={1.25} alignItems="center">
            <SpeedIcon color="primary" />
            <Box>
              <Typography variant="h6" fontWeight={700} lineHeight={1.2}>
                Telemetría y Comparador de Rendimiento
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {casoNombre ? `Caso: ${casoNombre}` : `Caso #${casoId}`} — Multi-Escenario & Línea Base vs Optimizado
              </Typography>
            </Box>
          </Stack>
          <Stack direction="row" spacing={0.5} alignItems="center">
            <Tooltip title="Actualizar métricas">
              <IconButton size="small" onClick={cargarDatos} disabled={loading}>
                <RefreshIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip title="Guía de ayuda: Telemetría y Comparador">
              <IconButton
                size="small"
                color="primary"
                onClick={() => setOpenHelp(true)}
                sx={{ bgcolor: "rgba(0,92,162,0.08)" }}
              >
                <HelpOutlineIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <IconButton size="small" onClick={onClose}>
              <CloseIcon fontSize="small" />
            </IconButton>
          </Stack>
        </DialogTitle>

        <DialogContent dividers>
          {loading ? (
            <Box p={5} textAlign="center">
              <CircularProgress />
              <Typography variant="body2" color="text.secondary" mt={1.5}>
                Calculando métricas y telemetría de ejecuciones...
              </Typography>
            </Box>
          ) : error ? (
            <Alert severity="error">{error}</Alert>
          ) : ejecuciones.length === 0 ? (
            <Alert severity="info">
              Este caso todavía no tiene ejecuciones registradas. Ejecutá al menos una corrida para visualizar telemetría y comparaciones.
            </Alert>
          ) : (
            <Stack spacing={3}>
              {/* BLOQUE 1: LÍNEA BASE vs OPTIMIZADO */}
              <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2.5 }}>
                <Typography variant="subtitle1" fontWeight={700} color="primary" gutterBottom>
                  ⚖️ Comparación Directa: Línea Base (A) vs Optimizado (B)
                </Typography>
                <Grid container spacing={2} mb={2.5} mt={0.5}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      select
                      size="small"
                      fullWidth
                      label="Ejecución A — Línea Base"
                      value={baseId}
                      onChange={(e) => setBaseId(e.target.value)}
                    >
                      {ejecuciones.map((ej) => (
                        <MenuItem key={ej.ejecucion_id} value={ej.ejecucion_id}>
                          #{ej.ejecucion_id} — {ej.escenario} ({formatDateShort(ej.fecha)}) | P95: {ej.p95_ms} ms
                        </MenuItem>
                      ))}
                    </TextField>
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      select
                      size="small"
                      fullWidth
                      label="Ejecución B — Comparada / Optimizada"
                      value={optId}
                      onChange={(e) => setOptId(e.target.value)}
                    >
                      {ejecuciones.map((ej) => (
                        <MenuItem key={ej.ejecucion_id} value={ej.ejecucion_id}>
                          #{ej.ejecucion_id} — {ej.escenario} ({formatDateShort(ej.fecha)}) | P95: {ej.p95_ms} ms
                        </MenuItem>
                      ))}
                    </TextField>
                  </Grid>
                </Grid>

                {baseEj && optEj && (
                  <Grid container spacing={2}>
                    {[
                      {
                        label: "Tiempo Promedio",
                        a: `${baseEj.avg_ms} ms`,
                        b: `${optEj.avg_ms} ms`,
                        delta: calcDeltaPct(baseEj.avg_ms, optEj.avg_ms),
                      },
                      {
                        label: "Percentil 95 (P95)",
                        a: `${baseEj.p95_ms} ms`,
                        b: `${optEj.p95_ms} ms`,
                        delta: calcDeltaPct(baseEj.p95_ms, optEj.p95_ms),
                      },
                      {
                        label: "Peticiones HTTP",
                        a: `${baseEj.http_requests}`,
                        b: `${optEj.http_requests}`,
                        delta: calcDeltaPct(baseEj.http_requests, optEj.http_requests),
                      },
                      {
                        label: "CPU Máxima",
                        a: baseEj.cpu_max_pct != null ? `${baseEj.cpu_max_pct}%` : "—",
                        b: optEj.cpu_max_pct != null ? `${optEj.cpu_max_pct}%` : "—",
                        delta: calcDeltaPct(baseEj.cpu_max_pct, optEj.cpu_max_pct),
                      },
                    ].map((card) => (
                      <Grid size={{ xs: 12, sm: 6, md: 3 }} key={card.label}>
                        <Paper
                          variant="outlined"
                          sx={{
                            p: 1.75,
                            borderRadius: 2,
                            bgcolor: isDark ? "rgba(255,255,255,0.02)" : "rgba(0,92,162,0.02)",
                          }}
                        >
                          <Typography variant="caption" color="text.secondary" fontWeight={700}>
                            {card.label}
                          </Typography>
                          <Typography variant="body1" fontWeight={800} sx={{ my: 0.5 }}>
                            {card.a} → {card.b}
                          </Typography>
                          {renderDeltaChip(card.delta)}
                        </Paper>
                      </Grid>
                    ))}
                  </Grid>
                )}
              </Paper>

              {/* BLOQUE 2: GRÁFICO DE BARRAS COMPARATIVO MULTI-ESCENARIO */}
              <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2.5 }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1.5} flexWrap="wrap" gap={1}>
                  <Typography variant="subtitle1" fontWeight={700} color="primary">
                    📈 Evolución de Latencia Multi-Escenario (Promedio vs P95)
                  </Typography>
                  <Stack direction="row" spacing={1}>
                    <Chip size="small" label="Promedio (ms)" color="primary" sx={{ height: 20, fontSize: "0.7rem" }} />
                    <Chip size="small" label="P95 (ms)" color="warning" sx={{ height: 20, fontSize: "0.7rem" }} />
                  </Stack>
                </Stack>

                <Stack spacing={1.25}>
                  {ejecuciones.slice(-10).map((ej) => {
                    const avgPct = Math.min(100, Math.max(2, (Number(ej.avg_ms || 0) / maxChartMs) * 100));
                    const p95Pct = Math.min(100, Math.max(2, (Number(ej.p95_ms || 0) / maxChartMs) * 100));
                    return (
                      <Box key={ej.ejecucion_id}>
                        <Stack direction="row" justifyContent="space-between" mb={0.25}>
                          <Typography variant="caption" fontWeight={700}>
                            #{ej.ejecucion_id} · {ej.escenario} ({formatDateShort(ej.fecha)})
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            Prom: <strong>{ej.avg_ms} ms</strong> | P95: <strong>{ej.p95_ms} ms</strong>
                          </Typography>
                        </Stack>
                        <Box sx={{ display: "flex", flexDirection: "column", gap: 0.4 }}>
                          <Box sx={{ width: "100%", height: 8, bgcolor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.07)", borderRadius: 1, overflow: "hidden" }}>
                            <Box sx={{ width: `${avgPct}%`, height: "100%", bgcolor: "primary.main", transition: "width 0.3s ease" }} />
                          </Box>
                          <Box sx={{ width: "100%", height: 8, bgcolor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.07)", borderRadius: 1, overflow: "hidden" }}>
                            <Box sx={{ width: `${p95Pct}%`, height: "100%", bgcolor: "warning.main", transition: "width 0.3s ease" }} />
                          </Box>
                        </Box>
                      </Box>
                    );
                  })}
                </Stack>
              </Paper>

              {/* BLOQUE 3: TABLA COMPLETA DE RESULTADOS Y TELEMETRÍA */}
              <Paper variant="outlined" sx={{ borderRadius: 2.5, overflow: "hidden" }}>
                <Box sx={{ p: 2, pb: 1 }}>
                  <Typography variant="subtitle1" fontWeight={700} color="primary">
                    📋 Registro Histórico de Escenarios y Telemetría
                  </Typography>
                </Box>
                <Divider />
                <Box sx={{ overflowX: "auto" }}>
                  <Table size="small">
                    <TableHead sx={{ bgcolor: isDark ? "rgba(255,255,255,0.04)" : "rgba(0,92,162,0.05)" }}>
                      <TableRow>
                        <TableCell><strong>Ej.</strong></TableCell>
                        <TableCell><strong>Escenario</strong></TableCell>
                        <TableCell align="right"><strong>Prom (ms)</strong></TableCell>
                        <TableCell align="right"><strong>P95 (ms)</strong></TableCell>
                        <TableCell align="right"><strong>HTTP Reqs</strong></TableCell>
                        <TableCell><strong>SQL / Plan</strong></TableCell>
                        <TableCell align="right"><strong>CPU / RAM</strong></TableCell>
                        <TableCell align="right"><strong>PG Conex.</strong></TableCell>
                        <TableCell align="center"><strong>Estado</strong></TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {ejecuciones.map((ej) => (
                        <TableRow key={ej.ejecucion_id} hover>
                          <TableCell>
                            <Typography variant="caption" fontWeight={700}>#{ej.ejecucion_id}</Typography>
                          </TableCell>
                          <TableCell>
                            <Typography variant="caption" fontWeight={600} display="block">{ej.escenario}</Typography>
                            <Typography variant="caption" color="text.secondary" sx={{ fontSize: "0.68rem" }}>
                              {formatDateShort(ej.fecha)}
                            </Typography>
                          </TableCell>
                          <TableCell align="right">{ej.avg_ms}</TableCell>
                          <TableCell align="right"><strong>{ej.p95_ms}</strong></TableCell>
                          <TableCell align="right">{ej.http_requests}</TableCell>
                          <TableCell>
                            {ej.sql_execution_time_ms != null ? (
                              <Stack direction="row" spacing={0.5} alignItems="center">
                                <Typography variant="caption">{ej.sql_execution_time_ms} ms</Typography>
                                {ej.has_seq_scan === true && (
                                  <Chip size="small" label="Seq Scan" color="error" sx={{ height: 18, fontSize: "0.65rem" }} />
                                )}
                                {ej.has_seq_scan === false && (
                                  <Chip size="small" label="Index OK" color="success" variant="outlined" sx={{ height: 18, fontSize: "0.65rem" }} />
                                )}
                              </Stack>
                            ) : (
                              <Typography variant="caption" color="text.secondary">—</Typography>
                            )}
                          </TableCell>
                          <TableCell align="right">
                            <Typography variant="caption">
                              {ej.cpu_max_pct != null ? `${ej.cpu_max_pct}%` : "—"} / {ej.ram_max_pct != null ? `${ej.ram_max_pct}%` : "—"}
                            </Typography>
                          </TableCell>
                          <TableCell align="right">
                            <Typography variant="caption">
                              {ej.pg_conexiones_activas_max != null
                                ? `${ej.pg_conexiones_activas_max} act / ${ej.pg_conexiones_total_max}`
                                : "—"}
                            </Typography>
                          </TableCell>
                          <TableCell align="center">
                            <Chip
                              size="small"
                              label={(ej.resultado_global || ej.estado || "-").toUpperCase()}
                              color={ej.resultado_global === "ok" ? "success" : ej.resultado_global === "error" ? "error" : "warning"}
                              variant="outlined"
                              sx={{ height: 20, fontSize: "0.65rem", fontWeight: 700 }}
                            />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </Box>
              </Paper>
            </Stack>
          )}
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button onClick={onClose} variant="contained">
            Cerrar
          </Button>
        </DialogActions>
      </Dialog>

      <HelpGuideModal
        open={openHelp}
        onClose={() => setOpenHelp(false)}
        title={AYUDA_COMPARADOR_RENDIMIENTO.title}
        subtitle={AYUDA_COMPARADOR_RENDIMIENTO.subtitle}
        icon={AYUDA_COMPARADOR_RENDIMIENTO.icon}
        data={AYUDA_COMPARADOR_RENDIMIENTO.data}
      />
    </>
  );
}
