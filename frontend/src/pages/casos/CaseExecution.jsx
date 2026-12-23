import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Grid,
  IconButton,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Radio,
  RadioGroup,
  FormControlLabel,
  Tooltip,
  Typography,
  useTheme
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import SkipNextIcon from "@mui/icons-material/SkipNext";
import RefreshIcon from "@mui/icons-material/Refresh";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import FlagIcon from "@mui/icons-material/Flag";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import ErrorIcon from "@mui/icons-material/Error";
import CloseIcon from "@mui/icons-material/Close";
import DescriptionIcon from "@mui/icons-material/Description";
import AttachFileIcon from "@mui/icons-material/AttachFile";
import ContentPasteIcon from "@mui/icons-material/ContentPaste";
import TaskAltIcon from "@mui/icons-material/TaskAlt";
import EditIcon from "@mui/icons-material/Edit";
import TerminalIcon from "@mui/icons-material/Terminal";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import CheckIcon from "@mui/icons-material/Check";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";
import { useNavigate, useParams } from "react-router-dom";

import {
  crearEjecucion,
  getEjecucion,
  getEjecucionPasos,
  ejecutarEjecucion,
  ejecutarSiguientePaso,
  registrarPasoManual,
  subirEvidenciaPaso,
  resolverEjecucion
} from "../../api/ejecuciones";
import usePermission from "/src/hooks/usePermission";
import HelpGuideModal from "../../components/HelpGuideModal";
import ImageAnnotatorModal from "../../components/common/ImageAnnotatorModal";
import RequestConsoleModal from "../../components/common/RequestConsoleModal";
import {
  buildCurlCommand,
  copyTextToClipboard,
  hasNetworkRequest,
} from "../../utils/curlBuilder";

const AYUDA_EJECUCION_CASO = {
  title: "Guía de Ejecución de Caso de Prueba e Inspección Técnica",
  subtitle: "Ejecución automática/manual, anotación de capturas, consola API (cURL) y resolución por desarrollador",
  icon: <PlayArrowIcon color="primary" fontSize="large" />,
  data: {
    significado:
      "Esta pantalla controla la ejecución en vivo e inspección técnica de un Caso de Prueba. Permite correr pasos automáticos y manuales, adjuntar y anotar capturas de pantalla, reproducir llamadas API en consola y coordinar la resolución entre QA y Desarrollo.",
    uso: [
      "1. CONTROLES DEL MOTOR: Usá 'Ejecutar Completo' para correr todos los pasos secuenciales, 'Paso a Paso' para avanzar uno por uno, o 'Nueva Ejecución' cuando la corrida ya finalizó.",
      "2. EVIDENCIA EN PASOS MANUALES + ANOTADOR: Al marcar un paso manual como EXITOSO o FALLIDO podés seleccionar una imagen, pegarla con Ctrl+V / Win+V o arrastrarla. Una vez cargada, usá '✏️ Anotar Imagen' para dibujar recuadros, flechas o trazos rojos señalando el error exacto antes de guardar.",
      "3. COPIAR cURL Y CONSOLA API: En pasos API con datos de red, junto a 'REQUEST ENVIADO' tenés 'Copiar cURL' (listo para Postman/Terminal) y 'Abrir Consola' para editar headers/body y re-ejecutar el endpoint en vivo desde esta misma pantalla (requiere permiso 'api_probar').",
      "4. RESOLUCIÓN POR DESARROLLADOR: En ejecuciones finalizadas con fallos, los usuarios con permiso 'ejecucion_marcar_resuelto' ven el botón 'Marcar como Resuelto' dentro de Resumen de Ejecución para dejar el comentario de corrección y avisar al Tester (Listo para Re-test)."
    ],
    donde: [
      "Ejecución de QA: Para validar casos paso a paso y documentar fallas con evidencia visual anotada.",
      "Depuración de Desarrollo: Para inspeccionar el fallo, reproducir el request en la Consola API y marcar el caso como resuelto."
    ],
    ejemplos: [
      {
        titulo: "Señalar error visual sin abrir Paint",
        categoria: "EVIDENCIA",
        valor: "Win+Shift+S → Ctrl+V → Anotar Imagen",
        desc: "Pegás la captura directo en el modal, dibujás un recuadro o flecha roja sobre el campo fallido y guardás."
      },
      {
        titulo: "Reproducir fallo de API en 1 clic",
        categoria: "CONSOLA API",
        valor: "REQUEST ENVIADO → Abrir Consola / Copiar cURL",
        desc: "Te permite re-ejecutar la petición exacta con sus headers y body sin salir de la herramienta."
      }
    ]
  }
};

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:8000/api/v1"
).replace(/\/api\/v1\/?$/, "");

const ALLOWED_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];
const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024;

const getEstadoColor = (estado) => {
  if (!estado) return "default";
  const value = estado.toLowerCase();
  if (value.includes("ok")) return "success";
  if (value.includes("error") || value.includes("fallo")) return "error";
  if (value.includes("simulado")) return "info";
  return "default";
};

const prettyJson = (value) => {
  if (!value) return "";
  if (typeof value === "string") {
    try {
      return JSON.stringify(JSON.parse(value), null, 2);
    } catch {
      return value;
    }
  }
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
};

const separarEvidenciaLegacy = (valor) => {
  const texto = valor || "";
  const marcador = "[EVIDENCIA_IMAGEN]";

  if (texto.includes(marcador)) {
    const [observacion, ...resto] = texto.split(marcador);
    return {
      observacion: (observacion || "").trim(),
      imagen: resto.join(marcador).replace(/^:/, "").trim()
    };
  }

  const posicionDataImage = texto.indexOf("data:image/");
  if (posicionDataImage >= 0) {
    return {
      observacion: texto.substring(0, posicionDataImage).trim(),
      imagen: texto.substring(posicionDataImage).trim()
    };
  }

  return { observacion: texto, imagen: "" };
};

