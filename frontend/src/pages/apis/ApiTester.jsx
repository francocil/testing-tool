import { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import axios from "../../api/axiosClient";

// MUI
import {
  Box,
  Typography,
  Paper,
  Card,
  CardContent,
  Grid,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Button,
  Chip,
  Stack,
  Divider,
  Alert,
  CircularProgress,
  Tooltip,
  IconButton,
  Tabs,
  Tab,
  InputAdornment,
  FormControlLabel,
  Switch,
} from "@mui/material";
import { copyTextToClipboard } from "../../utils/curlBuilder";

// Icons
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import SendIcon from "@mui/icons-material/Send";
import SpeedIcon from "@mui/icons-material/Speed";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import ErrorIcon from "@mui/icons-material/Error";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import AutoFixHighIcon from "@mui/icons-material/AutoFixHigh";
import CodeIcon from "@mui/icons-material/Code";
import HttpIcon from "@mui/icons-material/Http";

const METODOS = ["GET", "POST", "PUT", "PATCH", "DELETE"];

export default function ApiTester() {
  const [searchParams] = useSearchParams();
  const apiId = searchParams.get("api");
  const navigate = useNavigate();

  const [apiInfo, setApiInfo] = useState(null);
  const [metodo, setMetodo] = useState("GET");
  const [baseUrl, setBaseUrl] = useState("");
  const [endpoint, setEndpoint] = useState("");
  const [headers, setHeaders] = useState("{\n  \"Content-Type\": \"application/json\"\n}");
  const [body, setBody] = useState("{\n  \n}");
  const [response, setResponse] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loadingApi, setLoadingApi] = useState(false);
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState(0); // 0=body, 1=headers, 2=config
  const [allowRedirects, setAllowRedirects] = useState(false);
  const [pasosEjemplo, setPasosEjemplo] = useState([]);
  const [selectedPasoEjemplo, setSelectedPasoEjemplo] = useState("");

  // Cargar datos de la API si viene el parámetro ?api=ID
  useEffect(() => {
    if (!apiId) return;

    const loadApiData = async () => {
      setLoadingApi(true);
      try {
        const res = await axios.get(`/apis/${apiId}`);
        const api = res.data;
        setApiInfo(api);

        if (api.metodo) setMetodo(api.metodo.toUpperCase());
        if (api.base_url) setBaseUrl(api.base_url);
        if (api.endpoint) setEndpoint(api.endpoint);

        if (api.headers_por_defecto && Object.keys(api.headers_por_defecto).length > 0) {
          setHeaders(JSON.stringify(api.headers_por_defecto, null, 2));
        }

        if (api.body_ejemplo && Object.keys(api.body_ejemplo).length > 0) {
          setBody(JSON.stringify(api.body_ejemplo, null, 2));
        }

        // Cargar pasos vinculados que tengan headers/body de ejemplo
        try {
          const pasosRes = await axios.get(`/apis/${apiId}/pasos-ejemplo`);
          setPasosEjemplo(Array.isArray(pasosRes.data) ? pasosRes.data : []);
        } catch {
          setPasosEjemplo([]);
        }
      } catch (err) {
        console.error("Error precargando API para tester:", err);
      } finally {
        setLoadingApi(false);
      }
    };

    loadApiData();
  }, [apiId]);

  const formatearJson = (tipo) => {
    try {
      if (tipo === "headers") {
        const parsed = JSON.parse(headers);
        setHeaders(JSON.stringify(parsed, null, 2));
      } else if (tipo === "body") {
        const parsed = JSON.parse(body);
        setBody(JSON.stringify(parsed, null, 2));
      }
    } catch {
      alert("El texto no tiene un formato JSON válido.");
    }
  };

  const copiarRespuesta = async (texto) => {
    const ok = await copyTextToClipboard(texto);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const aplicarPasoEjemplo = (pasoIdStr) => {
    setSelectedPasoEjemplo(pasoIdStr);
    const paso = pasosEjemplo.find((p) => String(p.id) === String(pasoIdStr));
    if (!paso) return;

    if (Array.isArray(paso.headers) && paso.headers.length > 0) {
      const hObj = {};
      paso.headers.forEach((h) => {
        if (h?.key) hObj[h.key] = h.value ?? "";
      });
      if (Object.keys(hObj).length > 0) {
        setHeaders(JSON.stringify(hObj, null, 2));
      }
    }

    if (paso.body_raw && paso.body_raw.trim()) {
      try {
        setBody(JSON.stringify(JSON.parse(paso.body_raw), null, 2));
      } catch {
        setBody(paso.body_raw);
      }
    }
  };

  const enviar = async () => {
    let parsedHeaders = {};
    let parsedBody = {};

    try {
      if (headers && headers.trim()) {
        parsedHeaders = JSON.parse(headers);
      }
    } catch {
      alert("Error en el formato de Headers: debe ser un JSON válido.");
      return;
    }

    try {
      if (["POST", "PUT", "PATCH"].includes(metodo) && body && body.trim()) {
        parsedBody = JSON.parse(body);
      }
    } catch {
      alert("Error en el formato de Body: debe ser un JSON válido.");
      return;
    }

    setLoading(true);
    setResponse(null);

    try {
      const res = await axios.post("/apis/test", {
        metodo,
        base_url: baseUrl,
        endpoint,
        headers: parsedHeaders,
        body: parsedBody,
        allow_redirects: allowRedirects,
      });

      setResponse(res.data);
    } catch (err) {
      setResponse({
        ok: false,
        status_code: err.response?.status || 0,
        body: err.response?.data || err.message || "Error al conectar con la API",
        headers: err.response?.headers || {},
        elapsed_ms: 0,
      });
    } finally {
      setLoading(false);
    }
  };

  const getMetodoColor = (m) => {
    switch (m) {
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

  const getStatusColor = (status) => {
    if (status >= 200 && status < 300) return "success";
    if (status >= 300 && status < 400) return "info";
    if (status >= 400 && status < 500) return "warning";
    return "error";
  };

  return (
    <Box sx={{ p: { xs: 2, md: 3 }, width: "100%", maxWidth: "100%", minWidth: 0, boxSizing: "border-box" }}>
      {/* Encabezado y Navegación */}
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
            onClick={() => (apiId ? navigate(`/apis/${apiId}`) : navigate("/apis"))}
            sx={{ textTransform: "none", borderRadius: 2 }}
          >
            {apiId ? "Volver a la API" : "Volver a APIs"}
          </Button>

          <Box>
            <Stack direction="row" spacing={1.5} alignItems="center">
              <Typography variant="h5" fontWeight={700}>
                Tester y Consola de APIs
              </Typography>
              {apiInfo && (
                <Chip
                  label={apiInfo.nombre}
                  color="primary"
                  variant="outlined"
                  size="small"
                  sx={{ fontWeight: 600 }}
                />
              )}
            </Stack>
            <Typography variant="body2" color="text.secondary">
              Ejecutá y validá llamadas HTTP en tiempo real con soporte completo para modo oscuro
            </Typography>
          </Box>
        </Stack>

        {loadingApi && <CircularProgress size={24} />}
      </Stack>

      {/* Barra de Solicitud (Request Bar) */}
      <Paper elevation={3} sx={{ p: 2.5, mb: 3, borderRadius: 3, maxWidth: "100%", overflow: "hidden" }}>
        <Stack
          direction={{ xs: "column", sm: "row" }}
          justifyContent="space-between"
          alignItems={{ xs: "flex-start", sm: "center" }}
          spacing={1.5}
          sx={{ mb: 2 }}
        >
          <Tooltip title="Desactivado por defecto para detectar redirecciones HTTP 301/302 (ej. rechazo de login) en vez de seguirlas automáticamente hasta un 200 HTML">
            <FormControlLabel
              control={
                <Switch
                  size="small"
                  checked={allowRedirects}
                  onChange={(e) => setAllowRedirects(e.target.checked)}
                />
              }
              label={
                <Typography variant="body2" fontWeight={600}>
                  Seguir redirecciones (301/302)
                </Typography>
              }
            />
          </Tooltip>

          {pasosEjemplo.length > 0 && (
            <FormControl size="small" sx={{ minWidth: 280 }}>
              <InputLabel id="paso-ejemplo-label">Precargar Headers/Body desde Paso</InputLabel>
              <Select
                labelId="paso-ejemplo-label"
                label="Precargar Headers/Body desde Paso"
                value={selectedPasoEjemplo}
                onChange={(e) => aplicarPasoEjemplo(e.target.value)}
              >
                <MenuItem value="">
                  <em>-- Seleccionar paso vinculado --</em>
                </MenuItem>
                {pasosEjemplo.map((p) => (
                  <MenuItem key={p.id} value={String(p.id)}>
                    Paso #{p.id} · {p.nombre}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          )}
        </Stack>

        <Grid container spacing={2} alignItems="center">
          <Grid size={{ xs: 12, sm: 3, md: 2 }} sx={{ minWidth: 0 }}>
            <FormControl fullWidth size="small">
              <InputLabel id="metodo-label">Método</InputLabel>
              <Select
                labelId="metodo-label"
                value={metodo}
                label="Método"
                onChange={(e) => setMetodo(e.target.value)}
                sx={{
                  fontWeight: 700,
                  color: `${getMetodoColor(metodo)}.main`,
                }}
              >
                {METODOS.map((m) => (
                  <MenuItem key={m} value={m} sx={{ fontWeight: 600 }}>
                    <Chip
                      label={m}
                      size="small"
                      color={getMetodoColor(m)}
                      sx={{ mr: 1, height: 20, fontSize: "0.75rem", fontWeight: 700 }}
                    />
                    {m}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          <Grid size={{ xs: 12, sm: 5, md: 5 }} sx={{ minWidth: 0 }}>
            <TextField
              fullWidth
              size="small"
              label="Base URL"
              placeholder="https://api.ejemplo.gob.ar"
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <HttpIcon fontSize="small" color="action" />
                  </InputAdornment>
                ),
              }}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 4, md: 3.5 }} sx={{ minWidth: 0 }}>
            <TextField
              fullWidth
              size="small"
              label="Endpoint"
              placeholder="/api/v1/recurso"
              value={endpoint}
              onChange={(e) => setEndpoint(e.target.value)}
            />
          </Grid>

          <Grid size={{ xs: 12, md: 1.5 }} sx={{ minWidth: 0 }}>
            <Button
              fullWidth
              variant="contained"
              color="primary"
              size="medium"
              startIcon={loading ? <CircularProgress size={18} color="inherit" /> : <SendIcon />}
              onClick={enviar}
              disabled={loading || !endpoint}
              sx={{
                height: 40,
                textTransform: "none",
                fontWeight: 700,
                borderRadius: 2,
              }}
            >
              {loading ? "Enviando..." : "Enviar"}
            </Button>
          </Grid>
        </Grid>
      </Paper>

      {/* Editores de Headers y Body */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        {/* Headers */}
        <Grid size={{ xs: 12, md: 6 }} sx={{ minWidth: 0 }}>
          <Card elevation={2} sx={{ borderRadius: 3, height: "100%", maxWidth: "100%" }}>
            <CardContent sx={{ pb: 1.5 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1.5}>
                <Typography variant="subtitle1" fontWeight={700}>
                  Headers (JSON)
                </Typography>
                <Tooltip title="Formatear JSON">
                  <IconButton size="small" onClick={() => formatearJson("headers")}>
                    <AutoFixHighIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              </Stack>

              <TextField
                fullWidth
                multiline
                minRows={6}
                maxRows={12}
                value={headers}
                onChange={(e) => setHeaders(e.target.value)}
                placeholder='{\n  "Authorization": "Bearer token"\n}'
                slotProps={{
                  input: {
                    sx: {
                      fontFamily: "Consolas, Menlo, Monaco, monospace",
                      fontSize: "0.85rem",
                    },
                  },
                }}
              />
            </CardContent>
          </Card>
        </Grid>

        {/* Body */}
        <Grid size={{ xs: 12, md: 6 }} sx={{ minWidth: 0 }}>
          <Card elevation={2} sx={{ borderRadius: 3, height: "100%", maxWidth: "100%" }}>
            <CardContent sx={{ pb: 1.5 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1.5}>
                <Typography variant="subtitle1" fontWeight={700}>
                  Body / Payload (JSON)
                </Typography>
                <Tooltip title="Formatear JSON">
                  <IconButton size="small" onClick={() => formatearJson("body")}>
                    <AutoFixHighIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              </Stack>

              <TextField
                fullWidth
                multiline
                minRows={6}
                maxRows={12}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder='{\n  "clave": "valor"\n}'
                disabled={["GET", "DELETE"].includes(metodo)}
                helperText={["GET", "DELETE"].includes(metodo) ? "El método " + metodo + " generalmente no incluye cuerpo." : ""}
                slotProps={{
                  input: {
                    sx: {
                      fontFamily: "Consolas, Menlo, Monaco, monospace",
                      fontSize: "0.85rem",
                    },
                  },
                }}
              />
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Panel de Respuesta */}
      {response && (
        <Card elevation={3} sx={{ borderRadius: 3, overflow: "hidden", maxWidth: "100%" }}>
          {/* Header de la Respuesta */}
          <Box
            sx={{
              p: 2,
              bgcolor: (theme) =>
                theme.palette.mode === "dark" ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.02)",
              borderBottom: "1px solid",
              borderColor: "divider",
            }}
          >
            <Stack
              direction={{ xs: "column", sm: "row" }}
              justifyContent="space-between"
              alignItems={{ xs: "flex-start", sm: "center" }}
              spacing={2}
            >
              <Stack direction="row" spacing={1.5} alignItems="center">
                <Typography variant="h6" fontWeight={700}>
                  Respuesta del Servidor
                </Typography>

                <Chip
                  icon={response.ok ? <CheckCircleIcon /> : <ErrorIcon />}
                  label={`HTTP ${response.status_code || "Error"}`}
                  color={getStatusColor(response.status_code)}
                  sx={{ fontWeight: 700 }}
                />

                <Chip
                  icon={<SpeedIcon />}
                  label={`${response.elapsed_ms || 0} ms`}
                  variant="outlined"
                  size="small"
                />

                {response.redirected && (
                  <Chip
                    label={`Redirigido (${response.redirect_chain?.map((r) => r.status_code).join(" → ")} → ${response.status_code})`}
                    color="warning"
                    size="small"
                    sx={{ fontWeight: 700 }}
                  />
                )}
              </Stack>

              <Stack direction="row" spacing={1}>
                <Button
                  size="small"
                  variant="outlined"
                  startIcon={<ContentCopyIcon />}
                  onClick={() =>
                    copiarRespuesta(
                      typeof response.body === "object"
                        ? JSON.stringify(response.body, null, 2)
                        : String(response.body)
                    )
                  }
                  sx={{ textTransform: "none", borderRadius: 2 }}
                >
                  {copied ? "¡Copiado!" : "Copiar Body"}
                </Button>
              </Stack>
            </Stack>

            {response.redirected && (
              <Alert severity="warning" sx={{ mt: 1.5 }}>
                <strong>Atención — Respuesta redirigida:</strong> El servidor devolvió{" "}
                {response.redirect_chain?.map((r) => `HTTP ${r.status_code} (${r.location || r.url})`).join(" → ")}{" "}
                y terminó en <code>{response.final_url}</code> (HTTP {response.status_code}). Desactivá <em>«Seguir redirecciones»</em> para ver la respuesta original sin redirigir.
              </Alert>
            )}

            {!response.redirected && response.status_code >= 300 && response.status_code < 400 && (
              <Alert severity="info" sx={{ mt: 1.5 }}>
                <strong>Redirección detectada (HTTP {response.status_code}):</strong> El servidor intentó redirigir a{" "}
                <code>{response.headers?.Location || response.headers?.location || "otra URL"}</code>. Esto suele indicar credenciales faltantes, falta de token CSRF o sesión no autenticada.
              </Alert>
            )}
          </Box>

          {/* Pestañas para Response */}
          <Box sx={{ borderBottom: 1, borderColor: "divider", px: 2, maxWidth: "100%" }}>
            <Tabs
              value={activeTab}
              onChange={(e, val) => setActiveTab(val)}
              indicatorColor="primary"
              textColor="primary"
              variant="scrollable"
              scrollButtons="auto"
            >
              <Tab label="Cuerpo (Body)" icon={<CodeIcon />} iconPosition="start" />
              <Tab label="Headers de Respuesta" />
              <Tab label="Detalle Completo" />
            </Tabs>
          </Box>

          <CardContent sx={{ p: 2.5, maxWidth: "100%", overflowX: "hidden" }}>
            {/* Pestaña Body */}
            {activeTab === 0 && (
              <Box
                component="pre"
                sx={{
                  m: 0,
                  p: 2,
                  borderRadius: 2,
                  bgcolor: (theme) =>
                    theme.palette.mode === "dark" ? "background.default" : "grey.50",
                  border: "1px solid",
                  borderColor: "divider",
                  color: "text.primary",
                  fontFamily: "Consolas, Menlo, Monaco, monospace",
                  fontSize: "0.85rem",
                  maxHeight: "500px",
                  maxWidth: "100%",
                  overflow: "auto",
                  whiteSpace: "pre-wrap",
                  wordBreak: "break-word",
                  overflowWrap: "anywhere",
                  boxSizing: "border-box",
                  lineHeight: 1.5,
                }}
              >
                {typeof response.body === "object"
                  ? JSON.stringify(response.body, null, 2)
                  : String(response.body || "Sin cuerpo de respuesta")}
              </Box>
            )}

            {/* Pestaña Headers */}
            {activeTab === 1 && (
              <Box
                component="pre"
                sx={{
                  m: 0,
                  p: 2,
                  borderRadius: 2,
                  bgcolor: (theme) =>
                    theme.palette.mode === "dark" ? "background.default" : "grey.50",
                  border: "1px solid",
                  borderColor: "divider",
                  color: "text.primary",
                  fontFamily: "Consolas, Menlo, Monaco, monospace",
                  fontSize: "0.85rem",
                  maxHeight: "500px",
                  maxWidth: "100%",
                  overflow: "auto",
                  whiteSpace: "pre-wrap",
                  wordBreak: "break-word",
                  overflowWrap: "anywhere",
                  boxSizing: "border-box",
                }}
              >
                {JSON.stringify(response.headers || {}, null, 2)}
              </Box>
            )}

            {/* Pestaña Detalle Completo */}
            {activeTab === 2 && (
              <Box
                component="pre"
                sx={{
                  m: 0,
                  p: 2,
                  borderRadius: 2,
                  bgcolor: (theme) =>
                    theme.palette.mode === "dark" ? "background.default" : "grey.50",
                  border: "1px solid",
                  borderColor: "divider",
                  color: "text.primary",
                  fontFamily: "Consolas, Menlo, Monaco, monospace",
                  fontSize: "0.85rem",
                  maxHeight: "500px",
                  maxWidth: "100%",
                  overflow: "auto",
                  whiteSpace: "pre-wrap",
                  wordBreak: "break-word",
                  overflowWrap: "anywhere",
                  boxSizing: "border-box",
                }}
              >
                {JSON.stringify(response, null, 2)}
              </Box>
            )}
          </CardContent>
        </Card>
      )}
    </Box>
  );
}
