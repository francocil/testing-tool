// ============================================================
// PasoEjecucionDetail.jsx
// Vista institucional del resultado de un paso ejecutado
// ============================================================

import { useEffect, useState } from "react";
import {
  Box,
  Button,
  Typography,
  Paper,
  Divider,
  Stack,
  Chip,
  IconButton,
  Tooltip,
  useTheme,
} from "@mui/material";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import CheckIcon from "@mui/icons-material/Check";
import TerminalIcon from "@mui/icons-material/Terminal";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";
import { useParams } from "react-router-dom";
import axios from "../../api/axiosClient";
import HelpGuideModal from "../../components/HelpGuideModal";
import RequestConsoleModal from "../../components/common/RequestConsoleModal";
import {
  buildCurlCommand,
  copyTextToClipboard,
  hasNetworkRequest,
} from "../../utils/curlBuilder";

const AYUDA_PASO_EJECUCION = {
  title: "Guía de Inspección Individual de Paso Ejecutado",
  subtitle: "Revisión de evidencias, Request/Response HTTP, exportación cURL y consola en vivo",
  icon: <TerminalIcon color="primary" fontSize="large" />,
  data: {
    significado:
      "Esta pantalla muestra el detalle completo de la ejecución de un paso puntual: su estado final, evidencias visuales/observaciones manuales, la petición HTTP exacta enviada, la respuesta recibida y el resultado de las validaciones (Asserts).",
    uso: [
      "1. OBSERVACIÓN Y CAPTURAS: Si fue un paso manual, muestra la observación escrita por el tester y las capturas de pantalla adjuntas (incluidas las anotaciones visuales).",
      "2. COPIAR cURL: En pasos API, presioná 'Copiar cURL' junto a Request Enviado para copiar la llamada exacta lista para terminal o Postman.",
      "3. ABRIR CONSOLA: Abre la Consola de Reproducción API precargada con el método, URL, headers y body de este paso para modificarlos y re-ejecutar en vivo sin salir de la herramienta (requiere permiso 'api_probar')."
    ],
    donde: [
      "Diagnóstico forense de un paso puntual que falló durante una corrida.",
      "Verificación rápida del desarrollador luego de aplicar un fix en el endpoint."
    ],
    ejemplos: [
      {
        titulo: "Depurar endpoint fallido",
        categoria: "CONSOLA API",
        valor: "Request Enviado → Abrir Consola → Re-ejecutar",
        desc: "Permite validar en el acto si el servidor ya devuelve HTTP 200 antes de relanzar todo el caso de prueba."
      }
    ]
  }
};

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:8000/api/v1"
).replace(/\/api\/v1\/?$/, "");

