import { useEffect, useState } from "react";
import axios from "../../../api/axiosClient";

// MUI
import {
  Box,
  Typography,
  Paper,
  Card,
  CardContent,
  Grid,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Button,
  Chip,
  Stack,
  Divider,
  Alert,
  CircularProgress,
  Accordion,
  AccordionSummary,
  AccordionDetails,
} from "@mui/material";

// Icons
import CompareArrowsIcon from "@mui/icons-material/CompareArrows";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import AddCircleOutlineIcon from "@mui/icons-material/AddCircleOutline";
import RemoveCircleOutlineIcon from "@mui/icons-material/RemoveCircleOutline";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";

// ------------------------------------------------------------
// Deep Diff Recursivo
// ------------------------------------------------------------
function deepDiff(a, b, path = "") {
  const diffs = [];

  const keys = new Set([
    ...Object.keys(a || {}),
    ...Object.keys(b || {}),
  ]);

  for (const key of keys) {
    const fullPath = path ? `${path}.${key}` : key;
    const valA = a?.[key];
    const valB = b?.[key];

    // Ignorar campos de auditoría interna
    if (["fecha_creacion", "fecha_modificacion"].includes(key)) {
      continue;
    }

    // Caso: agregado
    if (valA === undefined && valB !== undefined) {
      diffs.push({
        tipo: "agregado",
        campo: fullPath,
        antes: undefined,
        despues: valB,
      });
      continue;
    }

    // Caso: eliminado
    if (valA !== undefined && valB === undefined) {
      diffs.push({
        tipo: "eliminado",
        campo: fullPath,
        antes: valA,
        despues: undefined,
      });
      continue;
    }

    // Caso: ambos existen y son objetos/arrays
    const ambosObjetos =
      typeof valA === "object" &&
      typeof valB === "object" &&
      valA !== null &&
      valB !== null;

    if (ambosObjetos) {
      diffs.push(...deepDiff(valA, valB, fullPath));
      continue;
    }

    // Caso: valor modificado
    if (JSON.stringify(valA) !== JSON.stringify(valB)) {
      diffs.push({
        tipo: "modificado",
        campo: fullPath,
        antes: valA,
        despues: valB,
      });
    }
  }

  return diffs;
}