export default function CaseExecution() {
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";
  const navigate = useNavigate();
  const { id: proyectoId, moduloId, casoId, ejecucionId: idDesdeURL } = useParams();
  const { user, can } = usePermission();
  const puedeMarcarResuelto = can("ejecucion_marcar_resuelto");

  // Modal de resolución por desarrollador
  const [resolveModalOpen, setResolveModalOpen] = useState(false);
  const [resolveComentario, setResolveComentario] = useState("");
  const [resolveLoading, setResolveLoading] = useState(false);
  const [resolveError, setResolveError] = useState("");

  // Ayuda contextual, Anotador de capturas y Consola API
  const [openHelpGuide, setOpenHelpGuide] = useState(false);
  const [annotatorOpen, setAnnotatorOpen] = useState(false);
  const [consoleModalOpen, setConsoleModalOpen] = useState(false);
  const [curlCopied, setCurlCopied] = useState(false);

  const [ejecucion, setEjecucion] = useState(null);
  const [pasos, setPasos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [runningAuto, setRunningAuto] = useState(false);
  const [runningStep, setRunningStep] = useState(false);
  const [error, setError] = useState(null);
  const [selectedPaso, setSelectedPaso] = useState(null);
  const detalleTecnicoRef = useRef(null);

  const handleVerDetallePaso = (paso, event) => {
    if (event) {
      event.stopPropagation();
    }
    setSelectedPaso(paso);
    setTimeout(() => {
      if (detalleTecnicoRef.current) {
        detalleTecnicoRef.current.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }
    }, 60);
  };
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const [manualModalOpen, setManualModalOpen] = useState(false);
  const [manualPasoTarget, setManualPasoTarget] = useState(null);
  const [manualEjecucionPasoId, setManualEjecucionPasoId] = useState(null);
  const [manualEstadoTarget, setManualEstadoTarget] = useState("ok");
  const [manualEvidenciaText, setManualEvidenciaText] = useState("");
  const [manualDatoPrueba, setManualDatoPrueba] = useState("");
  const [manualResultadoEsperado, setManualResultadoEsperado] = useState("");
  const [manualPasoSiNo, setManualPasoSiNo] = useState("SI");
  const [manualFile, setManualFile] = useState(null);
  const [manualPreviewUrl, setManualPreviewUrl] = useState("");
  const [manualSubmitting, setManualSubmitting] = useState(false);

  const [evidenceModalOpen, setEvidenceModalOpen] = useState(false);
  const [evidenceModalContent, setEvidenceModalContent] = useState("");
  const [evidenceModalPasoNombre, setEvidenceModalPasoNombre] = useState("");
  const [previewImagenModalOpen, setPreviewImagenModalOpen] = useState(false);
  const [previewImagenSrc, setPreviewImagenSrc] = useState("");

  const currentEjecucionId = idDesdeURL || ejecucion?.id;

  const loadData = useCallback(async (id, preferredEjecPasoId = null) => {
    if (!id) return;
    try {
      setLoading(true);
      setError(null);
      const [ejecucionData, pasosData] = await Promise.all([
        getEjecucion(id),
        getEjecucionPasos(id)
      ]);
      setEjecucion(ejecucionData);
      const pasosArr = Array.isArray(pasosData) ? pasosData : [];
      setPasos(pasosArr);

      if (preferredEjecPasoId) {
        const encontrado = pasosArr.find((p) => p.id === preferredEjecPasoId);
        if (encontrado) {
          setSelectedPaso(encontrado);
        }
      }
    } catch (err) {
      console.error("Error al cargar ejecución:", err);
      setError(
        err.response?.data?.detail ||
          "Error al sincronizar datos de ejecución técnica."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const obtenerRutaEjecucion = useCallback(
    (ejecucionId) => {
      if (proyectoId && moduloId && casoId) {
        return `/proyectos/${proyectoId}/modulos/${moduloId}/casos/${casoId}/ejecucion/${ejecucionId}`;
      }
      return `/ejecuciones`;
    },
    [proyectoId, moduloId, casoId]
  );

  const handleEjecutarAutomatico = useCallback(async () => {
    let targetId = currentEjecucionId;
    try {
      setRunningAuto(true);
      setError(null);
      if (!targetId) {
        const nueva = await crearEjecucion({
          caso_id: Number(casoId),
          usuario_id: user?.id || 1,
          modo: "automatico"
        });
        targetId = nueva.id;
        setEjecucion(nueva);
        navigate(obtenerRutaEjecucion(nueva.id), { replace: true });
      }
      const ejecucionFinal = await ejecutarEjecucion(targetId);
      setEjecucion(ejecucionFinal);
      const pasosFinales = await getEjecucionPasos(targetId);
      setPasos(Array.isArray(pasosFinales) ? pasosFinales : []);
    } catch (err) {
      console.error("Error al ejecutar automáticamente:", err);
      setError(
        err.response?.data?.detail || "Error crítico en el Motor de Ejecución."
      );
    } finally {
      setRunningAuto(false);
    }
  }, [currentEjecucionId, casoId, user?.id, navigate, obtenerRutaEjecucion]);

  useEffect(() => {
    if (idDesdeURL) loadData(idDesdeURL);
  }, [idDesdeURL, loadData]);

  useEffect(() => {
    if (
      ejecucion?.estado === "pendiente" &&
      !runningAuto &&
      pasos.length === 0
    ) {
      handleEjecutarAutomatico();
    }
  }, [ejecucion?.id, ejecucion?.estado, pasos.length, runningAuto, handleEjecutarAutomatico]);

  useEffect(() => {
    return () => {
      if (manualPreviewUrl) URL.revokeObjectURL(manualPreviewUrl);
    };
  }, [manualPreviewUrl]);

  const handleSiguientePaso = async () => {
    let targetId = currentEjecucionId;
    try {
      setRunningStep(true);
      setError(null);
      if (!targetId) {
        const nueva = await crearEjecucion({
          caso_id: Number(casoId),
          usuario_id: user?.id || 1,
          modo: "paso_a_paso"
        });
        targetId = nueva.id;
        setEjecucion(nueva);
        navigate(obtenerRutaEjecucion(nueva.id), { replace: true });
      }
      const ejecucionActualizada = await ejecutarSiguientePaso(targetId);
      setEjecucion(ejecucionActualizada);
      const pasosActualizados = await getEjecucionPasos(targetId);
      setPasos(Array.isArray(pasosActualizados) ? pasosActualizados : []);
    } catch (err) {
      console.error("Error al ejecutar siguiente paso:", err);
      setError(err.response?.data?.detail || "Error al procesar el paso técnico.");
    } finally {
      setRunningStep(false);
    }
  };

  const limpiarManualModal = useCallback(() => {
    setManualFile(null);
    setManualPreviewUrl("");
    setManualEvidenciaText("");
    setManualPasoTarget(null);
    setManualEjecucionPasoId(null);
    setManualModalOpen(false);
  }, []);

  const handleOpenManualModal = (pasoId, estado, ejecucionPasoId = null) => {
    setManualPasoTarget(pasoId);
    setManualEjecucionPasoId(ejecucionPasoId);
    setManualEstadoTarget(estado);

    const pasoObj = pasos.find(p => p.id === ejecucionPasoId || p.paso_id === pasoId);
    let dp = "";
    let re = "";
    let pa = estado === "error" ? "NO" : "SI";
    let obs = "";

    if (pasoObj?.valor_obtenido) {
      const { observacion } = separarEvidenciaLegacy(pasoObj.valor_obtenido);
      if (observacion) {
        const segmentos = observacion.split(/\s*\|\s*/).filter(Boolean);
        let matchedAny = false;
        segmentos.forEach((seg) => {
          const s = seg.trim();
          if (/^Dato de prueba:/i.test(s)) {
            dp = s.replace(/^Dato de prueba:\s*/i, "").trim();
            matchedAny = true;
          } else if (/^Resultado esperado:/i.test(s)) {
            re = s.replace(/^Resultado esperado:\s*/i, "").trim();
            matchedAny = true;
          } else if (/^Resultado obtenido:/i.test(s)) {
            obs = s.replace(/^Resultado obtenido:\s*/i, "").trim();
            matchedAny = true;
          } else if (/^Observaci(?:ó|o)n(?:es)?:/i.test(s)) {
            obs = s.replace(/^Observaci(?:ó|o)n(?:es)?:\s*/i, "").trim();
            matchedAny = true;
          } else if (/^Paso:\s*(SI|NO)/i.test(s)) {
            const m = s.match(/^Paso:\s*(SI|NO)/i);
            if (m) pa = m[1].toUpperCase().trim();
            matchedAny = true;
          }
        });
        if (!matchedAny) {
          obs = observacion;
        }
      }
    }

    setManualDatoPrueba(dp);
    setManualResultadoEsperado(re);
    setManualPasoSiNo(pa);
    setManualEvidenciaText(obs);
    setManualFile(null);
    setManualPreviewUrl("");
    setManualModalOpen(true);
  };

  const handleCloseManualModal = () => {
    if (!manualSubmitting) limpiarManualModal();
  };

  const handleImageFileChange = (event) => {
    const inputElement = event.target;
    const file = inputElement.files?.[0];
    if (!file) return;

    setError(null);
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setError("Solo se permiten imágenes PNG, JPEG o WebP.");
      inputElement.value = "";
      return;
    }
    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      setError("La imagen supera el tamaño máximo permitido de 10 MB.");
      inputElement.value = "";
      return;
    }

    setManualFile(file);
    setManualPreviewUrl(URL.createObjectURL(file));
    inputElement.value = "";
  };

  const handleRemoveManualFile = () => {
    setManualFile(null);
    setManualPreviewUrl("");
  };

  const handleConfirmResolverManual = async (forcedState) => {
    if (!currentEjecucionId || !manualPasoTarget) {
      return;
    }
    const finalSiNo = forcedState ? (forcedState === "ok" ? "SI" : "NO") : manualPasoSiNo;
    const finalEstado = finalSiNo === "SI" ? "ok" : "error";

    const partes = [];
    if (manualDatoPrueba.trim()) partes.push(`Dato de prueba: ${manualDatoPrueba.trim()}`);
    if (manualResultadoEsperado.trim()) partes.push(`Resultado esperado: ${manualResultadoEsperado.trim()}`);
    if (manualEvidenciaText.trim()) partes.push(`Resultado obtenido: ${manualEvidenciaText.trim()}`);
    partes.push(`Paso: ${finalSiNo}`);
    const textoFinal = partes.join(" | ");

    try {
      setManualSubmitting(true);
      setError(null);
      await registrarPasoManual(
        currentEjecucionId,
        manualPasoTarget,
        finalEstado,
        textoFinal
      );

      const targetEjecPasoId =
        manualEjecucionPasoId ||
        selectedPaso?.id ||
        pasos.find(
          (p) => p.paso_id === manualPasoTarget || p.id === manualPasoTarget
        )?.id;

      if (manualFile && targetEjecPasoId) {
        await subirEvidenciaPaso(targetEjecPasoId, manualFile);
      }

      await loadData(currentEjecucionId, targetEjecPasoId);
      limpiarManualModal();
    } catch (err) {
      console.error("Error al registrar resultado manual:", err);
      setError(
        err.response?.data?.detail || "No se pudo registrar el resultado manual."
      );
    } finally {
      setManualSubmitting(false);
    }
  };

  const handleNuevaEjecucion = async () => {
    try {
      setLoading(true);
      setError(null);
      const nueva = await crearEjecucion({
        caso_id: Number(casoId),
        usuario_id: user?.id || 1,
        modo: ejecucion?.modo || "automatico"
      });
      navigate(obtenerRutaEjecucion(nueva.id), { replace: true });
    } catch (err) {
      console.error("Error al crear nueva ejecución:", err);
      setError(
        err.response?.data?.detail || "No se pudo iniciar una nueva ejecución."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleOpenEvidenceModal = (contenido, nombre) => {
    setEvidenceModalContent(contenido || "");
    setEvidenceModalPasoNombre(nombre || "Evidencia del Paso");
    setEvidenceModalOpen(true);
  };

  const renderEvidenciasHibridas = (paso) => {
    if (!paso) return null;

    const tieneNuevas = Array.isArray(paso.evidencias) && paso.evidencias.length > 0;
    const { observacion, imagen } = separarEvidenciaLegacy(paso.valor_obtenido);
    const legacySrc = tieneNuevas ? "" : imagen;

    return (
      <Box sx={{ mb: 2, maxWidth: "100%" }}>
        {observacion && (
          <Box sx={{ mb: 1.5 }}>
            <Typography variant="caption" fontWeight={700} color="primary" display="block">
              💬 Observación / Evidencia Registrada:
            </Typography>
            <Typography variant="body2" sx={{ whiteSpace: "pre-wrap", wordBreak: "break-word", mt: 0.5 }}>
              {observacion.length > 100 ? `${observacion.substring(0, 100)}...` : observacion}
            </Typography>
            {observacion.length > 100 && (
              <Button
                size="small"
                variant="text"
                startIcon={<DescriptionIcon fontSize="small" />}
                onClick={() => handleOpenEvidenceModal(observacion, paso.paso_nombre || paso.nombre)}
                sx={{ mt: 0.5, fontSize: "0.75rem", textTransform: "none" }}
              >
                Ver Observación Completa
              </Button>
            )}
          </Box>
        )}

        {tieneNuevas && (
          <Box sx={{ mt: 1 }}>
            <Typography variant="caption" fontWeight={700} color="primary" display="block" mb={0.5}>
              📸 Capturas y Evidencias Físicas ({paso.evidencias.length})
            </Typography>
            <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap>
              {paso.evidencias.map((evidencia) => {
                const archivoPath = evidencia?.archivo_path || "";
                if (!archivoPath) return null;
                const pathNormalizado = archivoPath.replace(/\\/g, "/").replace(/^\/+/, "");
                const fullUrl = `${API_BASE_URL}/${pathNormalizado}`;
                const esImagen =
                  evidencia.mime_type?.startsWith("image/") ||
                  /\.(png|jpe?g|webp)$/i.test(pathNormalizado);

                return (
                  <Paper
                    key={evidencia.id || pathNormalizado}
                    variant="outlined"
                    sx={{
                      p: 1,
                      borderRadius: 2,
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: 0.5,
                      bgcolor: isDark ? "rgba(255,255,255,0.03)" : "rgba(0,92,162,0.03)"
                    }}
                  >
                    {esImagen ? (
                      <Box
                        component="img"
                        src={fullUrl}
                        alt={evidencia.nombre_original || "Evidencia"}
                        onClick={() => {
                          setPreviewImagenSrc(fullUrl);
                          setPreviewImagenModalOpen(true);
                        }}
                        sx={{ width: 140, height: 90, borderRadius: 1.5, objectFit: "cover", cursor: "pointer" }}
                      />
                    ) : (
                      <Button size="small" variant="outlined" component="a" href={fullUrl} target="_blank" rel="noopener noreferrer">
                        {evidencia.nombre_original || "Documento adjunto"}
                      </Button>
                    )}
                    {evidencia.nombre_original && (
                      <Typography variant="caption" title={evidencia.nombre_original} sx={{ maxWidth: 140, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {evidencia.nombre_original}
                      </Typography>
                    )}
                  </Paper>
                );
              })}
            </Stack>
          </Box>
        )}

        {!tieneNuevas && legacySrc && (
          <Box sx={{ mt: 1 }}>
            <Typography variant="caption" fontWeight={700} color="secondary" display="block" mb={0.5}>
              📷 Captura Adjunta (Histórica Base64)
            </Typography>
            <Box
              component="img"
              src={legacySrc}
              alt="Captura histórica"
              onClick={() => {
                setPreviewImagenSrc(legacySrc);
                setPreviewImagenModalOpen(true);
              }}
              sx={{ maxWidth: 200, maxHeight: 120, borderRadius: 1.5, cursor: "pointer", objectFit: "cover" }}
            />
          </Box>
        )}
      </Box>
    );
  };

  const pasosOrdenados = useMemo(
    () => [...pasos].sort((a, b) => (a.paso_orden ?? a.orden ?? 0) - (b.paso_orden ?? b.orden ?? 0)),
    [pasos]
  );

  const paginated = useMemo(() => {
    const start = page * rowsPerPage;
    return pasosOrdenados.slice(start, start + rowsPerPage);
  }, [pasosOrdenados, page, rowsPerPage]);

  const resumen = useMemo(() => {
    const total = pasos.length;
    const ok = pasos.filter((paso) => {
      const estado = (paso.tipo_resultado || "").toLowerCase();
      return estado.includes("ok") || estado === "simulado";
    }).length;
    const errores = pasos.filter((paso) => {
      const estado = (paso.tipo_resultado || "").toLowerCase();
      return estado.includes("error") || estado === "fallo_assert";
    }).length;
    return {
      total,
      ok,
      error: errores,
      porcentaje: total > 0 ? Math.round((ok * 100) / total) : 0
    };
  }, [pasos]);

  const sanitizePasoNombre = (nombre) => {
    if (!nombre) return "paso";
    return nombre
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9_-]/g, "_")
      .replace(/_+/g, "_")
      .replace(/^_|_$/g, "")
      .toLowerCase();
  };

  const procesarBlobImagen = (blob) => {
    if (!blob) return;
    setError(null);
    if (!ALLOWED_IMAGE_TYPES.includes(blob.type) && blob.type !== "image/png") {
      setError("Solo se permiten imágenes PNG, JPEG o WebP.");
      return;
    }
    if (blob.size > MAX_IMAGE_SIZE_BYTES) {
      setError("La captura supera el tamaño máximo permitido de 10 MB.");
      return;
    }

    const activeManualPaso = pasosOrdenados.find(
      (p) =>
        (manualEjecucionPasoId && p.id === manualEjecucionPasoId) ||
        (manualPasoTarget && p.paso_id === manualPasoTarget)
    ) || selectedPaso;

    const rawNombre =
      activeManualPaso?.paso_nombre ||
      activeManualPaso?.nombre ||
      activeManualPaso?.paso?.nombre ||
      "paso";

    const cleanFileName = `evidencia_${sanitizePasoNombre(rawNombre)}.png`;
    const file = new File([blob], cleanFileName, { type: blob.type || "image/png" });

    setManualFile(file);
    setManualPreviewUrl(URL.createObjectURL(file));
  };

  const pasteZoneRef = useRef(null);
  const [pasteHint, setPasteHint] = useState("");

  const extraerImagenDeClipboardData = (clipboardData) => {
    if (!clipboardData) return null;
    if (clipboardData.files && clipboardData.files.length > 0) {
      for (let i = 0; i < clipboardData.files.length; i++) {
        const file = clipboardData.files[i];
        if (file && (!file.type || file.type.startsWith("image/"))) {
          return file;
        }
      }
    }
    if (clipboardData.items && clipboardData.items.length > 0) {
      for (let i = 0; i < clipboardData.items.length; i++) {
        const item = clipboardData.items[i];
        if (item.kind === "file" && (!item.type || item.type.startsWith("image/"))) {
          const blob = item.getAsFile();
          if (blob) return blob;
        }
      }
    }
    return null;
  };

  const handlePegarCaptura = async () => {
    setPasteHint("");
    if (!navigator.clipboard?.read) {
      if (pasteZoneRef.current) {
        pasteZoneRef.current.focus();
      }
      setPasteHint(
        "Listo para pegar: presioná Ctrl + V ahora (en sitios HTTP por IP el navegador no permite lectura automática por botón, pero sí Ctrl + V / Win + V)."
      );
      return;
    }

    try {
      const items = await navigator.clipboard.read();
      for (const item of items) {
        const imageType = item.types.find((t) => t.startsWith("image/"));
        if (imageType) {
          const blob = await item.getType(imageType);
          procesarBlobImagen(blob);
          setPasteHint("");
          return;
        }
      }
      setPasteHint(
        "No se detectó una imagen en el portapapeles. Tomá la captura (Win + Shift + S) y presioná Ctrl + V aquí."
      );
      if (pasteZoneRef.current) pasteZoneRef.current.focus();
    } catch (err) {
      console.warn("Clipboard read error:", err);
      if (pasteZoneRef.current) pasteZoneRef.current.focus();
      setPasteHint(
        "El navegador restringió el acceso directo al portapapeles. Presioná Ctrl + V ahora para pegar tu captura."
      );
    }
  };

  useEffect(() => {
    if (!manualModalOpen) {
      setPasteHint("");
      return;
    }

    const handleDocumentPaste = (e) => {
      const blob = extraerImagenDeClipboardData(e.clipboardData);
      if (blob) {
        procesarBlobImagen(blob);
        setPasteHint("");
        e.preventDefault();
        e.stopPropagation();
      }
    };

    document.addEventListener("paste", handleDocumentPaste, true);
    return () => document.removeEventListener("paste", handleDocumentPaste, true);
  }, [manualModalOpen, pasosOrdenados, manualEjecucionPasoId, manualPasoTarget, selectedPaso]);

  return (
    <Box sx={{ p: 3 }}>
      <Stack direction="row" alignItems="center" spacing={2} sx={{ mb: 3, flexWrap: "wrap" }}>
        <Button
          variant="text"
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate(`/proyectos/${proyectoId}/modulos/${moduloId}/casos/${casoId}`)}
        >
          Volver
        </Button>
        <Typography variant="h5" fontWeight={700}>Ejecución del Caso #{casoId}</Typography>
        <Tooltip title="Guía y Ayuda: Ejecución, Anotación de Capturas y Consola API">
          <IconButton
            color="primary"
            size="small"
            onClick={() => setOpenHelpGuide(true)}
            sx={{ bgcolor: "rgba(0,92,162,0.08)" }}
          >
            <HelpOutlineIcon fontSize="small" />
          </IconButton>
        </Tooltip>
        {ejecucion && <Chip label={(ejecucion.estado || "pendiente").toUpperCase()} color={getEstadoColor(ejecucion.estado)} />}
        {ejecucion?.estado_resolucion === "resuelto_dev" && (
          <Chip
            icon={<TaskAltIcon />}
            label="RESUELTO POR DEV · LISTO PARA RE-TEST"
            color="success"
            sx={{ fontWeight: 700 }}
          />
        )}
        {(runningAuto || runningStep || loading) && <CircularProgress size={24} />}
      </Stack>

      <Stack direction="row" spacing={2} sx={{ mb: 3, flexWrap: "wrap", gap: 2 }}>
        <Paper elevation={3} sx={{ p: 2, flex: 1, minWidth: 300, borderRadius: 3 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1} flexWrap="wrap" gap={1}>
            <Typography variant="subtitle2" fontWeight={700}>Resumen de Ejecución</Typography>
            {ejecucion?.estado === "finalizado" &&
              (resumen.error > 0 ||
                ["fail", "error", "manual_error", "fallo_assert", "error_tecnico"].includes(
                  (ejecucion?.resultado_global || "").toLowerCase()
                )) &&
              puedeMarcarResuelto && (
                <Button
                  size="small"
                  variant={ejecucion?.estado_resolucion === "resuelto_dev" ? "outlined" : "contained"}
                  color="success"
                  startIcon={<TaskAltIcon />}
                  onClick={() => {
                    setResolveComentario(ejecucion?.comentario_resolucion || "");
                    setResolveError("");
                    setResolveModalOpen(true);
                  }}
                >
                  {ejecucion?.estado_resolucion === "resuelto_dev"
                    ? "Editar Resolución"
                    : "Marcar como Resuelto"}
                </Button>
              )}
          </Stack>
          <Stack direction="row" spacing={4} flexWrap="wrap">
            <Box><Typography variant="caption">Pasos</Typography><Typography variant="h6">{resumen.total}</Typography></Box>
            <Box><Typography variant="caption" color="success.main">OK</Typography><Typography variant="h6" color="success.main">{resumen.ok}</Typography></Box>
            <Box><Typography variant="caption" color="error.main">ERROR</Typography><Typography variant="h6" color="error.main">{resumen.error}</Typography></Box>
            <Box><Typography variant="caption">ÉXITO</Typography><Typography variant="h6">{resumen.porcentaje}%</Typography></Box>
            <Box><Typography variant="caption">ACEPTACIÓN</Typography><Typography variant="h6" color="primary">{ejecucion?.porcentaje_aceptacion || 0}%</Typography></Box>
          </Stack>
          {ejecucion?.estado_resolucion === "resuelto_dev" && (
            <Alert severity="success" sx={{ mt: 1.5, py: 0.5 }}>
              <Typography variant="body2" fontWeight={700}>
                Resuelto por {ejecucion.resuelto_por_nombre || "Desarrollador"}
                {ejecucion.fecha_resolucion
                  ? ` · ${new Date(ejecucion.fecha_resolucion).toLocaleString("es-AR")}`
                  : ""}
              </Typography>
              {ejecucion.comentario_resolucion && (
                <Typography variant="body2" sx={{ mt: 0.3, whiteSpace: "pre-wrap" }}>
                  {ejecucion.comentario_resolucion}
                </Typography>
              )}
            </Alert>
          )}
        </Paper>

        <Paper elevation={3} sx={{ p: 2, minWidth: 400, borderRadius: 3 }}>
          <Typography variant="subtitle2" fontWeight={700} mb={1}>Controles del Motor</Typography>
          <Stack direction="row" spacing={1}>
            {ejecucion?.estado === "finalizado" ? (
              <Button fullWidth variant="contained" color="warning" startIcon={<RefreshIcon />} onClick={handleNuevaEjecucion} disabled={runningAuto || runningStep || loading}>
                Nueva Ejecución
              </Button>
            ) : (
              <>
                <Button fullWidth variant="contained" startIcon={<PlayArrowIcon />} onClick={handleEjecutarAutomatico} disabled={runningAuto || runningStep || loading}>
                  Ejecutar Completo
                </Button>
                <Button fullWidth variant="outlined" startIcon={<SkipNextIcon />} onClick={handleSiguientePaso} disabled={runningAuto || runningStep || loading}>
                  Paso a Paso
                </Button>
              </>
            )}
          </Stack>
        </Paper>
      </Stack>

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}

      <Paper elevation={3} sx={{ borderRadius: 3, overflow: "hidden", mb: 3 }}>
        <Table>
          <TableHead sx={{ bgcolor: "rgba(0,92,162,0.05)" }}>
            <TableRow>
              <TableCell width={40} />
              <TableCell width={80}><strong>Orden</strong></TableCell>
              <TableCell><strong>Acción Realizada / Evidencia</strong></TableCell>
              <TableCell width={140}><strong>Estado</strong></TableCell>
              <TableCell width={180}><strong>Fecha</strong></TableCell>
              <TableCell align="right" width={140}><strong>Acciones</strong></TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {paginated.map((paso) => {
              const pasoNombre = paso.paso_nombre ?? `Paso técnico #${paso.paso_id ?? paso.orden}`;
              const tieneFisicas = Array.isArray(paso.evidencias) && paso.evidencias.length > 0;
              const { observacion, imagen: legacyImg } = separarEvidenciaLegacy(paso.valor_obtenido);
              const preview = observacion.length > 100 ? `${observacion.substring(0, 100)}...` : observacion;

              return (
                <TableRow key={paso.id} hover onClick={() => handleVerDetallePaso(paso)} sx={{ cursor: "pointer" }}>
                  <TableCell><FlagIcon color="primary" sx={{ opacity: 0.7 }} /></TableCell>
                  <TableCell>{paso.paso_orden ?? paso.orden ?? "-"}</TableCell>
                  <TableCell>
                    <Typography variant="body2" fontWeight={600}>{pasoNombre}</Typography>
                    {(paso.paso_url || paso.paso?.url) && (
                      <Typography variant="caption" sx={{ display: "block", mt: 0.25, wordBreak: "break-all" }}>
                        🔗 <strong>URL:</strong>{" "}
                        <a
                          href={paso.paso_url || paso.paso?.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ color: "#005CA2", textDecoration: "underline" }}
                          onClick={(e) => e.stopPropagation()}
                        >
                          {paso.paso_url || paso.paso?.url}
                        </a>
                      </Typography>
                    )}
                    {(paso.paso_detalle_adicional || paso.paso?.detalle_adicional) && (
                      <Typography variant="caption" color="primary.main" sx={{ display: "block", mt: 0.25, wordBreak: "break-word" }}>
                        📌 Detalle adicional: {paso.paso_detalle_adicional || paso.paso?.detalle_adicional}
                      </Typography>
                    )}
                    {observacion && !observacion.startsWith("{") && (
                      <Box
                        sx={{
                          mt: 0.75,
                          p: 1,
                          borderRadius: 1.5,
                          bgcolor: isDark
                            ? "rgba(255,255,255,0.05)"
                            : (paso.tipo_resultado === "manual_error" || paso.resultado === "error"
                                ? "rgba(211, 47, 47, 0.08)"
                                : "rgba(46, 125, 50, 0.08)"),
                          borderLeft: "3px solid",
                          borderColor: paso.tipo_resultado === "manual_error" || paso.resultado === "error"
                            ? "error.main"
                            : "success.main",
                        }}
                      >
                        <Typography
                          variant="caption"
                          sx={{
                            fontWeight: 700,
                            color: paso.tipo_resultado === "manual_error" || paso.resultado === "error" ? "error.main" : "success.dark",
                            display: "block",
                            mb: 0.25,
                          }}
                        >
                          💬 Comentario del Operador:
                        </Typography>
                        <Typography
                          variant="caption"
                          sx={{
                            display: "block",
                            wordBreak: "break-word",
                            whiteSpace: "pre-wrap",
                            color: "text.primary",
                          }}
                        >
                          {observacion}
                        </Typography>
                      </Box>
                    )}
                    {tieneFisicas && (
                      <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" sx={{ mt: 0.75 }}>
                        <Chip label={`📷 ${paso.evidencias.length} evidencia(s)`} size="small" color="info" variant="outlined" />
                        {paso.evidencias.map((ev) => {
                          const archivoPath = ev?.archivo_path || "";
                          if (!archivoPath) return null;
                          const pathNorm = archivoPath.replace(/\\/g, "/").replace(/^\/+/, "");
                          const fullUrl = `${API_BASE_URL}/${pathNorm}`;
                          const esImg =
                            ev.mime_type?.startsWith("image/") ||
                            /\.(png|jpe?g|webp)$/i.test(pathNorm);
                          if (!esImg) return null;
                          return (
                            <Box
                              key={ev.id || pathNorm}
                              component="img"
                              src={fullUrl}
                              alt={ev.nombre_original || "Evidencia"}
                              onClick={(e) => {
                                e.stopPropagation();
                                setPreviewImagenSrc(fullUrl);
                                setPreviewImagenModalOpen(true);
                              }}
                              sx={{
                                width: 56,
                                height: 38,
                                borderRadius: 1,
                                objectFit: "cover",
                                border: "1px solid rgba(0,92,162,0.3)",
                                cursor: "pointer"
                              }}
                            />
                          );
                        })}
                      </Stack>
                    )}
                    {!tieneFisicas && legacyImg && (
                      <Box sx={{ mt: 0.75 }}>
                        <Box
                          component="img"
                          src={legacyImg}
                          alt="Evidencia histórica"
                          onClick={(e) => {
                            e.stopPropagation();
                            setPreviewImagenSrc(legacyImg);
                            setPreviewImagenModalOpen(true);
                          }}
                          sx={{
                            width: 56,
                            height: 38,
                            borderRadius: 1,
                            objectFit: "cover",
                            border: "1px solid rgba(0,92,162,0.3)",
                            cursor: "pointer"
                          }}
                        />
                      </Box>
                    )}
                  </TableCell>
                  <TableCell><Chip label={(paso.tipo_resultado || "PENDIENTE").toUpperCase()} color={getEstadoColor(paso.tipo_resultado)} size="small" /></TableCell>
                  <TableCell>{paso.fecha ? new Date(paso.fecha).toLocaleString("es-AR") : "-"}</TableCell>
                  <TableCell align="right">
                    <Button size="small" variant="outlined" onClick={(event) => handleVerDetallePaso(paso, event)}>Ver detalle</Button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
        <TablePagination
          component="div"
          count={pasosOrdenados.length}
          page={page}
          onPageChange={(_, newPage) => setPage(newPage)}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={(event) => {
            setRowsPerPage(parseInt(event.target.value, 10));
            setPage(0);
          }}
        />
      </Paper>

      <Box ref={detalleTecnicoRef} id="seccion-detalle-tecnico" sx={{ scrollMarginTop: "80px" }}>
        {selectedPaso && (
          <Paper elevation={4} sx={{ p: 3, borderRadius: 3, border: "1px solid rgba(0,92,162,0.2)" }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
            <Typography variant="h6" fontWeight={700}>Detalle Técnico: {selectedPaso.paso_nombre || selectedPaso.nombre || `Paso #${selectedPaso.paso_id}`}</Typography>
            <Button size="small" onClick={() => setSelectedPaso(null)}>Cerrar</Button>
          </Stack>
          {(selectedPaso.paso_url || selectedPaso.paso?.url) && (
            <Typography variant="body2" sx={{ mb: 1, wordBreak: "break-all" }}>
              🔗 <strong>URL:</strong>{" "}
              <a
                href={selectedPaso.paso_url || selectedPaso.paso?.url}
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: "#005CA2", textDecoration: "underline" }}
              >
                {selectedPaso.paso_url || selectedPaso.paso?.url}
              </a>
            </Typography>
          )}
          {(selectedPaso.paso_detalle_adicional || selectedPaso.paso?.detalle_adicional) && (
            <Typography variant="body2" color="primary.main" sx={{ mb: 1.5, wordBreak: "break-word" }}>
              📌 <strong>Detalle adicional:</strong> {selectedPaso.paso_detalle_adicional || selectedPaso.paso?.detalle_adicional}
            </Typography>
          )}
          <Divider sx={{ mb: 2 }} />

          {selectedPaso.tipo_resultado === "pendiente" && (
            <Box sx={{ p: 2, bgcolor: "rgba(0,92,162,0.05)", borderRadius: 2, mb: 3 }}>
              <Typography variant="subtitle2" fontWeight={700} mb={1}>Resolución Manual Requerida</Typography>
              <Stack direction="row" spacing={2}>
                <Button variant="contained" color="success" onClick={() => handleOpenManualModal(selectedPaso.paso_id, "ok", selectedPaso.id)}>Marcar como EXITOSO</Button>
                <Button variant="contained" color="error" onClick={() => handleOpenManualModal(selectedPaso.paso_id, "error", selectedPaso.id)}>Marcar como FALLIDO</Button>
              </Stack>
            </Box>
          )}

          <Stack direction="row" spacing={2} sx={{ mb: 2 }}>
            <Chip label={selectedPaso.tipo_resultado || "SIN ESTADO"} color={getEstadoColor(selectedPaso.tipo_resultado)} />
            {selectedPaso.duracion_ms != null && <Chip label={`Duración: ${Number(selectedPaso.duracion_ms).toFixed(1)} ms`} color="info" />}
          </Stack>

          {renderEvidenciasHibridas(selectedPaso)}

          <Grid container spacing={2} sx={{ mb: 3 }}>
            <Grid item xs={12} md={6}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1}>
                <Typography variant="caption" color="primary" fontWeight={700}>
                  REQUEST ENVIADO
                </Typography>
                {hasNetworkRequest(selectedPaso.request_json) && (
                  <Stack direction="row" spacing={1}>
                    <Tooltip title="Copiar petición como comando cURL para Terminal o Postman">
                      <Button
                        size="small"
                        variant="outlined"
                        color={curlCopied ? "success" : "primary"}
                        startIcon={curlCopied ? <CheckIcon fontSize="small" /> : <ContentCopyIcon fontSize="small" />}
                        sx={{ py: 0.2, px: 1, fontSize: "0.72rem", textTransform: "none" }}
                        onClick={async () => {
                          const cmd = buildCurlCommand(selectedPaso.request_json);
                          const ok = await copyTextToClipboard(cmd);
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
                        sx={{ py: 0.2, px: 1, fontSize: "0.72rem", textTransform: "none" }}
                        onClick={() => setConsoleModalOpen(true)}
                      >
                        Abrir Consola
                      </Button>
                    </Tooltip>
                  </Stack>
                )}
              </Stack>
              {(() => {
                const requestString =
                  prettyJson(selectedPaso.request_json) ||
                  "// Paso manual - Sin datos de red";
                const esLargo = requestString.length > 100;
                const preview = esLargo
                  ? `${requestString.substring(0, 100)}...`
                  : requestString;

                return (
                  <>
                    <Box
                      sx={{
                        p: 2,
                        bgcolor: isDark ? "#1e1e1e" : "#f8fafc",
                        border: isDark
                          ? "1px solid rgba(255,255,255,0.12)"
                          : "1px solid rgba(0,92,162,0.15)",
                        borderRadius: 2,
                        mt: 1,
                        overflow: "hidden"
                      }}
                    >
                      <pre
                        style={{
                          color: isDark ? "#9cdcfe" : "#005CA2",
                          margin: 0,
                          fontSize: "0.75rem",
                          overflow: "auto",
                          whiteSpace: "pre-wrap",
                          wordBreak: "break-all",
                          maxHeight: 200
                        }}
                      >
                        {preview}
                      </pre>
                    </Box>
                    {esLargo && (
                      <Button
                        size="small"
                        variant="text"
                        startIcon={<DescriptionIcon fontSize="small" />}
                        onClick={() =>
                          handleOpenEvidenceModal(
                            requestString,
                            `Request Enviado - ${selectedPaso.paso_nombre || "Paso"}`
                          )
                        }
                        sx={{ mt: 0.5, fontSize: "0.75rem", textTransform: "none" }}
                      >
                        Ver Request Completo ({requestString.length} caracteres)
                      </Button>
                    )}
                  </>
                );
              })()}
            </Grid>

            <Grid item xs={12} md={6}>
              <Typography variant="caption" color="secondary" fontWeight={700}>
                RESPONSE RECIBIDO
              </Typography>
              {(() => {
                const responseString =
                  prettyJson(selectedPaso.response_json) ||
                  "// Paso manual - Sin datos de red";
                const esLargo = responseString.length > 100;
                const preview = esLargo
                  ? `${responseString.substring(0, 100)}...`
                  : responseString;

                return (
                  <>
                    <Box
                      sx={{
                        p: 2,
                        bgcolor: isDark ? "#1e1e1e" : "#f8fafc",
                        border: isDark
                          ? "1px solid rgba(255,255,255,0.12)"
                          : "1px solid rgba(0,92,162,0.15)",
                        borderRadius: 2,
                        mt: 1,
                        overflow: "hidden"
                      }}
                    >
                      <pre
                        style={{
                          color: isDark ? "#ce9178" : "#881337",
                          margin: 0,
                          fontSize: "0.75rem",
                          overflow: "auto",
                          whiteSpace: "pre-wrap",
                          wordBreak: "break-all",
                          maxHeight: 200
                        }}
                      >
                        {preview}
                      </pre>
                    </Box>
                    {esLargo && (
                      <Button
                        size="small"
                        variant="text"
                        color="secondary"
                        startIcon={<DescriptionIcon fontSize="small" />}
                        onClick={() =>
                          handleOpenEvidenceModal(
                            responseString,
                            `Response Recibido - ${selectedPaso.paso_nombre || "Paso"}`
                          )
                        }
                        sx={{ mt: 0.5, fontSize: "0.75rem", textTransform: "none" }}
                      >
                        Ver Response Completo ({responseString.length} caracteres)
                      </Button>
                    )}
                  </>
                );
              })()}
            </Grid>
          </Grid>

          <Accordion sx={{ mt: 2 }} defaultExpanded>
            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
              <Typography sx={{ fontWeight: 600 }}>Asserts (detalle)</Typography>
            </AccordionSummary>
            <AccordionDetails>
              {selectedPaso.asserts_json?.length > 0 ? (
                selectedPaso.asserts_json.map((assertion, index) => {
                  const assertionString = prettyJson(assertion);
                  const esLargo = assertionString.length > 100;
                  const preview = esLargo
                    ? `${assertionString.substring(0, 100)}...`
                    : assertionString;

                  return (
                    <Box key={assertion.id || assertion.orden || index} sx={{ mb: 2 }}>
                      <Stack
                        direction="row"
                        justifyContent="space-between"
                        alignItems="center"
                        mb={0.5}
                      >
                        <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                          Assert #{assertion.orden || index + 1}
                          {assertion.tipo
                            ? ` (${String(assertion.tipo).toUpperCase()})`
                            : ""}
                        </Typography>

                        {assertion.pass !== undefined && (
                          <Chip
                            label={assertion.pass ? "PASSED" : "FAILED"}
                            color={assertion.pass ? "success" : "error"}
                            size="small"
                            variant="outlined"
                          />
                        )}
                      </Stack>

                      <Box
                        sx={{
                          p: 1.5,
                          bgcolor: isDark ? "#1e1e1e" : "#f8fafc",
                          borderRadius: 2,
                          overflow: "hidden"
                        }}
                      >
                        <pre
                          style={{
                            color: isDark ? "#ce9178" : "#003B70",
                            margin: 0,
                            fontSize: "0.75rem",
                            whiteSpace: "pre-wrap",
                            wordBreak: "break-all"
                          }}
                        >
                          {preview}
                        </pre>
                      </Box>

                      {esLargo && (
                        <Button
                          size="small"
                          variant="text"
                          startIcon={<DescriptionIcon fontSize="small" />}
                          onClick={() =>
                            handleOpenEvidenceModal(
                              assertionString,
                              `Assert #${assertion.orden || index + 1} - ${
                                selectedPaso.paso_nombre || "Paso"
                              }`
                            )
                          }
                          sx={{
                            mt: 0.5,
                            fontSize: "0.75rem",
                            textTransform: "none"
                          }}
                        >
                          Ver Assert Completo ({assertionString.length} caracteres)
                        </Button>
                      )}
                    </Box>
                  );
                })
              ) : (
                <Typography variant="body2" color="text.secondary">
                  No hay asserts registrados.
                </Typography>
              )}
            </AccordionDetails>
          </Accordion>

          <Accordion sx={{ mt: 2 }}>
            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
              <Typography sx={{ fontWeight: 600 }}>Errores técnicos</Typography>
            </AccordionSummary>
            <AccordionDetails>
              {selectedPaso.errores_json?.length > 0 ? (
                selectedPaso.errores_json.map((errorTecnico, index) => (
                  <Typography
                    key={index}
                    color="error"
                    variant="body2"
                    sx={{ whiteSpace: "pre-wrap", wordBreak: "break-all" }}
                  >
                    {typeof errorTecnico === "string"
                      ? errorTecnico
                      : prettyJson(errorTecnico)}
                  </Typography>
                ))
              ) : (
                <Typography variant="body2" color="text.secondary">
                  No se registraron errores.
                </Typography>
              )}
            </AccordionDetails>
          </Accordion>
        </Paper>
      )}
    </Box>

      <Dialog open={manualModalOpen} onClose={handleCloseManualModal} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700, display: "flex", alignItems: "center", gap: 1 }}>
          {manualEstadoTarget === "ok" ? <CheckCircleIcon color="success" /> : <ErrorIcon color="error" />}
          {manualEstadoTarget === "ok" ? "Cargar Evidencia - Paso Manual Exitoso" : "Cargar Evidencia - Paso Manual Fallido"}
        </DialogTitle>
        <DialogContent dividers>
          {(() => {
            const activeManualPaso = pasosOrdenados.find(p => (manualEjecucionPasoId && p.id === manualEjecucionPasoId) || (manualPasoTarget && p.paso_id === manualPasoTarget)) || selectedPaso;
            const targetUrl = activeManualPaso?.paso_url || activeManualPaso?.paso?.url;
            if (!targetUrl) return null;
            return (
              <Box sx={{ mb: 2, p: 1.5, bgcolor: "action.hover", borderRadius: 1.5, border: "1px dashed rgba(0,92,162,0.3)" }}>
                <Typography variant="caption" sx={{ display: "block", wordBreak: "break-all" }}>
                  🔗 <strong>URL del Paso:</strong>{" "}
                  <a href={targetUrl} target="_blank" rel="noopener noreferrer" style={{ color: "#005CA2" }}>
                    {targetUrl}
                  </a>
                </Typography>
              </Box>
            );
          })()}
          <Stack spacing={2} sx={{ mt: 1 }}>
            {/* 1. DATO DE PRUEBA */}
            <TextField
              fullWidth
              size="small"
              multiline
              minRows={2}
              label="1. Dato de Prueba"
              placeholder="ej: Nro de expediente 1234/2026, CUIT 20-12345678-9, usuario operador"
              value={manualDatoPrueba}
              onChange={(e) => setManualDatoPrueba(e.target.value)}
            />

            {/* 2. RESULTADO ESPERADO */}
            <TextField
              fullWidth
              size="small"
              multiline
              minRows={2}
              label="2. Resultado Esperado"
              placeholder="ej: El sistema debe desplegar la grilla con los datos del expediente buscado"
              value={manualResultadoEsperado}
              onChange={(e) => setManualResultadoEsperado(e.target.value)}
            />

            {/* 3. RESULTADO OBTENIDO */}
            <TextField
              fullWidth
              size="small"
              multiline
              minRows={3}
              label="3. Resultado Obtenido"
              placeholder="Ingrese aquí el resultado obtenido, detalles o justificación..."
              value={manualEvidenciaText}
              onChange={(e) => setManualEvidenciaText(e.target.value)}
            />

            {/* 4. PASO SI / NO */}
            <Box
              sx={{
                p: 1.5,
                borderRadius: 2,
                border: "1px solid",
                borderColor: manualPasoSiNo === "SI" ? "success.main" : "error.main",
                bgcolor: (t) =>
                  t.palette.mode === "light"
                    ? manualPasoSiNo === "SI"
                      ? "rgba(46, 125, 50, 0.05)"
                      : "rgba(211, 47, 47, 0.05)"
                    : manualPasoSiNo === "SI"
                      ? "rgba(46, 125, 50, 0.15)"
                      : "rgba(211, 47, 47, 0.15)",
              }}
            >
              <Stack direction="row" spacing={2} alignItems="center" justifyContent="space-between" flexWrap="wrap">
                <Typography variant="subtitle2" fontWeight={700}>
                  4. ¿Pasó la prueba?:
                </Typography>
                <RadioGroup
                  row
                  value={manualPasoSiNo}
                  onChange={(e) => {
                    setManualPasoSiNo(e.target.value);
                    setManualEstadoTarget(e.target.value === "SI" ? "ok" : "error");
                  }}
                >
                  <FormControlLabel
                    value="SI"
                    control={<Radio color="success" size="small" />}
                    label={<Typography variant="body2" fontWeight={700} color="success.main">✓ SI (Aprobado)</Typography>}
                  />
                  <FormControlLabel
                    value="NO"
                    control={<Radio color="error" size="small" />}
                    label={<Typography variant="body2" fontWeight={700} color="error.main">✕ NO (Fallido)</Typography>}
                  />
                </RadioGroup>
              </Stack>
            </Box>

            <Box sx={{ p: 2, border: "1px dashed #005CA2", borderRadius: 2 }}>
              <Typography variant="subtitle2" fontWeight={700} color="primary" mb={1}>📷 Captura de Pantalla / Evidencia Visual</Typography>
              <Typography variant="caption" color="text.secondary" display="block" mb={1.5}>PNG, JPEG o WebP. Máximo 10 MB.</Typography>
              <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap">
                <Button variant="outlined" component="label" size="small" startIcon={<AttachFileIcon />} disabled={manualSubmitting}>
                  Seleccionar Imagen
                  <input type="file" hidden accept="image/png,image/jpeg,image/webp" onChange={handleImageFileChange} />
                </Button>
                <Tooltip title="Pegar captura tomada con Win+Shift+S o Impr Pant (también podés presionar Ctrl+V)">
                  <Button
                    variant="contained"
                    color="secondary"
                    size="small"
                    startIcon={<ContentPasteIcon />}
                    disabled={manualSubmitting}
                    onClick={handlePegarCaptura}
                  >
                    Pegar Captura (Ctrl+V)
                  </Button>
                </Tooltip>
                {manualFile && (
                  <>
                    <Chip
                      label={manualFile.name}
                      color="success"
                      size="small"
                      onDelete={manualSubmitting ? undefined : handleRemoveManualFile}
                    />
                    <Tooltip title="Dibujar recuadros, flechas o trazos sobre la captura antes de guardarla">
                      <Button
                        variant="outlined"
                        color="warning"
                        size="small"
                        startIcon={<EditIcon fontSize="small" />}
                        disabled={manualSubmitting}
                        onClick={() => setAnnotatorOpen(true)}
                      >
                        Anotar Imagen
                      </Button>
                    </Tooltip>
                  </>
                )}
              </Stack>

              <Box
                ref={pasteZoneRef}
                tabIndex={0}
                onPaste={(e) => {
                  const blob = extraerImagenDeClipboardData(e.clipboardData);
                  if (blob) {
                    procesarBlobImagen(blob);
                    setPasteHint("");
                    e.preventDefault();
                    e.stopPropagation();
                  }
                }}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const file = e.dataTransfer?.files?.[0];
                  if (file && file.type.startsWith("image/")) {
                    procesarBlobImagen(file);
                    setPasteHint("");
                  }
                }}
                sx={{
                  mt: 1.5,
                  p: 1.2,
                  borderRadius: 1.5,
                  border: "1px dashed",
                  borderColor: pasteHint ? "warning.main" : "divider",
                  bgcolor: pasteHint
                    ? isDark
                      ? "rgba(237, 108, 2, 0.12)"
                      : "rgba(237, 108, 2, 0.06)"
                    : "transparent",
                  textAlign: "center",
                  cursor: "pointer",
                  outline: "none",
                  "&:focus": {
                    borderColor: "primary.main",
                    boxShadow: (theme) => `0 0 0 2px ${theme.palette.primary.main}33`,
                  },
                }}
                onClick={() => pasteZoneRef.current?.focus()}
              >
                <Typography variant="caption" color={pasteHint ? "warning.main" : "text.secondary"} fontWeight={pasteHint ? 600 : 400}>
                  {pasteHint || "También podés hacer clic aquí y presionar Ctrl + V (o arrastrar una imagen)"}
                </Typography>
              </Box>

              {manualPreviewUrl && (
                <Box sx={{ mt: 1.5 }}>
                  <img src={manualPreviewUrl} alt="Vista previa local" style={{ maxWidth: "100%", maxHeight: 140, borderRadius: 6, objectFit: "contain" }} />
                </Box>
              )}
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 2, justifyContent: "space-between" }}>
          <Button onClick={handleCloseManualModal} disabled={manualSubmitting}>Cancelar</Button>
          <Stack direction="row" spacing={1.5}>
            <Button
              color="error"
              variant={manualPasoSiNo === "NO" ? "contained" : "outlined"}
              disabled={manualSubmitting}
              onClick={() => {
                setManualPasoSiNo("NO");
                setManualEstadoTarget("error");
                handleConfirmResolverManual("error");
              }}
            >
              {manualSubmitting ? "Guardando..." : "NO (FALLIDO)"}
            </Button>
            <Button
              color="success"
              variant={manualPasoSiNo === "SI" ? "contained" : "outlined"}
              disabled={manualSubmitting}
              onClick={() => {
                setManualPasoSiNo("SI");
                setManualEstadoTarget("ok");
                handleConfirmResolverManual("ok");
              }}
            >
              {manualSubmitting ? "Guardando..." : "SI (EXITOSO)"}
            </Button>
          </Stack>
        </DialogActions>
      </Dialog>

      <Dialog open={evidenceModalOpen} onClose={() => setEvidenceModalOpen(false)} fullWidth maxWidth="md">
        <DialogTitle sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Box>
            <Typography variant="h6" fontWeight={700}>Evidencia Técnica Completa</Typography>
            <Typography variant="caption" color="text.secondary">{evidenceModalPasoNombre}</Typography>
          </Box>
          <IconButton onClick={() => setEvidenceModalOpen(false)}><CloseIcon /></IconButton>
        </DialogTitle>
        <DialogContent dividers>
          <Box sx={{ p: 2, bgcolor: isDark ? "#121212" : "#f8fafc", borderRadius: 2 }}>
            <pre style={{ margin: 0, whiteSpace: "pre-wrap", wordBreak: "break-all" }}>{evidenceModalContent}</pre>
          </Box>
        </DialogContent>
      </Dialog>

      <Dialog open={previewImagenModalOpen} onClose={() => { setPreviewImagenModalOpen(false); setPreviewImagenSrc(""); }} maxWidth="md" fullWidth>
        <DialogTitle sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Typography variant="subtitle1" fontWeight={700}>Captura de Pantalla - Evidencia Visual</Typography>
          <IconButton onClick={() => { setPreviewImagenModalOpen(false); setPreviewImagenSrc(""); }}><CloseIcon /></IconButton>
        </DialogTitle>
        <DialogContent sx={{ p: 2, textAlign: "center" }}>
          {previewImagenSrc && <img src={previewImagenSrc} alt="Evidencia en tamaño completo" style={{ maxWidth: "100%", maxHeight: "75vh", borderRadius: 8, objectFit: "contain" }} />}
        </DialogContent>
      </Dialog>

      {/* MODAL RESOLUCIÓN POR DESARROLLADOR */}
      <Dialog
        open={resolveModalOpen}
        onClose={() => !resolveLoading && setResolveModalOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Stack direction="row" spacing={1} alignItems="center">
            <TaskAltIcon color="success" />
            <Typography variant="h6" fontWeight={700}>
              Marcar Caso Fallido como Resuelto
            </Typography>
          </Stack>
          <IconButton
            size="small"
            disabled={resolveLoading}
            onClick={() => setResolveModalOpen(false)}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>

        <DialogContent dividers>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Indicá brevemente qué se corrigió para que el Tester sepa que esta ejecución está lista para re-testear.
          </Typography>

          {resolveError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {resolveError}
            </Alert>
          )}

          <TextField
            fullWidth
            required
            multiline
            rows={4}
            autoFocus
            label="Comentario de Resolución"
            placeholder="Ej: Corregida validación de montos en endpoint /ordenes. Desplegado en ambiente QA para re-test."
            value={resolveComentario}
            onChange={(e) => {
              setResolveComentario(e.target.value);
              if (resolveError) setResolveError("");
            }}
            disabled={resolveLoading}
          />
        </DialogContent>

        <DialogActions sx={{ p: 2, px: 3, justifyContent: "space-between" }}>
          <Box>
            {ejecucion?.estado_resolucion === "resuelto_dev" && (
              <Button
                color="warning"
                disabled={resolveLoading}
                onClick={async () => {
                  try {
                    setResolveLoading(true);
                    const updated = await resolverEjecucion(ejecucion.id, {
                      comentario: "Reabierto a pendiente",
                      estado_resolucion: "pendiente",
                    });
                    setEjecucion(updated);
                    setResolveModalOpen(false);
                  } catch (err) {
                    setResolveError(err.response?.data?.detail || "No se pudo actualizar el estado.");
                  } finally {
                    setResolveLoading(false);
                  }
                }}
              >
                Volver a Pendiente
              </Button>
            )}
          </Box>
          <Stack direction="row" spacing={1}>
            <Button onClick={() => setResolveModalOpen(false)} disabled={resolveLoading}>
              Cancelar
            </Button>
            <Button
              variant="contained"
              color="success"
              startIcon={resolveLoading ? <CircularProgress size={16} color="inherit" /> : <TaskAltIcon />}
              disabled={resolveLoading || resolveComentario.trim().length < 3}
              onClick={async () => {
                if (resolveComentario.trim().length < 3) {
                  setResolveError("Ingresá un comentario de al menos 3 caracteres.");
                  return;
                }
                try {
                  setResolveLoading(true);
                  setResolveError("");
                  const updated = await resolverEjecucion(ejecucion.id, {
                    comentario: resolveComentario.trim(),
                    estado_resolucion: "resuelto_dev",
                  });
                  setEjecucion(updated);
                  setResolveModalOpen(false);
                } catch (err) {
                  setResolveError(err.response?.data?.detail || "Error al guardar la resolución.");
                } finally {
                  setResolveLoading(false);
                }
              }}
            >
              {resolveLoading ? "Guardando..." : "Confirmar Resuelto"}
            </Button>
          </Stack>
        </DialogActions>
      </Dialog>

      {/* ANOTADOR DE CAPTURAS DE PANTALLA */}
      <ImageAnnotatorModal
        open={annotatorOpen}
        imageUrl={manualPreviewUrl}
        fileName={manualFile?.name || "evidencia.png"}
        onClose={() => setAnnotatorOpen(false)}
        onSave={(annotatedFile) => {
          if (manualPreviewUrl) URL.revokeObjectURL(manualPreviewUrl);
          setManualFile(annotatedFile);
          setManualPreviewUrl(URL.createObjectURL(annotatedFile));
          setAnnotatorOpen(false);
        }}
      />

      {/* CONSOLA DE REPRODUCCIÓN API */}
      <RequestConsoleModal
        open={consoleModalOpen}
        requestJson={selectedPaso?.request_json}
        pasoNombre={selectedPaso?.paso_nombre || ""}
        onClose={() => setConsoleModalOpen(false)}
      />

      {/* MODAL DE AYUDA CONTEXTUAL */}
      <HelpGuideModal
        open={openHelpGuide}
        onClose={() => setOpenHelpGuide(false)}
        title={AYUDA_EJECUCION_CASO.title}
        subtitle={AYUDA_EJECUCION_CASO.subtitle}
        icon={AYUDA_EJECUCION_CASO.icon}
        data={AYUDA_EJECUCION_CASO.data}
      />
    </Box>
  );
}