export default function PasoEjecucionDetail() {
  const { ejecucionId, pasoId } = useParams();
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";
  const [ejecPaso, setEjecPaso] = useState(null);
  const [paso, setPaso] = useState(null);
  const [requestInfo, setRequestInfo] = useState(null);
  const [responseInfo, setResponseInfo] = useState(null);
  const [asserts, setAsserts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openHelpGuide, setOpenHelpGuide] = useState(false);
  const [consoleModalOpen, setConsoleModalOpen] = useState(false);
  const [curlCopied, setCurlCopied] = useState(false);

  // ------------------------------------------------------------
  // Cargar datos del paso ejecutado
  // ------------------------------------------------------------
  useEffect(() => {
    const loadData = async () => {
      try {
        // 1) Obtener EjecucionPaso
        const res = await axios.get(
          `/ejecuciones/${ejecucionId}/pasos/${pasoId}`
        );
        setEjecPaso(res.data);

        // 2) Obtener Paso original
        const resPaso = await axios.get(`/pasos/${pasoId}`);
        setPaso(resPaso.data);

        // 3) Parsear request/response si es JSON
        if (res.data.valor_obtenido) {
          try {
            const parsed = JSON.parse(res.data.valor_obtenido);
            setRequestInfo(parsed.request || null);
            setResponseInfo(parsed.response || null);
          } catch {
            // valor_obtenido no es JSON válido (ej. comentario/evidencia de paso manual)
          }
        }

        // 4) Obtener asserts del paso
        const resAsserts = await axios.get(`/paso-assert/by-paso/${pasoId}`);
        setAsserts(resAsserts.data);
      } catch (err) {
        console.error("Error cargando ejecución del paso", err);
      }
      setLoading(false);
    };

    loadData();
  }, [ejecucionId, pasoId]);

  if (loading) return <Typography sx={{ p: 3 }}>Cargando...</Typography>;
  if (!ejecPaso) return <Typography sx={{ p: 3 }}>No se encontró la ejecución del paso.</Typography>;

  return (
    <Box p={3}>
      <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 2 }}>
        <Typography variant="h5" sx={{ fontWeight: 700 }}>
          Resultado del Paso {paso?.orden ?? ""}
        </Typography>
        <Tooltip title="Guía y Ayuda: Inspección de Paso, cURL y Consola API">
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

      {/* INFORMACIÓN GENERAL */}
      <Paper sx={{ p: 3, mb: 3, borderRadius: 3 }}>
        <Typography variant="h6" fontWeight={700}>Información General</Typography>
        <Divider sx={{ my: 1.5 }} />
        <Typography><strong>Resultado:</strong> {ejecPaso.tipo_resultado || ejecPaso.resultado || "—"}</Typography>
        <Typography><strong>Fecha:</strong> {ejecPaso.fecha ? new Date(ejecPaso.fecha).toLocaleString() : "—"}</Typography>
        <Chip
          label={(ejecPaso.tipo_resultado || ejecPaso.resultado || "PENDIENTE").toUpperCase()}
          color={(ejecPaso.tipo_resultado || "").includes("ok") ? "success" : "error"}
          sx={{ mt: 1.5 }}
        />
      </Paper>

      {/* OBSERVACIÓN / EVIDENCIA REGISTRADA */}
      {(ejecPaso.valor_obtenido && !ejecPaso.valor_obtenido.startsWith("{")) ||
      (Array.isArray(ejecPaso.evidencias) && ejecPaso.evidencias.length > 0) ? (
        <Paper
          elevation={3}
          sx={{
            p: 3,
            mb: 3,
            borderRadius: 3,
            bgcolor: isDark ? "rgba(132, 207, 237, 0.08)" : "rgba(0, 92, 162, 0.05)",
            border: isDark ? "1px solid rgba(132, 207, 237, 0.2)" : "1px solid rgba(0, 92, 162, 0.15)",
          }}
        >
          <Typography variant="h6" fontWeight={700} color="primary" sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1 }}>
            💬 Observación / Evidencia Registrada
          </Typography>

          <Divider sx={{ my: 1.5 }} />

          {ejecPaso.valor_obtenido && !ejecPaso.valor_obtenido.startsWith("{") && (
            <Typography variant="body1" sx={{ whiteSpace: "pre-wrap", wordBreak: "break-word", lineHeight: 1.6 }}>
              {ejecPaso.valor_obtenido}
            </Typography>
          )}

          {Array.isArray(ejecPaso.evidencias) && ejecPaso.evidencias.length > 0 && (
            <Box sx={{ mt: 2 }}>
              <Typography variant="subtitle2" fontWeight={700} color="primary" mb={1}>
                📸 Capturas y Evidencias Físicas ({ejecPaso.evidencias.length})
              </Typography>
              <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap>
                {ejecPaso.evidencias.map((ev) => {
                  const archivoPath = ev?.archivo_path || "";
                  if (!archivoPath) return null;
                  const pathNorm = archivoPath.replace(/\\/g, "/").replace(/^\/+/, "");
                  const fullUrl = `${API_BASE_URL}/${pathNorm}`;
                  return (
                    <Box
                      key={ev.id || pathNorm}
                      component="img"
                      src={fullUrl}
                      alt={ev.nombre_original || "Evidencia"}
                      sx={{
                        maxWidth: 240,
                        maxHeight: 160,
                        borderRadius: 2,
                        objectFit: "cover",
                        border: "1px solid rgba(0,92,162,0.25)",
                      }}
                    />
                  );
                })}
              </Stack>
            </Box>
          )}
        </Paper>
      ) : null}

      {/* REQUEST ENVIADO */}
      {requestInfo && (
        <Paper sx={{ p: 3, mb: 3, borderRadius: 3 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1}>
            <Typography variant="h6" fontWeight={700}>Request Enviado</Typography>
            {hasNetworkRequest(requestInfo) && (
              <Stack direction="row" spacing={1}>
                <Tooltip title="Copiar petición como comando cURL para Terminal o Postman">
                  <Button
                    size="small"
                    variant="outlined"
                    color={curlCopied ? "success" : "primary"}
                    startIcon={curlCopied ? <CheckIcon fontSize="small" /> : <ContentCopyIcon fontSize="small" />}
                    onClick={async () => {
                      const ok = await copyTextToClipboard(buildCurlCommand(requestInfo));
                      if (ok) {
                        setCurlCopied(true);
                        setTimeout(() => setCurlCopied(false), 2000);
                      }
                    }}
                  >
                    {curlCopied ? "¡Copiado!" : "Copiar cURL"}
                  </Button>
                </Tooltip>
                <Tooltip title="Abrir Consola API precargada para editar y re-ejecutar este request">
                  <Button
                    size="small"
                    variant="contained"
                    color="primary"
                    startIcon={<TerminalIcon fontSize="small" />}
                    onClick={() => setConsoleModalOpen(true)}
                  >
                    Abrir Consola
                  </Button>
                </Tooltip>
              </Stack>
            )}
          </Stack>
          <Divider sx={{ my: 1.5 }} />
          <Typography><strong>Método:</strong> {requestInfo.method}</Typography>
          <Typography><strong>URL:</strong> {requestInfo.url}</Typography>
          <Typography sx={{ mt: 1 }}><strong>Headers:</strong></Typography>
          <pre style={{ background: "#1e1e1e", color: "#9cdcfe", padding: 12, borderRadius: 8, overflow: "auto" }}>
            {JSON.stringify(requestInfo.headers, null, 2)}
          </pre>
          <Typography sx={{ mt: 1 }}><strong>Query:</strong></Typography>
          <pre style={{ background: "#1e1e1e", color: "#9cdcfe", padding: 12, borderRadius: 8, overflow: "auto" }}>
            {JSON.stringify(requestInfo.query, null, 2)}
          </pre>
          <Typography sx={{ mt: 1 }}><strong>Body:</strong></Typography>
          <pre style={{ background: "#1e1e1e", color: "#9cdcfe", padding: 12, borderRadius: 8, overflow: "auto" }}>
            {JSON.stringify(requestInfo.payload, null, 2)}
          </pre>
        </Paper>
      )}

      {/* RESPONSE RECIBIDO */}
      {responseInfo && (
        <Paper sx={{ p: 3, mb: 3, borderRadius: 3 }}>
          <Typography variant="h6" fontWeight={700}>Response Recibido</Typography>
          <Divider sx={{ my: 1.5 }} />
          <Typography><strong>Status:</strong> {responseInfo.status_code}</Typography>
          <Typography sx={{ mt: 1 }}><strong>Headers:</strong></Typography>
          <pre style={{ background: "#1e1e1e", color: "#ce9178", padding: 12, borderRadius: 8, overflow: "auto" }}>
            {JSON.stringify(responseInfo.headers, null, 2)}
          </pre>
          <Typography sx={{ mt: 1 }}><strong>Body:</strong></Typography>
          <pre style={{ background: "#1e1e1e", color: "#ce9178", padding: 12, borderRadius: 8, overflow: "auto" }}>
            {responseInfo.body}
          </pre>
        </Paper>
      )}

      {/* ASSERTS EJECUTADOS */}
      <Paper sx={{ p: 3, mb: 3, borderRadius: 3 }}>
        <Typography variant="h6" fontWeight={700}>Asserts Ejecutados</Typography>
        <Divider sx={{ my: 1.5 }} />
        {asserts.length === 0 ? (
          <Typography variant="body2" color="text.secondary">No hay asserts definidos.</Typography>
        ) : (
          asserts.map((a) => {
            const fallo =
              ejecPaso.valor_obtenido &&
              ejecPaso.valor_obtenido.includes(a.mensaje_error);
            return (
              <Paper
                key={a.id}
                sx={{
                  p: 2,
                  mb: 1.5,
                  borderRadius: 2,
                  borderLeft: `4px solid ${fallo ? "#d32f2f" : "#2e7d32"}`,
                }}
              >
                <Typography><strong>{a.tipo}</strong> — {a.expresion}</Typography>
                <Typography>{a.operador} {a.valor_esperado}</Typography>
                <Chip
                  label={fallo ? "ERROR" : "OK"}
                  color={fallo ? "error" : "success"}
                  size="small"
                  sx={{ mt: 1 }}
                />
                {fallo && (
                  <Typography sx={{ mt: 1, color: "error.main" }}>
                    {a.mensaje_error}
                  </Typography>
                )}
              </Paper>
            );
          })
        )}
      </Paper>

      <RequestConsoleModal
        open={consoleModalOpen}
        requestJson={requestInfo}
        pasoNombre={paso?.nombre || `Paso #${paso?.orden ?? ""}`}
        onClose={() => setConsoleModalOpen(false)}
      />

      <HelpGuideModal
        open={openHelpGuide}
        onClose={() => setOpenHelpGuide(false)}
        title={AYUDA_PASO_EJECUCION.title}
        subtitle={AYUDA_PASO_EJECUCION.subtitle}
        icon={AYUDA_PASO_EJECUCION.icon}
        data={AYUDA_PASO_EJECUCION.data}
      />
    </Box>
  );
}