export default function ApiVersionDiff({ apiId }) {
  const [versiones, setVersiones] = useState([]);
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const [diff, setDiff] = useState(null);
  const [loadingVersiones, setLoadingVersiones] = useState(true);
  const [comparando, setComparando] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!apiId) return;

    const load = async () => {
      setLoadingVersiones(true);
      try {
        const res = await axios.get(`/apis/versiones/by-api/${apiId}`);
        const data = res.data || [];
        setVersiones(data);

        // Preseleccionar las dos últimas si hay al menos 2
        if (data.length >= 2) {
          setA(data[1].id);
          setB(data[0].id);
        } else if (data.length === 1) {
          setA(data[0].id);
        }
      } catch (err) {
        console.error("Error al cargar versiones:", err);
        setErrorMsg("Error al cargar las versiones de la API.");
      } finally {
        setLoadingVersiones(false);
      }
    };
    load();
  }, [apiId]);

  const comparar = async () => {
    if (!a || !b) {
      setErrorMsg("Debes seleccionar dos versiones para comparar.");
      return;
    }

    setErrorMsg("");
    setComparando(true);
    try {
      const [resA, resB] = await Promise.all([
        axios.get(`/apis/versiones/${a}`),
        axios.get(`/apis/versiones/${b}`),
      ]);

      const resultado = deepDiff(resA.data, resB.data);
      setDiff(resultado);
    } catch (err) {
      console.error("Error al comparar versiones:", err);
      setErrorMsg("Error al obtener el detalle de las versiones para comparar.");
    } finally {
      setComparando(false);
    }
  };

  const formatearValor = (valor) => {
    if (valor === undefined) return "—";
    if (typeof valor === "object" && valor !== null) {
      return JSON.stringify(valor, null, 2);
    }
    return String(valor);
  };

  const getTipoChip = (tipo) => {
    switch (tipo) {
      case "agregado":
        return (
          <Chip
            icon={<AddCircleOutlineIcon fontSize="small" />}
            label="Agregado"
            size="small"
            color="success"
            sx={{ fontWeight: 600 }}
          />
        );
      case "eliminado":
        return (
          <Chip
            icon={<RemoveCircleOutlineIcon fontSize="small" />}
            label="Eliminado"
            size="small"
            color="error"
            sx={{ fontWeight: 600 }}
          />
        );
      case "modificado":
        return (
          <Chip
            icon={<EditOutlinedIcon fontSize="small" />}
            label="Modificado"
            size="small"
            color="warning"
            sx={{ fontWeight: 600 }}
          />
        );
      default:
        return <Chip label={tipo} size="small" />;
    }
  };

  const getBorderColor = (tipo) => {
    switch (tipo) {
      case "agregado":
        return "success.main";
      case "eliminado":
        return "error.main";
      case "modificado":
        return "warning.main";
      default:
        return "divider";
    }
  };

  const totalAgregados = diff ? diff.filter((d) => d.tipo === "agregado").length : 0;
  const totalModificados = diff ? diff.filter((d) => d.tipo === "modificado").length : 0;
  const totalEliminados = diff ? diff.filter((d) => d.tipo === "eliminado").length : 0;

  if (loadingVersiones) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" py={5}>
        <CircularProgress size={32} />
      </Box>
    );
  }

  return (
    <Box>
      {/* Título y Descripción */}
      <Stack direction="row" spacing={1.5} alignItems="center" mb={1}>
        <CompareArrowsIcon color="primary" sx={{ fontSize: 28 }} />
        <Typography variant="h6" fontWeight={700}>
          Comparador de Versiones (Deep Diff)
        </Typography>
      </Stack>
      <Typography variant="body2" color="text.secondary" mb={3}>
        Inspeccioná las diferencias de configuración, URLs, headers y parámetros entre cualquier par de versiones registradas.
      </Typography>

      {errorMsg && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setErrorMsg("")}>
          {errorMsg}
        </Alert>
      )}

      {/* Selectores de Versión */}
      <Paper
        elevation={1}
        sx={{
          p: 2.5,
          mb: 3,
          borderRadius: 2.5,
          border: "1px solid",
          borderColor: "divider",
        }}
      >
        <Grid container spacing={2} alignItems="center">
          <Grid size={{ xs: 12, sm: 5 }}>
            <FormControl fullWidth size="small">
              <InputLabel id="version-a-label">Versión A (Base / Anterior)</InputLabel>
              <Select
                labelId="version-a-label"
                value={a}
                label="Versión A (Base / Anterior)"
                onChange={(e) => setA(e.target.value)}
              >
                <MenuItem value="">
                  <em>Seleccionar versión...</em>
                </MenuItem>
                {versiones.map((v) => (
                  <MenuItem key={v.id} value={v.id}>
                    Versión #{v.version || v.id} &nbsp;—&nbsp; (ID {v.id})
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          <Grid size={{ xs: 12, sm: 5 }}>
            <FormControl fullWidth size="small">
              <InputLabel id="version-b-label">Versión B (Comparada / Nueva)</InputLabel>
              <Select
                labelId="version-b-label"
                value={b}
                label="Versión B (Comparada / Nueva)"
                onChange={(e) => setB(e.target.value)}
              >
                <MenuItem value="">
                  <em>Seleccionar versión...</em>
                </MenuItem>
                {versiones.map((v) => (
                  <MenuItem key={v.id} value={v.id}>
                    Versión #{v.version || v.id} &nbsp;—&nbsp; (ID {v.id})
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          <Grid size={{ xs: 12, sm: 2 }}>
            <Button
              fullWidth
              variant="contained"
              color="primary"
              startIcon={comparando ? <CircularProgress size={16} color="inherit" /> : <CompareArrowsIcon />}
              onClick={comparar}
              disabled={comparando || !a || !b}
              sx={{ textTransform: "none", borderRadius: 2, height: 40, fontWeight: 700 }}
            >
              {comparando ? "Comparando..." : "Comparar"}
            </Button>
          </Grid>
        </Grid>
      </Paper>

      {/* Resultados de la Comparación */}
      {diff === null ? (
        <Alert severity="info" variant="outlined" sx={{ borderRadius: 2 }}>
          Seleccioná dos versiones arriba y presioná <strong>Comparar</strong> para visualizar las discrepancias campo por campo.
        </Alert>
      ) : diff.length === 0 ? (
        <Alert
          severity="success"
          icon={<CheckCircleOutlineIcon fontSize="inherit" />}
          sx={{ borderRadius: 2 }}
        >
          <strong>No se encontraron diferencias.</strong> Ambas versiones poseen idéntica configuración y parámetros.
        </Alert>
      ) : (
        <Box>
          {/* Métricas de Cambios */}
          <Stack
            direction={{ xs: "column", sm: "row" }}
            justifyContent="space-between"
            alignItems={{ xs: "flex-start", sm: "center" }}
            spacing={1.5}
            mb={2}
          >
            <Typography variant="subtitle1" fontWeight={700}>
              Diferencias detectadas ({diff.length})
            </Typography>

            <Stack direction="row" spacing={1} flexWrap="wrap">
              {totalAgregados > 0 && (
                <Chip
                  label={`${totalAgregados} Agregado(s)`}
                  size="small"
                  color="success"
                  variant="outlined"
                />
              )}
              {totalModificados > 0 && (
                <Chip
                  label={`${totalModificados} Modificado(s)`}
                  size="small"
                  color="warning"
                  variant="outlined"
                />
              )}
              {totalEliminados > 0 && (
                <Chip
                  label={`${totalEliminados} Eliminado(s)`}
                  size="small"
                  color="error"
                  variant="outlined"
                />
              )}
            </Stack>
          </Stack>

          {/* Acordeones de Cambios */}
          <Stack spacing={1.5}>
            {diff.map((d, index) => (
              <Accordion
                key={`${d.campo}-${index}`}
                defaultExpanded
                elevation={1}
                sx={{
                  borderRadius: "10px !important",
                  overflow: "hidden",
                  border: "1px solid",
                  borderColor: "divider",
                  borderLeft: "6px solid",
                  borderLeftColor: getBorderColor(d.tipo),
                  "&:before": { display: "none" },
                }}
              >
                <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                  <Stack
                    direction="row"
                    spacing={1.5}
                    alignItems="center"
                    justifyContent="space-between"
                    sx={{ width: "100%", pr: 2 }}
                  >
                    <Typography
                      variant="body2"
                      fontWeight={700}
                      sx={{ fontFamily: "Consolas, monospace" }}
                    >
                      {d.campo}
                    </Typography>
                    {getTipoChip(d.tipo)}
                  </Stack>
                </AccordionSummary>

                <AccordionDetails sx={{ pt: 0 }}>
                  <Divider sx={{ mb: 2 }} />
                  <Grid container spacing={2}>
                    {/* Antes */}
                    <Grid size={{ xs: 12, md: 6 }}>
                      <Typography variant="caption" fontWeight={700} color="text.secondary" display="block" mb={0.5}>
                        Valor en Versión A (Antes)
                      </Typography>
                      <Box
                        component="pre"
                        sx={{
                          m: 0,
                          p: 1.5,
                          borderRadius: 1.5,
                          bgcolor: (theme) =>
                            theme.palette.mode === "dark"
                              ? "rgba(255,255,255,0.03)"
                              : "grey.100",
                          border: "1px solid",
                          borderColor: "divider",
                          fontFamily: "Consolas, monospace",
                          fontSize: "0.85rem",
                          color: d.tipo === "agregado" ? "text.secondary" : "text.primary",
                          fontStyle: d.tipo === "agregado" ? "italic" : "normal",
                          maxHeight: "250px",
                          overflow: "auto",
                        }}
                      >
                        {formatearValor(d.antes)}
                      </Box>
                    </Grid>

                    {/* Después */}
                    <Grid size={{ xs: 12, md: 6 }}>
                      <Typography variant="caption" fontWeight={700} color="text.secondary" display="block" mb={0.5}>
                        Valor en Versión B (Después)
                      </Typography>
                      <Box
                        component="pre"
                        sx={{
                          m: 0,
                          p: 1.5,
                          borderRadius: 1.5,
                          bgcolor: (theme) =>
                            theme.palette.mode === "dark"
                              ? "rgba(255,255,255,0.03)"
                              : "grey.100",
                          border: "1px solid",
                          borderColor: "divider",
                          fontFamily: "Consolas, monospace",
                          fontSize: "0.85rem",
                          color: d.tipo === "eliminado" ? "text.secondary" : "text.primary",
                          fontStyle: d.tipo === "eliminado" ? "italic" : "normal",
                          maxHeight: "250px",
                          overflow: "auto",
                        }}
                      >
                        {formatearValor(d.despues)}
                      </Box>
                    </Grid>
                  </Grid>
                </AccordionDetails>
              </Accordion>
            ))}
          </Stack>
        </Box>
      )}
    </Box>
  );
}
