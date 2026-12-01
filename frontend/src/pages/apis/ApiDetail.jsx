// ============================================================
//  API DETAIL - VISUALIZACIÓN LIMPIA Y OPTIMIZADA (SSD-08 / RF-11)
// ============================================================

import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "../../api/axiosClient";

// Panel de versiones
import ApiVersionList from "./components/ApiVersionList";

// Panel de comparación
import ApiVersionDiff from "./components/ApiVersionDiff";

// MUI
import {
  Box,
  Typography,
  Chip,
  Divider,
  Stack,
  Button,
  Tabs,
  Tab,
  Paper,
  CircularProgress,
  Alert,
  Grid,
  Card,
  CardContent,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  Tooltip,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import EditIcon from "@mui/icons-material/Edit";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import CodeIcon from "@mui/icons-material/Code";
import HistoryIcon from "@mui/icons-material/History";
import CompareArrowsIcon from "@mui/icons-material/CompareArrows";
import AccountTreeIcon from "@mui/icons-material/AccountTree";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";
import CloseIcon from "@mui/icons-material/Close";

export default function ApiDetail() {
  const params = useParams();
  const id = params.apiId || params.id;
  const navigate = useNavigate();

  const [api, setApi] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [openHelp, setOpenHelp] = useState(false);

  const [tab, setTab] = useState(0); // 0=info y alcance, 1=versiones, 2=diff

  // -----------------------------
  // Cargar API
  // -----------------------------
  useEffect(() => {
    if (!id || id === "undefined") {
      setErrorMsg("ID de API no válido o no especificado.");
      setLoading(false);
      return;
    }

    const loadData = async () => {
      try {
        setLoading(true);
        setErrorMsg("");
        const resApi = await axios.get(`/apis/${id}`);
        setApi(resApi.data);
      } catch (err) {
        console.error("Error al cargar detalle de API:", err);
        setErrorMsg(
          err.response?.data?.detail || "Error al cargar la información de la API."
        );
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [id]);

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="50vh">
        <CircularProgress />
      </Box>
    );
  }

  if (errorMsg) {
    return (
      <Box sx={{ p: 3 }}>
        <Button
          variant="outlined"
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate("/apis")}
          sx={{ mb: 2, textTransform: "none", borderRadius: 2 }}
        >
          Volver a APIs
        </Button>
        <Alert severity="error">{errorMsg}</Alert>
      </Box>
    );
  }

  if (!api) {
    return (
      <Box sx={{ p: 3 }}>
        <Button
          variant="outlined"
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate("/apis")}
          sx={{ mb: 2, textTransform: "none", borderRadius: 2 }}
        >
          Volver a APIs
        </Button>
        <Alert severity="warning">No se encontró la API solicitada.</Alert>
      </Box>
    );
  }

  const getMetodoColor = (metodo) => {
    switch (metodo?.toUpperCase()) {
      case "GET":
        return "success";
      case "POST":
        return "primary";
      case "PUT":
        return "warning";
      case "PATCH":
        return "secondary";
      case "DELETE":
        return "error";
      default:
        return "default";
    }
  };

  const formatearFecha = (fechaStr) => {
    if (!fechaStr) return "—";
    try {
      const d = new Date(fechaStr);
      return d.toLocaleString("es-AR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return fechaStr;
    }
  };

  const urlCompleta = (api.base_url || "") + (api.endpoint || "");

  return (
    <Box sx={{ p: { xs: 2, md: 3 } }}>
      {/* Encabezado y Acciones Principales */}
      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "flex-start", sm: "center" }}
        spacing={2}
        mb={3}
      >
        <Stack direction="row" spacing={2} alignItems="center">
          <Button
            variant="outlined"
            startIcon={<ArrowBackIcon />}
            onClick={() => navigate("/apis")}
            sx={{ textTransform: "none", borderRadius: 2 }}
          >
            Volver a APIs
          </Button>
          <Box>
            <Stack direction="row" spacing={1.5} alignItems="center">
              <Typography variant="h5" fontWeight={700}>
                {api.nombre}
              </Typography>
              <Chip
                label={api.metodo}
                size="small"
                color={getMetodoColor(api.metodo)}
                sx={{ fontWeight: 700 }}
              />
              <Chip
                label={`v${api.version || "1.0"}`}
                size="small"
                variant="outlined"
              />
              <Tooltip title="Ayuda de pantalla">
                <IconButton
                  color="primary"
                  onClick={() => setOpenHelp(true)}
                  sx={{ bgcolor: "rgba(0,92,162,0.08)" }}
                  size="small"
                >
                  <HelpOutlineIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            </Stack>
            {api.descripcion && (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                {api.descripcion}
              </Typography>
            )}
          </Box>
        </Stack>

        <Stack direction="row" spacing={1.5} alignItems="center">
          <Button
            variant="outlined"
            startIcon={<EditIcon />}
            onClick={() => navigate(`/apis/${id}/editar`)}
            sx={{ textTransform: "none", borderRadius: 2 }}
          >
            Editar
          </Button>

          <Button
            variant="contained"
            color="primary"
            startIcon={<PlayArrowIcon />}
            onClick={() => navigate(`/apis/tester?api=${id}`)}
            sx={{ textTransform: "none", borderRadius: 2, fontWeight: 700 }}
          >
            Probar API en Tester
          </Button>
        </Stack>
      </Stack>

      {/* Pestañas de Navegación Simplificadas */}
      <Paper elevation={2} sx={{ mb: 3, borderRadius: 2 }}>
        <Tabs
          value={tab}
          onChange={(e, val) => setTab(val)}
          indicatorColor="primary"
          textColor="primary"
        >
          <Tab icon={<CodeIcon />} iconPosition="start" label="Información General y Alcance" />
          <Tab icon={<HistoryIcon />} iconPosition="start" label="Historial de Versiones" />
          <Tab
            icon={<CompareArrowsIcon />}
            iconPosition="start"
            label="Comparar Versiones (Diff)"
          />
        </Tabs>
      </Paper>

      {/* ========================================================= */}
      {/* PANEL 0: INFORMACIÓN Y ALCANCE */}
      {/* ========================================================= */}
      {tab === 0 && (
        <Stack spacing={3}>
          {/* Tarjeta 1: Configuración del Endpoint */}
          <Card elevation={2} sx={{ borderRadius: 3 }}>
            <CardContent>
              <Typography variant="h6" fontWeight={700} gutterBottom>
                Configuración del Endpoint y Conectividad
              </Typography>

              {api.tags && api.tags.length > 0 && (
                <Stack direction="row" spacing={1} mb={2}>
                  {api.tags.map((t) => (
                    <Chip
                      key={t}
                      label={t}
                      size="small"
                      variant="outlined"
                      color="info"
                    />
                  ))}
                </Stack>
              )}

              <Grid container spacing={2}>
                <Grid size={{ xs: 12, md: 5 }}>
                  <Typography variant="caption" color="text.secondary" display="block">
                    Base URL (Servidor)
                  </Typography>
                  <Typography
                    variant="body2"
                    sx={{
                      fontFamily: "monospace",
                      bgcolor: "action.hover",
                      p: 1.2,
                      borderRadius: 1.5,
                      border: "1px solid",
                      borderColor: "divider",
                    }}
                  >
                    {api.base_url || "— (Ruta relativa)"}
                  </Typography>
                </Grid>

                <Grid size={{ xs: 12, md: 7 }}>
                  <Typography variant="caption" color="text.secondary" display="block">
                    Endpoint
                  </Typography>
                  <Typography
                    variant="body2"
                    sx={{
                      fontFamily: "monospace",
                      bgcolor: "action.hover",
                      p: 1.2,
                      borderRadius: 1.5,
                      border: "1px solid",
                      borderColor: "divider",
                    }}
                  >
                    {api.endpoint}
                  </Typography>
                </Grid>

                {api.base_url && (
                  <Grid size={{ xs: 12 }}>
                    <Typography variant="caption" color="text.secondary" display="block">
                      URL Completa de Invocación
                    </Typography>
                    <Typography
                      variant="body2"
                      sx={{
                        fontFamily: "monospace",
                        color: "primary.main",
                        fontWeight: 600,
                        bgcolor: "action.hover",
                        p: 1.2,
                        borderRadius: 1.5,
                        border: "1px solid",
                        borderColor: "divider",
                      }}
                    >
                      {urlCompleta}
                    </Typography>
                  </Grid>
                )}
              </Grid>

              <Divider sx={{ my: 2.5 }} />

              <Typography variant="subtitle2" fontWeight={700} gutterBottom>
                Parámetros de Red y Conectividad
              </Typography>
              <Grid container spacing={2}>
                <Grid size={{ xs: 6, sm: 3 }}>
                  <Typography variant="caption" color="text.secondary" display="block">
                    Verificar Certificado SSL
                  </Typography>
                  <Chip
                    label={api.verify_ssl ? "Activado" : "Desactivado"}
                    size="small"
                    color={api.verify_ssl ? "success" : "default"}
                    variant="outlined"
                    sx={{ mt: 0.5 }}
                  />
                </Grid>
                <Grid size={{ xs: 6, sm: 3 }}>
                  <Typography variant="caption" color="text.secondary" display="block">
                    Seguir Redirecciones
                  </Typography>
                  <Chip
                    label={api.follow_redirects ? "Permitido" : "Bloqueado"}
                    size="small"
                    color={api.follow_redirects ? "success" : "default"}
                    variant="outlined"
                    sx={{ mt: 0.5 }}
                  />
                </Grid>
                <Grid size={{ xs: 6, sm: 3 }}>
                  <Typography variant="caption" color="text.secondary" display="block">
                    Timeout Máximo
                  </Typography>
                  <Typography variant="body2" fontWeight={700} sx={{ mt: 0.5 }}>
                    {api.timeout_segundos ?? 10} segundos
                  </Typography>
                </Grid>
                <Grid size={{ xs: 6, sm: 3 }}>
                  <Typography variant="caption" color="text.secondary" display="block">
                    Reintentos por Fallo
                  </Typography>
                  <Typography variant="body2" fontWeight={700} sx={{ mt: 0.5 }}>
                    {api.retries ?? 0}
                  </Typography>
                </Grid>
              </Grid>
            </CardContent>
          </Card>

          {/* Tarjeta 2: Alcance en el Sistema */}
          <Card elevation={2} sx={{ borderRadius: 3 }}>
            <CardContent>
              <Stack direction="row" spacing={1} alignItems="center" mb={1.5}>
                <AccountTreeIcon color="primary" fontSize="small" />
                <Typography variant="h6" fontWeight={700}>
                  Alcance y Asignación de Proyecto
                </Typography>
              </Stack>

              <Grid container spacing={2}>
                <Grid size={{ xs: 12, md: 4 }}>
                  <Typography variant="caption" color="text.secondary" display="block">
                    Proyecto
                  </Typography>
                  <Typography variant="body2" fontWeight={600}>
                    {api.proyecto_nombre ? (
                      <Chip
                        label={api.proyecto_nombre}
                        size="small"
                        color="primary"
                        variant="outlined"
                        onClick={() => navigate(`/proyectos/${api.proyecto_id}`)}
                        sx={{ cursor: "pointer", mt: 0.5 }}
                      />
                    ) : (
                      <Chip
                        label="Librería Global / Sin asignar"
                        size="small"
                        variant="outlined"
                        sx={{ mt: 0.5 }}
                      />
                    )}
                  </Typography>
                </Grid>

                <Grid size={{ xs: 12, md: 4 }}>
                  <Typography variant="caption" color="text.secondary" display="block">
                    Módulo
                  </Typography>
                  <Typography variant="body2" fontWeight={600} sx={{ mt: 0.5 }}>
                    {api.modulo_nombre || "—"}
                  </Typography>
                </Grid>

                <Grid size={{ xs: 12, md: 4 }}>
                  <Typography variant="caption" color="text.secondary" display="block">
                    Caso de Prueba Específico
                  </Typography>
                  <Typography variant="body2" fontWeight={600} sx={{ mt: 0.5 }}>
                    {api.caso_nombre || "—"}
                  </Typography>
                </Grid>
              </Grid>

              <Divider sx={{ my: 2 }} />

              <Grid container spacing={2}>
                <Grid size={{ xs: 6, sm: 3 }}>
                  <Typography variant="caption" color="text.secondary" display="block">
                    Fecha de Registro
                  </Typography>
                  <Typography variant="body2">
                    {formatearFecha(api.fecha_creacion)}
                  </Typography>
                </Grid>
                <Grid size={{ xs: 6, sm: 3 }}>
                  <Typography variant="caption" color="text.secondary" display="block">
                    Última Modificación
                  </Typography>
                  <Typography variant="body2">
                    {formatearFecha(api.fecha_modificacion)}
                  </Typography>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Stack>
      )}

      {/* ========================================================= */}
      {/* PANEL 1: VERSIONES */}
      {/* ========================================================= */}
      {tab === 1 && (
        <Paper elevation={2} sx={{ p: 3, borderRadius: 3 }}>
          <ApiVersionList apiId={id} />
        </Paper>
      )}

      {/* ========================================================= */}
      {/* PANEL 2: COMPARAR VERSIONES */}
      {/* ========================================================= */}
      {tab === 2 && (
        <Paper elevation={2} sx={{ p: 3, borderRadius: 3 }}>
          <ApiVersionDiff apiId={id} />
        </Paper>
      )}

      {/* ========================================================= */}
      {/* MODAL / POPUP DE AYUDA DE PANTALLA */}
      {/* ========================================================= */}
      <Dialog
        open={openHelp}
        onClose={() => setOpenHelp(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle
          sx={{
            fontWeight: 700,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <Stack direction="row" spacing={1.5} alignItems="center">
            <HelpOutlineIcon color="primary" />
            <span>Ayuda: Uso en Testing y Aserciones QA</span>
          </Stack>
          <IconButton size="small" onClick={() => setOpenHelp(false)}>
            <CloseIcon fontSize="small" />
          </IconButton>
        </DialogTitle>

        <DialogContent dividers sx={{ py: 2.5 }}>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2, lineHeight: 1.7 }}>
            Esta definición forma parte del <strong>Catálogo Central de Servicios</strong>. Funciona como contrato base para centralizar la Base URL, el Endpoint HTTP y las políticas de red (SSL, Timeout y Reintentos).
          </Typography>

          <Paper variant="outlined" sx={{ p: 2, mb: 2, bgcolor: "action.hover", borderRadius: 2 }}>
            <Typography variant="subtitle2" fontWeight={700} color="primary.main" gutterBottom>
              ¿Cómo se ejecuta y prueba en un Caso?
            </Typography>
            <Typography variant="body2" sx={{ lineHeight: 1.6 }}>
              • <strong>Headers HTTP y Auth:</strong> Se inyectan en cada paso de prueba (pudiendo usar variables dinámicas como <code>{"{{token}}"}</code>).
              <br />
              • <strong>Query Params y Body:</strong> Se configuran de forma específica para cada escenario a validar.
              <br />
              • <strong>Validaciones QA (Asserts):</strong> En el paso de prueba se evalúan códigos HTTP (<code>200</code>, <code>401</code>), rutas JSONPath (<code>$.resultado</code>), o presencia de texto en la respuesta.
            </Typography>
          </Paper>

          <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.7 }}>
            Podés utilizar el botón <strong>"Probar API en Tester"</strong> para realizar llamadas interactivas en vivo y validar que el endpoint responda correctamente antes de integrarlo en un caso de prueba automatizado.
          </Typography>
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2, justifyContent: "space-between" }}>
          <Button
            variant="outlined"
            startIcon={<PlayArrowIcon />}
            onClick={() => {
              setOpenHelp(false);
              navigate(`/apis/tester?api=${id}`);
            }}
            sx={{ textTransform: "none", borderRadius: 2 }}
          >
            Abrir Consola de Pruebas
          </Button>
          <Button
            variant="contained"
            onClick={() => setOpenHelp(false)}
            sx={{ textTransform: "none", borderRadius: 2, fontWeight: 700 }}
          >
            Entendido
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
