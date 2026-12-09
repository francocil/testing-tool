import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  IconButton,
  MenuItem,
  Paper,
  Stack,
  Tab,
  Tabs,
  TextField,
  Tooltip,
  Typography,
  useTheme,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import TerminalIcon from "@mui/icons-material/Terminal";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import CheckIcon from "@mui/icons-material/Check";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";

import axiosClient from "../../api/axiosClient";
import usePermission from "/src/hooks/usePermission";
import HelpGuideModal from "../HelpGuideModal";
import {
  buildCurlCommand,
  copyTextToClipboard,
  parseRequestJson,
  splitUrlForApiTest,
} from "../../utils/curlBuilder";

const AYUDA_CONSOLA_API = {
  title: "Consola de Reproducción API y Exportación cURL",
  subtitle: "Re-ejecutá peticiones fallidas en vivo o copialas como cURL para Postman/Terminal",
  icon: <TerminalIcon color="primary" fontSize="large" />,
  data: {
    significado:
      "Esta consola técnica precarga exactamente la petición HTTP que ejecutó el motor de pruebas (método, URL final con variables resueltas, headers y body JSON) para que el desarrollador o tester pueda reproducir y depurar el fallo en segundos sin salir de la herramienta.",
    uso: [
      "1. COPIAR cURL: Presioná 'Copiar cURL' para llevarte el comando completo y pegarlo en tu terminal o importarlo directo en Postman (Import → Paste Raw Text).",
      "2. EDITAR Y RE-EJECUTAR: Modificá el método, la URL, los Headers o el Body JSON y presioná 'Re-ejecutar Request' para probar tu corrección en vivo.",
      "3. INSPECCIONAR RESPUESTA: Al ejecutar, se muestra el código HTTP (Status), el tiempo de respuesta en milisegundos, los Response Headers y el Body formateado.",
      "4. PERMISO REQUERIDO: La ejecución en vivo pasa por el proxy del backend (evitando bloqueos de CORS) y requiere el permiso 'api_probar' (incluido en Desarrollador, Tester y Administrador)."
    ],
    donde: [
      "Depuración rápida de fallos de endpoints REST detectados en una ejecución.",
      "Validación inmediata tras corregir un bug en el backend antes de re-correr todo el caso de prueba."
    ],
    ejemplos: [
      {
        titulo: "Reproducir en Postman",
        categoria: "cURL",
        valor: "Copiar cURL → Postman → Import",
        desc: "Reconstruye exactamente los mismos headers, tokens y payload JSON que fallaron en QA."
      }
    ]
  }
};

export default function RequestConsoleModal({
  open,
  requestJson,
  pasoNombre = "",
  onClose,
}) {
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";
  const { can } = usePermission();
  const puedeProbar = can("api_probar");

  const [method, setMethod] = useState("GET");
  const [url, setUrl] = useState("");
  const [headersText, setHeadersText] = useState("{}");
  const [bodyText, setBodyText] = useState("");
  const [reqTab, setReqTab] = useState(0); // 0: Body, 1: Headers, 2: cURL
  const [copied, setCopied] = useState(false);

  const [running, setRunning] = useState(false);
  const [runError, setRunError] = useState("");
  const [response, setResponse] = useState(null);
  const [openHelp, setOpenHelp] = useState(false);

  useEffect(() => {
    if (!open) return;
    const parsed = parseRequestJson(requestJson);
    setMethod(parsed?.method || "GET");
    setUrl(parsed?.url || "");
    setHeadersText(
      parsed?.headers && Object.keys(parsed.headers).length > 0
        ? JSON.stringify(parsed.headers, null, 2)
        : "{}"
    );
    if (parsed?.body !== null && parsed?.body !== undefined && parsed?.body !== "") {
      setBodyText(
        typeof parsed.body === "string"
          ? parsed.body
          : JSON.stringify(parsed.body, null, 2)
      );
    } else {
      setBodyText("");
    }
    setResponse(null);
    setRunError("");
    setCopied(false);
    setReqTab(0);
  }, [open, requestJson]);

  const curlLive = useMemo(() => {
    let parsedHeaders = {};
    try {
      parsedHeaders = headersText.trim() ? JSON.parse(headersText) : {};
    } catch {
      parsedHeaders = {};
    }
    let parsedBody = bodyText;
    try {
      parsedBody = bodyText.trim() ? JSON.parse(bodyText) : null;
    } catch {
      parsedBody = bodyText;
    }
    return buildCurlCommand({
      method,
      url,
      headers: parsedHeaders,
      body: parsedBody,
    });
  }, [method, url, headersText, bodyText]);

  const handleCopyCurl = async () => {
    const ok = await copyTextToClipboard(curlLive);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleExecute = async () => {
    if (!puedeProbar) return;
    setRunError("");
    setResponse(null);

    if (!url.trim()) {
      setRunError("La URL es obligatoria.");
      return;
    }

    let parsedHeaders = {};
    if (headersText.trim()) {
      try {
        parsedHeaders = JSON.parse(headersText);
      } catch {
        setRunError("Headers no tiene formato JSON válido.");
        return;
      }
    }

    let parsedBody = null;
    if (bodyText.trim()) {
      try {
        parsedBody = JSON.parse(bodyText);
      } catch {
        setRunError("Body JSON no tiene formato JSON válido.");
        return;
      }
    }

    const { base_url, endpoint } = splitUrlForApiTest(url.trim());

    try {
      setRunning(true);
      const res = await axiosClient.post("/apis/test", {
        metodo: method,
        base_url,
        endpoint,
        headers: parsedHeaders,
        body: parsedBody,
        timeout: 15,
      });
      setResponse(res.data);
    } catch (err) {
      setRunError(
        err.response?.data?.detail || "Error al ejecutar la petición desde la consola."
      );
    } finally {
      setRunning(false);
    }
  };

  return (
    <>
      <Dialog open={open} onClose={() => !running && onClose()} maxWidth="lg" fullWidth>
        <DialogTitle sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Stack direction="row" spacing={1} alignItems="center">
            <TerminalIcon color="primary" />
            <Box>
              <Typography variant="h6" fontWeight={700}>
                Consola de Reproducción API
              </Typography>
              {pasoNombre && (
                <Typography variant="caption" color="text.secondary">
                  Paso: {pasoNombre}
                </Typography>
              )}
            </Box>
          </Stack>
          <Stack direction="row" spacing={1} alignItems="center">
            <Tooltip title="Ayuda: Consola API y cURL">
              <IconButton
                size="small"
                color="info"
                onClick={() => setOpenHelp(true)}
                sx={{ bgcolor: "rgba(0,92,162,0.08)" }}
              >
                <HelpOutlineIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <IconButton size="small" disabled={running} onClick={onClose}>
              <CloseIcon />
            </IconButton>
          </Stack>
        </DialogTitle>

        <DialogContent dividers sx={{ p: 3 }}>
          {!puedeProbar && (
            <Alert severity="warning" sx={{ mb: 2 }}>
              <strong>Modo Solo Lectura:</strong> Podés inspeccionar y copiar el cURL, pero necesitás el permiso <code>api_probar</code> para re-ejecutar la petición en vivo.
            </Alert>
          )}

          {runError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {runError}
            </Alert>
          )}

          {/* MÉTODO + URL + EJECUTAR */}
          <Grid container spacing={1.5} alignItems="center" sx={{ mb: 2 }}>
            <Grid size={{ xs: 12, sm: 2 }}>
              <TextField
                select
                fullWidth
                size="small"
                label="Método"
                value={method}
                onChange={(e) => setMethod(e.target.value)}
                disabled={running}
              >
                {["GET", "POST", "PUT", "PATCH", "DELETE"].map((m) => (
                  <MenuItem key={m} value={m}>{m}</MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, sm: 7.5 }}>
              <TextField
                fullWidth
                size="small"
                label="URL Completa"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                disabled={running}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 2.5 }}>
              <Tooltip title={!puedeProbar ? "Requiere permiso 'api_probar'" : "Re-ejecutar petición vía backend"}>
                <span>
                  <Button
                    fullWidth
                    variant="contained"
                    color="primary"
                    disabled={!puedeProbar || running || !url.trim()}
                    startIcon={running ? <CircularProgress size={16} color="inherit" /> : <PlayArrowIcon />}
                    onClick={handleExecute}
                  >
                    {running ? "Ejecutando..." : "Re-ejecutar"}
                  </Button>
                </span>
              </Tooltip>
            </Grid>
          </Grid>

          {/* PESTAÑAS REQUEST */}
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ borderBottom: 1, borderColor: "divider", mb: 1.5 }}>
            <Tabs value={reqTab} onChange={(_, v) => setReqTab(v)}>
              <Tab label="Body JSON" />
              <Tab label="Headers JSON" />
              <Tab label="Comando cURL" />
            </Tabs>
            <Button
              size="small"
              variant="outlined"
              color={copied ? "success" : "primary"}
              startIcon={copied ? <CheckIcon /> : <ContentCopyIcon />}
              onClick={handleCopyCurl}
            >
              {copied ? "¡cURL Copiado!" : "Copiar cURL"}
            </Button>
          </Stack>

          {reqTab === 0 && (
            <TextField
              fullWidth
              multiline
              minRows={5}
              maxRows={10}
              placeholder='{"clave": "valor"}'
              value={bodyText}
              onChange={(e) => setBodyText(e.target.value)}
              disabled={running}
              inputProps={{ style: { fontFamily: "monospace", fontSize: "0.82rem" } }}
            />
          )}

          {reqTab === 1 && (
            <TextField
              fullWidth
              multiline
              minRows={5}
              maxRows={10}
              placeholder='{"Content-Type": "application/json"}'
              value={headersText}
              onChange={(e) => setHeadersText(e.target.value)}
              disabled={running}
              inputProps={{ style: { fontFamily: "monospace", fontSize: "0.82rem" } }}
            />
          )}

          {reqTab === 2 && (
            <Paper
              variant="outlined"
              sx={{
                p: 2,
                bgcolor: isDark ? "#0f172a" : "#f8fafc",
                borderRadius: 2,
                overflow: "auto",
                maxHeight: 240,
              }}
            >
              <pre style={{ margin: 0, fontSize: "0.8rem", whiteSpace: "pre-wrap", wordBreak: "break-all" }}>
                {curlLive || "// Sin datos de petición"}
              </pre>
            </Paper>
          )}

          {/* PANEL DE RESPUESTA EN VIVO */}
          {response && (
            <Paper
              variant="outlined"
              sx={{
                mt: 2.5,
                p: 2,
                borderRadius: 2,
                borderColor: response.ok ? "success.main" : "error.main",
              }}
            >
              <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 1.5 }} flexWrap="wrap">
                <Typography variant="subtitle2" fontWeight={700}>
                  Respuesta en Vivo
                </Typography>
                <Chip
                  size="small"
                  color={response.ok ? "success" : "error"}
                  label={`HTTP ${response.status_code}`}
                  sx={{ fontWeight: 700 }}
                />
                <Chip
                  size="small"
                  variant="outlined"
                  color="info"
                  label={`${response.elapsed_ms} ms`}
                />
              </Stack>

              <Box
                sx={{
                  p: 1.5,
                  bgcolor: isDark ? "#121212" : "#f8fafc",
                  borderRadius: 1.5,
                  maxHeight: 260,
                  overflow: "auto",
                }}
              >
                <pre
                  style={{
                    margin: 0,
                    fontSize: "0.78rem",
                    whiteSpace: "pre-wrap",
                    wordBreak: "break-word",
                    color: isDark ? "#ce9178" : "#1e293b",
                  }}
                >
                  {typeof response.body === "string"
                    ? response.body
                    : JSON.stringify(response.body, null, 2)}
                </pre>
              </Box>
            </Paper>
          )}
        </DialogContent>

        <DialogActions sx={{ p: 2, px: 3 }}>
          <Button onClick={onClose} disabled={running}>
            Cerrar
          </Button>
        </DialogActions>
      </Dialog>

      <HelpGuideModal
        open={openHelp}
        onClose={() => setOpenHelp(false)}
        title={AYUDA_CONSOLA_API.title}
        subtitle={AYUDA_CONSOLA_API.subtitle}
        icon={AYUDA_CONSOLA_API.icon}
        data={AYUDA_CONSOLA_API.data}
      />
    </>
  );
}
