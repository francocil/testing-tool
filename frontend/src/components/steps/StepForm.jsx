import React, { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import usePermission from "/src/hooks/usePermission";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  MenuItem,
  Stack,
  Typography,
  Grid,
  Box,
  IconButton,
  Tooltip,
  Paper,
  Tabs,
  Tab,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Switch,
  FormControlLabel,
  Alert,
  Divider,
  Drawer,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Chip,
  CircularProgress,
  List,
  ListItem,
  ListItemText,
  ListItemButton,
  ListItemIcon,
  Autocomplete,
  useTheme
} from "@mui/material";

import CloseIcon from "@mui/icons-material/Close";
import AddIcon from "@mui/icons-material/Add";
import DeleteIcon from "@mui/icons-material/Delete";
import EditIcon from "@mui/icons-material/Edit";
import SendIcon from "@mui/icons-material/Send";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";
import AutoFixHighIcon from "@mui/icons-material/AutoFixHigh";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import PersonIcon from "@mui/icons-material/Person";
import PhoneIcon from "@mui/icons-material/Phone";
import VariableIcon from "@mui/icons-material/DataObject";

import axios from "../../api/axiosClient";
import { getAssertsByPaso, createAssert, updateAssert, deleteAssert } from "../../api/paso_assert";
import { getSnippets } from "../../api/snippets";
import { getUsuarios } from "../../api/usuario";

const BODY_RAW_PLACEHOLDER = '{\n  "email": "admin@gesthaberes.gob.ar",\n  "password": "Admin@Haberes2024!"\n}';
const SQL_QUERY_PLACEHOLDER = 'SELECT id, cuil FROM public.persona_sial WHERE cuil = {{sql_cuil}}';
const PYTHON_SCRIPT_PLACEHOLDER = 'import base64\n# Tu script de prueba personalizada\ncontexto["token_extraido"] = "12345"';

const DEFAULT_SNIPPETS = [
  {
    id: 1,
    categoria: "Autenticación y Seguridad",
    nombre: "Login JWT + Extracción Bearer",
    descripcion: "Obtiene token de /api/login y lo guarda en memoria.",
    cuerpo_paso: {
      nombre: "Autenticación JWT Login",
      tipo: "api",
      parametros_json: {
        headers: [{ key: "Content-Type", value: "application/json" }],
        body_raw: '{\n  "username": "admin",\n  "password": "Secret123!"\n}'
      },
      extraccion_contexto: {
        bearer_token: "$.access_token"
      }
    }
  },
  {
    id: 2,
    categoria: "Autenticación y Seguridad",
    nombre: "Captura Token CSRF y Cookie Laravel",
    descripcion: "Extrae el token CSRF y Set-Cookie de la respuesta del login.",
    cuerpo_paso: {
      nombre: "Obtener Token CSRF",
      tipo: "api",
      parametros_json: {
        headers: []
      },
      extraccion_contexto: {
        csrf_token: "Set-Cookie",
        session_cookie: "Set-Cookie"
      }
    }
  },
  {
    id: 3,
    categoria: "Aserciones QA y Status HTTP",
    nombre: "Validación HTTP 200 OK",
    descripcion: "Assert para comprobar status code 200.",
    cuerpo_paso: {
      nombre: "Validación Status 200",
      tipo: "api"
    }
  }
];

export default function StepForm({ open, onClose, onSave, onSubmit, initialData, casoId, moduloId, proyectoId, casoNombre, totalPasosActuales }) {
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";
  const handleSaveCallback = onSave || onSubmit;

  const { can } = usePermission();
  const isEdit = Boolean(initialData && initialData.id);
  const puedeGuardarPaso = isEdit ? can("paso_editar") : can("paso_crear");
  const puedeCrearApi = can("api_crear");

  const autoOrden = (totalPasosActuales !== undefined && totalPasosActuales !== null && !isNaN(totalPasosActuales))
    ? Number(totalPasosActuales) + 1
    : 1;

  const routeParams = useParams();
  const [resolvedScope, setResolvedScope] = useState({
    proyecto_id: proyectoId || (routeParams?.id ? Number(routeParams.id) : null),
    modulo_id: moduloId || (routeParams?.moduloId ? Number(routeParams.moduloId) : null),
    caso_id: casoId || (routeParams?.casoId ? Number(routeParams.casoId) : null),
    caso_nombre: casoNombre || "",
  });

  useEffect(() => {
    const p = proyectoId || (routeParams?.id ? Number(routeParams.id) : null);
    const m = moduloId || (routeParams?.moduloId ? Number(routeParams.moduloId) : null);
    const c = casoId || (routeParams?.casoId ? Number(routeParams.casoId) : null);

    if (c && (!p || !m)) {
      axios.get(`/casos-prueba/${c}`)
        .then((res) => {
          if (res.data) {
            setResolvedScope({
              proyecto_id: p || res.data.proyecto_id || null,
              modulo_id: m || res.data.modulo_id || null,
              caso_id: c,
              caso_nombre: res.data.nombre || casoNombre || "",
            });
          }
        })
        .catch((err) => console.warn("No se pudo obtener alcance del caso:", err));
    } else {
      setResolvedScope({
        proyecto_id: p,
        modulo_id: m,
        caso_id: c,
        caso_nombre: casoNombre || "",
      });
    }
  }, [open, casoId, moduloId, proyectoId, casoNombre, routeParams]);

  const [form, setForm] = useState({
    nombre: "",
    descripcion: "",
    url: "",
    detalle_adicional: "",
    orden: autoOrden,
    tipo: "manual",
    api_id: "",
    codigo_fuente: "",
    parametros_json: {
      headers: [],
      query_params: [],
      body_raw: "",
      db_host: "",
      db_port: "",
      db_name: "",
      db_user: "",
      db_password: "",
      benchmark_iteraciones: 1,
      benchmark_concurrencia: 1,
      sql_explain_analyze: false,
      ui_url: "",
      ui_network_filter: "",
      ui_timeout_ms: 15000,
      ui_capturar_pantalla: true,
      ui_acciones: []
    },
    extraccion_contexto: {}
  });

  const normalizeTipo = (rawTipo) => {
    if (rawTipo === "automatico") return "api";
    if (!rawTipo) return "api";
    return rawTipo;
  };

  const denormalizeTipo = (uiTipo) => {
    if (uiTipo === "api") return "automatico";
    return uiTipo;
  };

  const [apiTab, setApiTab] = useState(0);
  const [headers, setHeaders] = useState([]);
  const [queryParams, setQueryParams] = useState([]);
  const [extraccionList, setExtraccionList] = useState([]);

  const [apis, setApis] = useState([]);
  const [openNewApiDialog, setOpenNewApiDialog] = useState(false);
  const [apiForm, setApiForm] = useState({
    nombre: "",
    base_url: "http://10.6.149.172:8000",
    endpoint: "",
    metodo: "POST",
    descripcion: ""
  });
  const [apiSaving, setApiSaving] = useState(false);
  const [apiError, setApiError] = useState("");

  const [asserts, setAsserts] = useState([]);
  const [assertForm, setAssertForm] = useState({
    tipo: "status_code",
    expresion: "",
    operador: "equals",
    valor_esperado: "200",
    responsable_nombre: "",
    responsable_telefono: "",
    mensaje_error: ""
  });
  const [editingAssertId, setEditingAssertId] = useState(null);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [openHelp, setOpenHelp] = useState(false);
  const [snippets, setSnippets] = useState([]);
  const [snippetsLoading, setSnippetsLoading] = useState(false);
  const [usuariosLista, setUsuariosLista] = useState([]);

  const fetchApis = async () => {
    try {
      const res = await axios.get("/apis/");
      setApis(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.warn("No se pudieron cargar las APIs del catálogo:", err);
      setApis([]);
    }
  };

  const fetchSnippetsData = async () => {
    setSnippetsLoading(true);
    try {
      const data = await getSnippets();
      setSnippets(Array.isArray(data) && data.length > 0 ? data : DEFAULT_SNIPPETS);
    } catch (err) {
      console.warn("Usando snippets por defecto:", err);
      setSnippets(DEFAULT_SNIPPETS);
    } finally {
      setSnippetsLoading(false);
    }
  };

  const fetchUsuariosData = async () => {
    try {
      const data = await getUsuarios();
      setUsuariosLista(Array.isArray(data) ? data : []);
    } catch (err) {
      console.warn("Error cargando lista de usuarios:", err);
      setUsuariosLista([]);
    }
  };

  useEffect(() => {
    if (open) {
      fetchApis();
      fetchSnippetsData();
      fetchUsuariosData();
    }
  }, [open]);

  useEffect(() => {
    if (open && initialData) {
      const baseData = initialData;
      const pj = baseData.parametros_json || {};

      setForm({
        nombre: baseData.nombre || "",
        descripcion: baseData.descripcion || "",
        url: baseData.url || "",
        detalle_adicional: baseData.detalle_adicional || "",
        orden: baseData.orden || autoOrden,
        tipo: normalizeTipo(baseData.tipo),
        api_id: baseData.api_id !== null && baseData.api_id !== undefined ? String(baseData.api_id) : "",
        codigo_fuente: baseData.codigo_fuente || "",
        parametros_json: {
          headers: Array.isArray(pj.headers) ? pj.headers : [],
          query_params: Array.isArray(pj.query_params) ? pj.query_params : [],
          body_raw: pj.body_raw || "",
          db_host: pj.db_host || "",
          db_port: pj.db_port || "",
          db_name: pj.db_name || "",
          db_user: pj.db_user || "",
          db_password: pj.db_password || "",
          benchmark_iteraciones: Number(pj.benchmark_iteraciones) || 1,
          benchmark_concurrencia: Number(pj.benchmark_concurrencia) || 1,
          sql_explain_analyze: Boolean(pj.sql_explain_analyze),
          ui_url: pj.ui_url || "",
          ui_network_filter: pj.ui_network_filter || "",
          ui_timeout_ms: Number(pj.ui_timeout_ms) || 15000,
          ui_capturar_pantalla: pj.ui_capturar_pantalla !== false,
          ui_acciones: Array.isArray(pj.ui_acciones) ? pj.ui_acciones : []
        },
        extraccion_contexto: baseData.extraccion_contexto || {}
      });

      setHeaders(Array.isArray(pj.headers) ? pj.headers : []);
      setQueryParams(Array.isArray(pj.query_params) ? pj.query_params : []);

      const extObj = baseData.extraccion_contexto || {};
      const mappedExt = Object.entries(extObj).map(([k, v]) => ({
        variable_destino: k,
        jsonpath_header: v
      }));
      setExtraccionList(mappedExt);

      if (baseData.id) {
        fetchAsserts(baseData.id);
      }
    } else if (open) {
      setForm({
        nombre: "",
        descripcion: "",
        url: "",
        detalle_adicional: "",
        orden: autoOrden,
        tipo: "manual",
        api_id: "",
        codigo_fuente: "",
        parametros_json: {
          headers: [],
          query_params: [],
          body_raw: "",
          db_host: "",
          db_port: "",
          db_name: "",
          db_user: "",
          db_password: "",
          benchmark_iteraciones: 1,
          benchmark_concurrencia: 1,
          sql_explain_analyze: false,
          ui_url: "",
          ui_network_filter: "",
          ui_timeout_ms: 15000,
          ui_capturar_pantalla: true,
          ui_acciones: []
        },
        extraccion_contexto: {}
      });
      setHeaders([]);
      setQueryParams([]);
      setExtraccionList([]);
      setAsserts([]);
    }
  }, [initialData, open, totalPasosActuales]);

  const fetchAsserts = async (pasoId) => {
    try {
      const res = await getAssertsByPaso(pasoId);
      const fetched = Array.isArray(res) ? res : (res && res.data ? res.data : []);
      setAsserts(fetched);
    } catch (err) {
      console.warn("Error cargando aserciones:", err);
      setAsserts([]);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleDbParamChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({
      ...prev,
      parametros_json: {
        ...prev.parametros_json,
        [name]: value
      }
    }));
  };

  const [bodyJsonError, setBodyJsonError] = useState("");

  const handleFormatBodyJson = () => {
    const raw = (form.parametros_json?.body_raw || "").trim();
    if (!raw) {
      setBodyJsonError("");
      return;
    }
    try {
      // Preserva variables {{var}} sin comillas (ej: "id": {{tramite_id}}) durante el parseo
      const placeholders = [];
      const sanitized = raw.replace(/:\s*(\{\{[^{}]+\}\})/g, (_, token) => {
        const idx = placeholders.length;
        placeholders.push(token);
        return `: "__QA_VAR_${idx}__"`;
      });
      const parsed = JSON.parse(sanitized);
      let formatted = JSON.stringify(parsed, null, 2);
      placeholders.forEach((token, idx) => {
        formatted = formatted.replace(`"__QA_VAR_${idx}__"`, token);
      });
      setForm((prev) => ({
        ...prev,
        parametros_json: {
          ...prev.parametros_json,
          body_raw: formatted,
        },
      }));
      setBodyJsonError("");
    } catch (err) {
      setBodyJsonError(`JSON inválido: ${err.message}`);
    }
  };

  const handleHttpBodyChange = (e) => {
    if (bodyJsonError) setBodyJsonError("");
    const val = e.target.value;
    setForm((prev) => ({
      ...prev,
      parametros_json: {
        ...prev.parametros_json,
        body_raw: val
      }
    }));
  };

  const handleAddHeader = () => setHeaders([...headers, { key: "", value: "" }]);
  const handleHeaderChange = (index, field, val) => {
    const updated = [...headers];
    updated[index][field] = val;
    setHeaders(updated);
  };
  const handleRemoveHeader = (index) => setHeaders(headers.filter((_, i) => i !== index));

  const handleAddQueryParam = () => setQueryParams([...queryParams, { key: "", value: "" }]);
  const handleQueryParamChange = (index, field, val) => {
    const updated = [...queryParams];
    updated[index][field] = val;
    setQueryParams(updated);
  };
  const handleRemoveQueryParam = (index) => setQueryParams(queryParams.filter((_, i) => i !== index));

  const handleAddExtraccionRow = () => {
    setExtraccionList([...extraccionList, { variable_destino: "", jsonpath_header: "" }]);
  };
  const handleExtraccionChange = (index, field, val) => {
    const updated = [...extraccionList];
    updated[index][field] = val;
    setExtraccionList(updated);
  };
  const handleRemoveExtraccionRow = (index) => {
    setExtraccionList(extraccionList.filter((_, i) => i !== index));
  };

  const handleSaveNewApi = async () => {
    if (!apiForm.nombre.trim() || !apiForm.endpoint.trim()) {
      setApiError("El nombre y el endpoint son obligatorios.");
      return;
    }
    setApiSaving(true);
    setApiError("");
    try {
      const formattedEndpoint = apiForm.endpoint.startsWith("/") ? apiForm.endpoint : `/${apiForm.endpoint}`;
      const payload = {
        nombre: apiForm.nombre.trim(),
        base_url: apiForm.base_url.trim(),
        endpoint: formattedEndpoint,
        metodo: apiForm.metodo,
        descripcion: apiForm.descripcion,
        proyecto_id: resolvedScope.proyecto_id ? Number(resolvedScope.proyecto_id) : null,
        modulo_id: resolvedScope.modulo_id ? Number(resolvedScope.modulo_id) : null,
        caso_id: resolvedScope.caso_id ? Number(resolvedScope.caso_id) : null,
      };
      const res = await axios.post("/apis/", payload);
      const newApi = res.data;
      setApis((prev) => [...prev, newApi]);
      setForm((prev) => ({ ...prev, api_id: String(newApi.id) }));
      setOpenNewApiDialog(false);
      setApiForm({
        nombre: "",
        base_url: "http://10.6.149.172:8000",
        endpoint: "",
        metodo: "POST",
        descripcion: ""
      });
    } catch (err) {
      console.error("Error al registrar nueva API:", err);
      setApiError(err.response?.data?.detail || "No se pudo crear la API. Verifica los datos.");
    } finally {
      setApiSaving(false);
    }
  };

  const handleSaveAssert = async () => {
    if (!assertForm.valor_esperado && assertForm.tipo !== "body_contains") {
      alert("Ingrese el valor esperado para el assert.");
      return;
    }
    if (initialData?.id) {
      try {
        if (editingAssertId) {
          await updateAssert(editingAssertId, { ...assertForm, paso_id: initialData.id });
        } else {
          await createAssert({
            ...assertForm,
            paso_id: initialData.id,
            orden: asserts.length + 1
          });
        }
        await fetchAsserts(initialData.id);
      } catch (err) {
        console.error("Error al guardar assert:", err);
      }
    } else {
      if (editingAssertId) {
        setAsserts(asserts.map((a) => (a.id === editingAssertId ? { ...assertForm, id: editingAssertId } : a)));
      } else {
        setAsserts([...asserts, { ...assertForm, id: Date.now(), orden: asserts.length + 1 }]);
      }
    }
    setAssertForm({
      tipo: "status_code",
      expresion: "",
      operador: "equals",
      valor_esperado: "200",
      responsable_nombre: "",
      responsable_telefono: "",
      mensaje_error: ""
    });
    setEditingAssertId(null);
  };

  const handleEditAssert = (a) => {
    setEditingAssertId(a.id);
    setAssertForm({
      tipo: a.tipo || "status_code",
      expresion: a.expresion || "",
      operador: a.operador || "equals",
      valor_esperado: a.valor_esperado || "",
      responsable_nombre: a.responsable_nombre || "",
      responsable_telefono: a.responsable_telefono || "",
      mensaje_error: a.mensaje_error || ""
    });
  };

  const handleDeleteAssert = async (id) => {
    if (initialData?.id && typeof id === "number" && id < 1000000000) {
      try {
        await deleteAssert(id);
        await fetchAsserts(initialData.id);
      } catch (err) {
        console.error("Error al eliminar assert:", err);
      }
    } else {
      setAsserts(asserts.filter((a) => a.id !== id));
    }
  };

  const handleApplySnippet = (snippet) => {
    if (snippet.cuerpo_paso) {
      const cp = snippet.cuerpo_paso;
      if (cp.nombre) setForm((prev) => ({ ...prev, nombre: cp.nombre }));
      if (cp.tipo) setForm((prev) => ({ ...prev, tipo: normalizeTipo(cp.tipo) }));
      if (cp.parametros_json) {
        if (Array.isArray(cp.parametros_json.headers)) setHeaders(cp.parametros_json.headers);
        if (cp.parametros_json.body_raw) {
          setForm((prev) => ({
            ...prev,
            parametros_json: { ...prev.parametros_json, body_raw: cp.parametros_json.body_raw }
          }));
        }
      }
      if (cp.extraccion_contexto) {
        const mappedExt = Object.entries(cp.extraccion_contexto).map(([k, v]) => ({
          variable_destino: k,
          jsonpath_header: v
        }));
        setExtraccionList(mappedExt);
      }
    } else if (snippet.tipo || snippet.tipo_assert) {
      setAssertForm({
        tipo: snippet.tipo || snippet.tipo_assert || "status_code",
        expresion: snippet.expresion || "",
        operador: snippet.operador || "equals",
        valor_esperado: snippet.valor_esperado || "200",
        responsable_nombre: "",
        responsable_telefono: "",
        mensaje_error: ""
      });
    }
    setDrawerOpen(false);
  };

  const handleSubmit = () => {
    if (!puedeGuardarPaso) {
      alert(`No poseés permisos para ${isEdit ? "modificar" : "crear"} pasos de prueba (requiere permiso '${isEdit ? "paso_editar" : "paso_crear"}').`);
      return;
    }

    if (!form.nombre.trim()) {
      alert("El nombre del paso es obligatorio.");
      return;
    }

    const extObj = {};
    extraccionList.forEach((item) => {
      if (item.variable_destino && item.variable_destino.trim() !== "") {
        const cleanVar = item.variable_destino.replace(/\\/g, "").trim();
        extObj[cleanVar] = item.jsonpath_header ? item.jsonpath_header.trim() : "Set-Cookie";
      }
    });

    const finalPayload = {
      ...form,
      tipo: denormalizeTipo(form.tipo),
      caso_id: casoId,
      api_id: form.tipo === "api" && form.api_id !== "" ? Number(form.api_id) : null,
      parametros_json: {
        ...form.parametros_json,
        headers: headers.filter((h) => h.key.trim() !== ""),
        query_params: queryParams.filter((q) => q.key.trim() !== "")
      },
      extraccion_contexto: extObj,
      asserts_memoria: asserts
    };

    if (typeof handleSaveCallback === "function") {
      handleSaveCallback(finalPayload);
    } else {
      console.warn("No se especificó función de callback (onSave / onSubmit) válida.");
    }
  };

  const activeSnippetsGrouped = snippets.reduce((acc, sn) => {
    const cat = sn.categoria || "General";
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(sn);
    return acc;
  }, {});

  return (
    <>
      <Dialog
        open={open}
        onClose={onClose}
        fullWidth
        maxWidth="md"
        PaperProps={{
          sx: {
            borderRadius: 3,
            backdropFilter: "blur(12px)",
            bgcolor: isDark ? "rgba(15, 15, 15, 0.95)" : "rgba(255, 255, 255, 0.95)"
          }
        }}
      >
        <DialogTitle
          component="div"
          sx={{
            fontWeight: 700,
            p: 2.5,
            pb: 1.5,
            borderBottom: "1px solid rgba(0,0,0,0.08)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center"
          }}
        >
          <Box display="flex" alignItems="center" gap={1.5}>
            <Chip label={"Paso #" + form.orden} color="primary" size="small" sx={{ fontWeight: "bold" }} />
            <Typography variant="h6" fontWeight={700}>
              {initialData ? "Editar Configuración del Paso" : "Nuevo Paso de Prueba"}
            </Typography>
          </Box>
          <Stack direction="row" spacing={1} alignItems="center">
            <Tooltip title="Guía Contextual de Ayuda">
              <IconButton color="info" onClick={() => setOpenHelp(true)}>
                <HelpOutlineIcon />
              </IconButton>
            </Tooltip>
            <IconButton onClick={onClose} size="small">
              <CloseIcon />
            </IconButton>
          </Stack>
        </DialogTitle>

        <DialogContent dividers sx={{ p: 3 }}>
          <Stack spacing={2.5}>
            {!puedeGuardarPaso && (
              <Alert severity="warning" sx={{ borderRadius: 2 }}>
                <strong>Modo Solo Lectura:</strong> No poseés permisos para {isEdit ? "modificar" : "crear"} pasos de prueba (requiere permiso <code>{isEdit ? "paso_editar" : "paso_crear"}</code>). Puedes visualizar los parámetros técnicos pero no podrás guardar cambios.
              </Alert>
            )}

            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 4 }}>
                <TextField
                  select
                  fullWidth
                  size="small"
                  label="Naturaleza del Paso"
                  name="tipo"
                  value={form.tipo}
                  onChange={handleChange}
                >
                  <MenuItem value="manual">📋 Verificación Manual (Checklist)</MenuItem>
                  <MenuItem value="api">⚡ Llamada API (Automático Real)</MenuItem>
                  <MenuItem value="simulado">🎭 Ejecución Simulada (Mock API)</MenuItem>
                  <MenuItem value="sql">🔌 Consulta / Comando SQL BD</MenuItem>
                  <MenuItem value="script">🐍 Script Python Personalizado</MenuItem>
                  <MenuItem value="ui_playwright">🌐 Navegador / UI Real (Playwright)</MenuItem>
                </TextField>
              </Grid>
              <Grid size={{ xs: 12, sm: 8 }}>
                <TextField
                  fullWidth
                  size="small"
                  label="Nombre del Paso"
                  name="nombre"
                  placeholder="ej: Obtener Token CSRF y Cookie de Sesión"
                  value={form.nombre}
                  onChange={handleChange}
                  inputProps={{ spellCheck: true, lang: "es" }}
                  required
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 4 }}>
                <TextField
                  fullWidth
                  type="number"
                  size="small"
                  label="Orden de Ejecución"
                  name="orden"
                  value={form.orden}
                  onChange={handleChange}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 8 }}>
                <TextField
                  fullWidth
                  size="small"
                  label="Descripción u Objetivo QA"
                  name="descripcion"
                  placeholder="Descripción detallada de lo que valida este paso..."
                  value={form.descripcion}
                  onChange={handleChange}
                  inputProps={{ spellCheck: true, lang: "es" }}
                />
              </Grid>
              <Grid size={{ xs: 12 }}>
                <TextField
                  fullWidth
                  size="small"
                  label="URL (Opcional)"
                  name="url"
                  placeholder="ej: https://sistema.gob.ar/modulo/opcion o http://localhost:5173/..."
                  value={form.url || ""}
                  onChange={handleChange}
                />
              </Grid>
              <Grid size={{ xs: 12 }}>
                <TextField
                  fullWidth
                  multiline
                  minRows={2}
                  maxRows={4}
                  size="small"
                  label="Detalle Adicional (Opcional)"
                  name="detalle_adicional"
                  placeholder="Información adicional no obligatoria, notas técnicas para el desarrollador, datos de prueba o precondiciones..."
                  value={form.detalle_adicional || ""}
                  onChange={handleChange}
                  inputProps={{ spellCheck: true, lang: "es" }}
                />
              </Grid>
            </Grid>

            {form.tipo === "api" && (
              <Box sx={{ border: "1px solid rgba(0, 92, 162, 0.15)", borderRadius: 2.5, p: 2, bgcolor: isDark ? "rgba(255,255,255,0.02)" : "rgba(0, 92, 162, 0.02)" }}>
                <Grid container spacing={1.5} alignItems="flex-start" sx={{ mb: 2 }}>
                  <Grid size={{ xs: 12, sm: 9 }}>
                    <TextField
                      select
                      fullWidth
                      size="small"
                      label="API Vinculada / Catálogo REST"
                      name="api_id"
                      value={form.api_id}
                      onChange={handleChange}
                      helperText="Selecciona un endpoint pre-configurado o deja libre para URL directa."
                    >
                      <MenuItem value="">
                        <em>-- Ninguna (Ingreso Directo de URL) --</em>
                      </MenuItem>
                      {apis.map((a) => (
                        <MenuItem key={a.id} value={String(a.id)}>
                          <strong>[{a.metodo}]</strong> {a.nombre} ({a.endpoint})
                        </MenuItem>
                      ))}
                    </TextField>
                  </Grid>
                  <Grid size={{ xs: 12, sm: 3 }}>
                    <Tooltip title={!puedeCrearApi ? "No poseés permiso para registrar nuevas APIs (requiere 'api_crear')" : ""}>
                      <span>
                        <Button
                          fullWidth
                          variant="outlined"
                          color="primary"
                          startIcon={<AddIcon />}
                          onClick={() => setOpenNewApiDialog(true)}
                          disabled={!puedeCrearApi}
                          sx={{ height: 40 }}
                        >
                          + Nueva API
                        </Button>
                      </span>
                    </Tooltip>
                  </Grid>
                </Grid>

                <Box sx={{ border: "1px solid rgba(0, 92, 162, 0.15)", borderRadius: 3, p: 2 }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1.5, color: "primary.main" }}>
                    🌐 Parámetros de Red y Captura de Contexto
                  </Typography>
                  <Tabs value={apiTab} onChange={(e, v) => setApiTab(v)} sx={{ borderBottom: 1, borderColor: "divider", mb: 2 }}>
                    <Tab label="Headers HTTP" />
                    <Tab label="Query Params" />
                    <Tab label="Body Raw / JSON" />
                    <Tab label="EXTRACCIÓN DE CONTEXTO" sx={{ fontWeight: "bold", color: "secondary.main" }} />
                  </Tabs>

                  {apiTab === 0 && (
                    <Box>
                      <Table size="small" sx={{ mb: 1.5 }}>
                        <TableHead sx={{ bgcolor: "rgba(0, 92, 162, 0.05)" }}>
                          <TableRow>
                            <TableCell>Clave Header (Key)</TableCell>
                            <TableCell>Valor (Soporta {"{{variable}}"})</TableCell>
                            <TableCell width={50} align="center">Acción</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {headers.map((h, i) => (
                            <TableRow key={i}>
                              <TableCell>
                                <TextField
                                  size="small"
                                  fullWidth
                                  placeholder="ej: X-CSRF-TOKEN"
                                  value={h.key}
                                  onChange={(e) => handleHeaderChange(i, "key", e.target.value)}
                                />
                              </TableCell>
                              <TableCell>
                                <TextField
                                  size="small"
                                  fullWidth
                                  placeholder="ej: {{csrf_token}}"
                                  value={h.value}
                                  onChange={(e) => handleHeaderChange(i, "value", e.target.value)}
                                />
                              </TableCell>
                              <TableCell align="center">
                                <IconButton size="small" color="error" onClick={() => handleRemoveHeader(i)}>
                                  <DeleteIcon fontSize="small" />
                                </IconButton>
                              </TableCell>
                            </TableRow>
                          ))}
                          {headers.length === 0 && (
                            <TableRow>
                              <TableCell colSpan={3} align="center" sx={{ py: 2, opacity: 0.6, fontStyle: "italic" }}>
                                No hay encabezados configurados.
                              </TableCell>
                            </TableRow>
                          )}
                        </TableBody>
                      </Table>
                      <Button size="small" startIcon={<AddIcon />} onClick={handleAddHeader}>
                        Agregar Header
                      </Button>
                    </Box>
                  )}

                  {apiTab === 1 && (
                    <Box>
                      <Table size="small" sx={{ mb: 1.5 }}>
                        <TableHead sx={{ bgcolor: "rgba(0, 92, 162, 0.05)" }}>
                          <TableRow>
                            <TableCell>Parámetro (Key)</TableCell>
                            <TableCell>Valor</TableCell>
                            <TableCell width={50} align="center">Acción</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {queryParams.map((q, i) => (
                            <TableRow key={i}>
                              <TableCell>
                                <TextField
                                  size="small"
                                  fullWidth
                                  placeholder="ej: page"
                                  value={q.key}
                                  onChange={(e) => handleQueryParamChange(i, "key", e.target.value)}
                                />
                              </TableCell>
                              <TableCell>
                                <TextField
                                  size="small"
                                  fullWidth
                                  placeholder="ej: 1"
                                  value={q.value}
                                  onChange={(e) => handleQueryParamChange(i, "value", e.target.value)}
                                />
                              </TableCell>
                              <TableCell align="center">
                                <IconButton size="small" color="error" onClick={() => handleRemoveQueryParam(i)}>
                                  <DeleteIcon fontSize="small" />
                                </IconButton>
                              </TableCell>
                            </TableRow>
                          ))}
                          {queryParams.length === 0 && (
                            <TableRow>
                              <TableCell colSpan={3} align="center" sx={{ py: 2, opacity: 0.6, fontStyle: "italic" }}>
                                No hay parámetros de consulta configurados.
                              </TableCell>
                            </TableRow>
                          )}
                        </TableBody>
                      </Table>
                      <Button size="small" startIcon={<AddIcon />} onClick={handleAddQueryParam}>
                        Agregar Query Param
                      </Button>
                    </Box>
                  )}

                  {apiTab === 2 && (
                    <Box>
                      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={0.75}>
                        <Typography variant="caption" fontWeight={700} color="text.secondary">
                          Body / Payload (JSON)
                        </Typography>
                        <Tooltip title="Formatear JSON (Auto-indentar)">
                          <IconButton
                            size="small"
                            color="primary"
                            onClick={handleFormatBodyJson}
                          >
                            <AutoFixHighIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </Stack>
                      <TextField
                        fullWidth
                        multiline
                        rows={5}
                        size="small"
                        placeholder={BODY_RAW_PLACEHOLDER}
                        value={form.parametros_json.body_raw}
                        onChange={handleHttpBodyChange}
                        error={Boolean(bodyJsonError)}
                        inputProps={{ spellCheck: false, style: { fontFamily: "monospace" } }}
                        helperText={
                          bodyJsonError ||
                          "Soporta sintaxis JSONPath e inyección de variables dinámicas mediante {{variable}}."
                        }
                      />
                    </Box>
                  )}

                  {apiTab === 3 && (
                    <Paper variant="outlined" sx={{ p: 2, bgcolor: isDark ? "rgba(255,255,255,0.03)" : "#f8fafc" }}>
                      <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
                        <Typography variant="subtitle2" fontWeight={700} color="primary">
                          📥 Reglas de Extracción de Variables para Pasos Posteriores
                        </Typography>
                        <Chip label="Automático en Ejecución" color="secondary" size="small" variant="outlined" />
                      </Box>
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                        Defina aquí las variables que desea capturar automáticamente de la respuesta de este paso para utilizarlas en pasos posteriores.
                      </Typography>
                      {extraccionList.map((item, i) => (
                        <Grid container spacing={1.5} key={i} alignItems="center" sx={{ mb: 1.5 }}>
                          <Grid size={{ xs: 12, sm: 5 }}>
                            <TextField
                              size="small"
                              fullWidth
                              label="Nombre Variable Destino"
                              placeholder="Ej: csrf_token o session_cookie"
                              value={item.variable_destino}
                              onChange={(e) => handleExtraccionChange(i, "variable_destino", e.target.value)}
                            />
                          </Grid>
                          <Grid size={{ xs: 12, sm: 6 }}>
                            <TextField
                              size="small"
                              fullWidth
                              label="JSONPath de la Respuesta o Nombre de Header"
                              placeholder="Ej: $.token o Set-Cookie o X-CSRF-TOKEN"
                              value={item.jsonpath_header}
                              onChange={(e) => handleExtraccionChange(i, "jsonpath_header", e.target.value)}
                            />
                          </Grid>
                          <Grid size={{ xs: 12, sm: 1 }}>
                            <IconButton size="small" color="error" onClick={() => handleRemoveExtraccionRow(i)}>
                              <DeleteIcon fontSize="small" />
                            </IconButton>
                          </Grid>
                        </Grid>
                      ))}
                      <Button size="small" variant="outlined" startIcon={<AddIcon />} onClick={handleAddExtraccionRow} sx={{ mt: 1 }}>
                        Agregar Regla de Extracción
                      </Button>
                    </Paper>
                  )}
                </Box>

                {/* MODO BENCHMARK / CARGA HTTP (ETAPA 1) */}
                <Paper
                  variant="outlined"
                  sx={{
                    mt: 2,
                    p: 2,
                    borderRadius: 2,
                    bgcolor: isDark ? "rgba(132, 207, 237, 0.04)" : "rgba(0, 92, 162, 0.03)",
                    borderColor: (form.parametros_json.benchmark_iteraciones || 1) > 1 ? "primary.main" : "divider",
                  }}
                >
                  <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
                    <Typography variant="subtitle2" fontWeight={700} color="primary">
                      ⚡ Modo Benchmark / Prueba de Carga HTTP (Opcional)
                    </Typography>
                    <Chip
                      size="small"
                      color={(form.parametros_json.benchmark_iteraciones || 1) > 1 ? "primary" : "default"}
                      variant="outlined"
                      label={
                        (form.parametros_json.benchmark_iteraciones || 1) > 1
                          ? `Activo (${form.parametros_json.benchmark_iteraciones} req × ${form.parametros_json.benchmark_concurrencia || 1} hilos)`
                          : "Ejecución simple (1 petición)"
                      }
                    />
                  </Stack>
                  <Typography variant="caption" color="text.secondary" display="block" mb={1.5}>
                    Dejá <strong>1</strong> para una llamada normal. Si ponés más de 1 iteración, el motor calcula automáticamente <strong>Min, Promedio, P50, P95, Máx, RPS y % Error</strong> (incluidos en el Reporte PDF y evaluables con Asserts <code>response_time_ms</code>).
                  </Typography>
                  <Grid container spacing={2}>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <TextField
                        label="Iteraciones (Total de peticiones)"
                        type="number"
                        size="small"
                        fullWidth
                        inputProps={{ min: 1, max: 200 }}
                        value={form.parametros_json.benchmark_iteraciones ?? 1}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            parametros_json: {
                              ...prev.parametros_json,
                              benchmark_iteraciones: Math.max(1, Math.min(200, Number(e.target.value) || 1)),
                            },
                          }))
                        }
                        helperText="1 = normal | 2 a 200 = modo Benchmark"
                      />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <TextField
                        label="Concurrencia (Hilos simultáneos)"
                        type="number"
                        size="small"
                        fullWidth
                        inputProps={{ min: 1, max: 20 }}
                        disabled={(form.parametros_json.benchmark_iteraciones || 1) <= 1}
                        value={form.parametros_json.benchmark_concurrencia ?? 1}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            parametros_json: {
                              ...prev.parametros_json,
                              benchmark_concurrencia: Math.max(1, Math.min(20, Number(e.target.value) || 1)),
                            },
                          }))
                        }
                        helperText="Cantidad de usuarios/peticiones en paralelo (máx. 20)"
                      />
                    </Grid>
                  </Grid>
                </Paper>
              </Box>
            )}

            {form.tipo === "ui_playwright" && (
              <Paper
                variant="outlined"
                sx={{
                  p: 2.5,
                  borderRadius: 2.5,
                  borderColor: "info.main",
                  bgcolor: isDark ? "rgba(132, 207, 237, 0.04)" : "rgba(0, 92, 162, 0.02)",
                }}
              >
                <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" alignItems={{ xs: "flex-start", sm: "center" }} spacing={1} mb={2}>
                  <Typography variant="subtitle2" fontWeight={700} color="primary">
                    🌐 Automatización de Navegador / UI Real (Playwright Chromium Headless)
                  </Typography>
                  <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                    <Button
                      size="small"
                      variant="outlined"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          parametros_json: {
                            ...prev.parametros_json,
                            ui_network_filter: "/livewire",
                            ui_acciones: [
                              { tipo: "wait_selector", selector: "input[type='search']", valor: "", delay_ms: 0 },
                              { tipo: "reset_network_counter", selector: "", valor: "", delay_ms: 0 },
                              { tipo: "type", selector: "input[type='search']", valor: "administrac", delay_ms: 40 },
                              { tipo: "wait_ms", selector: "", valor: "1000", delay_ms: 0 },
                              { tipo: "assert_text", selector: "table tbody", valor: "administrac", delay_ms: 0 },
                            ],
                          },
                        }))
                      }
                    >
                      ⚡ Plantilla Debounce
                    </Button>
                    <Button
                      size="small"
                      variant="outlined"
                      color="secondary"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          parametros_json: {
                            ...prev.parametros_json,
                            ui_acciones: [
                              { tipo: "fill", selector: "input[type='email']", valor: "usuario@gob.ar", delay_ms: 0 },
                              { tipo: "fill", selector: "input[type='password']", valor: "Clave123!", delay_ms: 0 },
                              { tipo: "click", selector: "button[type='submit']", valor: "", delay_ms: 0 },
                              { tipo: "wait_ms", selector: "", valor: "1500", delay_ms: 0 },
                            ],
                          },
                        }))
                      }
                    >
                      🔐 Plantilla Login UI
                    </Button>
                  </Stack>
                </Stack>

                <Grid container spacing={1.5} mb={2}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      label="URL Inicial del Navegador"
                      size="small"
                      fullWidth
                      placeholder="https://sag.mecontuc.gob.ar/admin/login"
                      value={form.parametros_json.ui_url || ""}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          parametros_json: { ...prev.parametros_json, ui_url: e.target.value },
                        }))
                      }
                      helperText="Soporta {{base_url}} y variables de contexto."
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 3 }}>
                    <TextField
                      label="Filtro Red XHR/Fetch"
                      size="small"
                      fullWidth
                      placeholder="ej: /livewire o /api/"
                      value={form.parametros_json.ui_network_filter || ""}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          parametros_json: { ...prev.parametros_json, ui_network_filter: e.target.value },
                        }))
                      }
                      helperText="Vacío = cuenta todas las XHR/Fetch"
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 3 }}>
                    <TextField
                      label="Timeout por acción (ms)"
                      type="number"
                      size="small"
                      fullWidth
                      inputProps={{ min: 2000, max: 60000 }}
                      value={form.parametros_json.ui_timeout_ms ?? 15000}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          parametros_json: { ...prev.parametros_json, ui_timeout_ms: Number(e.target.value) || 15000 },
                        }))
                      }
                    />
                  </Grid>
                  <Grid size={{ xs: 12 }}>
                    <FormControlLabel
                      control={
                        <Switch
                          color="primary"
                          checked={form.parametros_json.ui_capturar_pantalla !== false}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              parametros_json: { ...prev.parametros_json, ui_capturar_pantalla: e.target.checked },
                            }))
                          }
                        />
                      }
                      label="📸 Capturar pantalla automáticamente al finalizar (se adjunta como evidencia y en el Reporte PDF)"
                    />
                  </Grid>
                </Grid>

                <Typography variant="caption" fontWeight={700} color="primary" display="block" mb={1}>
                  Secuencia de Acciones en el Navegador (en orden):
                </Typography>

                <Stack spacing={1.25} mb={1.5}>
                  {(form.parametros_json.ui_acciones || []).map((act, idx) => (
                    <Grid container spacing={1} key={idx} alignItems="center">
                      <Grid size={{ xs: 12, sm: 3 }}>
                        <TextField
                          select
                          size="small"
                          fullWidth
                          label={`#${idx + 1} Acción`}
                          value={act.tipo || "click"}
                          onChange={(e) => {
                            const next = [...(form.parametros_json.ui_acciones || [])];
                            next[idx] = { ...next[idx], tipo: e.target.value };
                            setForm((prev) => ({
                              ...prev,
                              parametros_json: { ...prev.parametros_json, ui_acciones: next },
                            }));
                          }}
                        >
                          <MenuItem value="goto">Ir a URL (goto)</MenuItem>
                          <MenuItem value="fill">Completar rápido (fill)</MenuItem>
                          <MenuItem value="type">Tipear letra a letra (type)</MenuItem>
                          <MenuItem value="clear">Limpiar campo (clear)</MenuItem>
                          <MenuItem value="click">Hacer clic (click)</MenuItem>
                          <MenuItem value="press">Presionar tecla (press)</MenuItem>
                          <MenuItem value="wait_ms">Esperar ms (wait_ms)</MenuItem>
                          <MenuItem value="wait_selector">Esperar elemento</MenuItem>
                          <MenuItem value="reset_network_counter">Reiniciar contador Red</MenuItem>
                          <MenuItem value="assert_text">Validar texto en DOM</MenuItem>
                        </TextField>
                      </Grid>
                      <Grid size={{ xs: 12, sm: 3.5 }}>
                        <TextField
                          size="small"
                          fullWidth
                          label="Selector CSS"
                          placeholder="ej: input[type='search']"
                          disabled={["goto", "wait_ms", "reset_network_counter"].includes(act.tipo)}
                          value={act.selector || ""}
                          onChange={(e) => {
                            const next = [...(form.parametros_json.ui_acciones || [])];
                            next[idx] = { ...next[idx], selector: e.target.value };
                            setForm((prev) => ({
                              ...prev,
                              parametros_json: { ...prev.parametros_json, ui_acciones: next },
                            }));
                          }}
                        />
                      </Grid>
                      <Grid size={{ xs: 12, sm: 3 }}>
                        <TextField
                          size="small"
                          fullWidth
                          label={act.tipo === "wait_ms" ? "Milisegundos" : "Valor / Texto"}
                          placeholder={act.tipo === "wait_ms" ? "1000" : "Texto o URL"}
                          disabled={["clear", "click", "wait_selector", "reset_network_counter"].includes(act.tipo)}
                          value={act.valor || ""}
                          onChange={(e) => {
                            const next = [...(form.parametros_json.ui_acciones || [])];
                            next[idx] = { ...next[idx], valor: e.target.value };
                            setForm((prev) => ({
                              ...prev,
                              parametros_json: { ...prev.parametros_json, ui_acciones: next },
                            }));
                          }}
                        />
                      </Grid>
                      <Grid size={{ xs: 10, sm: 1.5 }}>
                        <TextField
                          size="small"
                          fullWidth
                          type="number"
                          label="Delay ms"
                          disabled={act.tipo !== "type"}
                          value={act.delay_ms ?? 0}
                          onChange={(e) => {
                            const next = [...(form.parametros_json.ui_acciones || [])];
                            next[idx] = { ...next[idx], delay_ms: Number(e.target.value) || 0 };
                            setForm((prev) => ({
                              ...prev,
                              parametros_json: { ...prev.parametros_json, ui_acciones: next },
                            }));
                          }}
                        />
                      </Grid>
                      <Grid size={{ xs: 2, sm: 1 }} textAlign="right">
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => {
                            const next = (form.parametros_json.ui_acciones || []).filter((_, i) => i !== idx);
                            setForm((prev) => ({
                              ...prev,
                              parametros_json: { ...prev.parametros_json, ui_acciones: next },
                            }));
                          }}
                        >
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </Grid>
                    </Grid>
                  ))}
                  {(form.parametros_json.ui_acciones || []).length === 0 && (
                    <Typography variant="caption" color="text.secondary" sx={{ fontStyle: "italic" }}>
                      Sin acciones todavía. Usá "+ Agregar Acción UI" o cargá una plantilla arriba.
                    </Typography>
                  )}
                </Stack>

                <Button
                  size="small"
                  variant="outlined"
                  startIcon={<AddIcon />}
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      parametros_json: {
                        ...prev.parametros_json,
                        ui_acciones: [
                          ...(prev.parametros_json.ui_acciones || []),
                          { tipo: "type", selector: "", valor: "", delay_ms: 40 },
                        ],
                      },
                    }))
                  }
                >
                  Agregar Acción UI
                </Button>
              </Paper>
            )}

            {(form.tipo === "sql" || form.tipo === "script") && (
              <Stack spacing={2.5}>
                {form.tipo === "sql" && (
                  <Box sx={{ p: 2, border: "1px solid rgba(0, 92, 162, 0.15)", borderRadius: 2.5 }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 700, color: "primary.main", mb: 1.5 }}>
                      🔌 Configuración de Base de Datos Objetivo (Dinámica)
                    </Typography>
                    <Grid container spacing={1.5}>
                      <Grid size={{ xs: 12, sm: 8 }}>
                        <TextField
                          label="Host / Servidor BD"
                          name="db_host"
                          placeholder="ej: 127.0.0.1 o {{host_var}}"
                          size="small"
                          fullWidth
                          value={form.parametros_json.db_host}
                          onChange={handleDbParamChange}
                        />
                      </Grid>
                      <Grid size={{ xs: 12, sm: 4 }}>
                        <TextField
                          label="Puerto"
                          name="db_port"
                          placeholder="5432"
                          size="small"
                          fullWidth
                          value={form.parametros_json.db_port}
                          onChange={handleDbParamChange}
                        />
                      </Grid>
                      <Grid size={{ xs: 12, sm: 4 }}>
                        <TextField
                          label="Base de Datos"
                          name="db_name"
                          placeholder="ej: mi_facturacion"
                          size="small"
                          fullWidth
                          value={form.parametros_json.db_name}
                          onChange={handleDbParamChange}
                        />
                      </Grid>
                      <Grid size={{ xs: 12, sm: 4 }}>
                        <TextField
                          label="Usuario"
                          name="db_user"
                          placeholder="postgres"
                          size="small"
                          fullWidth
                          value={form.parametros_json.db_user}
                          onChange={handleDbParamChange}
                        />
                      </Grid>
                      <Grid size={{ xs: 12, sm: 4 }}>
                        <TextField
                          label="Contraseña"
                          name="db_password"
                          type="password"
                          size="small"
                          fullWidth
                          value={form.parametros_json.db_password}
                          onChange={handleDbParamChange}
                        />
                      </Grid>
                      <Grid size={{ xs: 12 }}>
                        <FormControlLabel
                          control={
                            <Switch
                              color="primary"
                              checked={Boolean(form.parametros_json.sql_explain_analyze)}
                              onChange={(e) =>
                                setForm((prev) => ({
                                  ...prev,
                                  parametros_json: {
                                    ...prev.parametros_json,
                                    sql_explain_analyze: e.target.checked,
                                  },
                                }))
                              }
                            />
                          }
                          label={
                            <Typography variant="body2" fontWeight={600}>
                              🔍 Activar Asistente EXPLAIN ANALYZE (PostgreSQL) — detecta automáticamente <code>Seq Scan</code>, índices usados y tiempo SQL real
                            </Typography>
                          }
                        />
                      </Grid>
                    </Grid>
                  </Box>
                )}

                <Box>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1, color: "primary.main" }}>
                    {form.tipo === "sql" ? "Sentencia SQL a Ejecutar" : "Código Fuente Python"}
                  </Typography>
                  <TextField
                    fullWidth
                    multiline
                    rows={6}
                    size="small"
                    name="codigo_fuente"
                    placeholder={form.tipo === "sql" ? SQL_QUERY_PLACEHOLDER : PYTHON_SCRIPT_PLACEHOLDER}
                    value={form.codigo_fuente}
                    onChange={handleChange}
                    inputProps={{ style: { fontFamily: "monospace" } }}
                  />
                </Box>

                {form.tipo === "sql" && (
                  <Paper variant="outlined" sx={{ p: 2, bgcolor: isDark ? "rgba(255,255,255,0.03)" : "#f8fafc" }}>
                    <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
                      <Typography variant="subtitle2" fontWeight={700} color="primary">
                        📥 Reglas de Extracción de Variables de Consulta SQL
                      </Typography>
                      <Chip label="Automático en Ejecución SQL" color="secondary" size="small" variant="outlined" />
                    </Box>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                      Defina aquí las variables que desea capturar automáticamente de las columnas devueltas por la consulta SQL (de la primera fila) para utilizarlas en pasos posteriores.
                    </Typography>
                    {extraccionList.map((item, i) => (
                      <Grid container spacing={1.5} key={i} alignItems="center" sx={{ mb: 1.5 }}>
                        <Grid size={{ xs: 12, sm: 5 }}>
                          <TextField
                            size="small"
                            fullWidth
                            label="Nombre Variable Destino"
                            placeholder="Ej: usuario_id o email_capturado"
                            value={item.variable_destino}
                            onChange={(e) => handleExtraccionChange(i, "variable_destino", e.target.value)}
                          />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6 }}>
                          <TextField
                            size="small"
                            fullWidth
                            label="Nombre de Columna SQL / Expresión"
                            placeholder="Ej: id o email"
                            value={item.jsonpath_header}
                            onChange={(e) => handleExtraccionChange(i, "jsonpath_header", e.target.value)}
                          />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 1 }}>
                          <IconButton size="small" color="error" onClick={() => handleRemoveExtraccionRow(i)}>
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </Grid>
                      </Grid>
                    ))}
                    <Button size="small" variant="outlined" startIcon={<AddIcon />} onClick={handleAddExtraccionRow} sx={{ mt: 1 }}>
                      Agregar Regla de Extracción SQL
                    </Button>
                  </Paper>
                )}
              </Stack>
            )}

            <Divider sx={{ my: 1 }} />

            <Box>
              <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
                <Typography variant="h6" color="primary" sx={{ fontSize: "1rem", fontWeight: 700 }}>
                  🎯 Validaciones Automáticas del Paso (Asserts)
                </Typography>
                <Stack direction="row" spacing={1.5}>
                  <Button
                    variant="outlined"
                    color="secondary"
                    size="small"
                    onClick={() => setDrawerOpen(true)}
                    startIcon={<AutoFixHighIcon />}
                    sx={{ borderRadius: 2 }}
                  >
                    QA Snippets
                  </Button>
                  <Button
                    variant="contained"
                    color="primary"
                    size="small"
                    onClick={handleSaveAssert}
                    startIcon={<AddIcon />}
                    sx={{ borderRadius: 2 }}
                  >
                    {editingAssertId ? "Actualizar Assert" : "Nuevo Assert"}
                  </Button>
                </Stack>
              </Stack>

              <Stack spacing={1.5} sx={{ mb: 2 }}>
                {asserts.map((a) => (
                  <Box key={a.id} sx={{ display: "flex", flexDirection: "column", p: 1.5, border: "1px solid rgba(0,0,0,0.08)", bgcolor: "rgba(0,0,0,0.01)", borderRadius: 1.5 }}>
                    <Stack direction="row" justifyContent="space-between" alignItems="center">
                      <Typography variant="body2">
                        <b>{a.orden || 1}. {a.tipo.toUpperCase()}</b>:
                        {a.expresion ? " (" + a.expresion + ")" : ""} {a.operador}{" "}
                        <code>{a.valor_esperado}</code>
                      </Typography>
                      <Stack direction="row" spacing={0.5}>
                        <Tooltip title="Editar Validación">
                          <IconButton size="small" color="primary" onClick={() => handleEditAssert(a)}>
                            <EditIcon fontSize="inherit" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Eliminar Validación">
                          <IconButton size="small" color="error" onClick={() => handleDeleteAssert(a.id)}>
                            <DeleteIcon fontSize="inherit" />
                          </IconButton>
                        </Tooltip>
                      </Stack>
                    </Stack>
                    {a.responsable_nombre && (
                      <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 0.5 }}>
                        <Chip
                          icon={<PersonIcon fontSize="small" />}
                          label={"Responsable: " + a.responsable_nombre + (a.responsable_telefono ? " | Tel: " + a.responsable_telefono : "")}
                          size="small"
                          color="info"
                          variant="outlined"
                          sx={{ fontSize: "0.75rem" }}
                        />
                      </Stack>
                    )}
                  </Box>
                ))}
                {asserts.length === 0 && (
                  <Typography variant="body2" color="text.secondary" align="center" sx={{ py: 1, fontStyle: "italic" }}>
                    No hay aserciones registradas para este paso.
                  </Typography>
                )}
              </Stack>

              <Paper variant="outlined" sx={{ p: 2, bgcolor: isDark ? "rgba(255,255,255,0.02)" : "rgba(0,0,0,0.01)" }}>
                <Typography variant="subtitle2" color="primary" sx={{ mb: 1.5, fontWeight: 700 }}>
                  {editingAssertId ? "✏️ Modificar Validación Seleccionada" : "➕ Registrar Nueva Validación QA"}
                </Typography>
                <Grid container spacing={1.5}>
                  <Grid size={{ xs: 12, sm: 3 }}>
                    <TextField
                      select
                      fullWidth
                      size="small"
                      label="Tipo de Aserción"
                      value={assertForm.tipo}
                      onChange={(e) => setAssertForm({ ...assertForm, tipo: e.target.value })}
                    >
                      <MenuItem value="status_code">Status Code HTTP</MenuItem>
                      <MenuItem value="response_time_ms">Tiempo de Respuesta / Latencia (ms)</MenuItem>
                      <MenuItem value="jsonpath">JSONPath / Valor JSON</MenuItem>
                      <MenuItem value="header">Encabezado HTTP Header</MenuItem>
                      <MenuItem value="body_contains">Respuesta Contiene Texto</MenuItem>
                      <MenuItem value="sql_equals">Resultado Consulta SQL</MenuItem>
                    </TextField>
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      fullWidth
                      size="small"
                      label={
                        assertForm.tipo === "response_time_ms"
                          ? "Métrica (vacío = latencia, o p95 / avg / max / error_rate / sql)"
                          : "Expresión / Ruta (JSONPath o Header)"
                      }
                      placeholder={
                        assertForm.tipo === "response_time_ms"
                          ? "Ej: vacío, p95, avg, max, error_rate o sql"
                          : "ej: $.token o Content-Type"
                      }
                      value={assertForm.expresion}
                      onChange={(e) => setAssertForm({ ...assertForm, expresion: e.target.value })}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 3 }}>
                    <TextField
                      select
                      fullWidth
                      size="small"
                      label="Operador QA"
                      value={assertForm.operador}
                      onChange={(e) => setAssertForm({ ...assertForm, operador: e.target.value })}
                    >
                      <MenuItem value="equals">Igual (==)</MenuItem>
                      <MenuItem value="not_equals">Diferente (!=)</MenuItem>
                      <MenuItem value="contains">Contiene</MenuItem>
                      <MenuItem value="not_contains">No contiene (not_contains)</MenuItem>
                      <MenuItem value="greater_than">Mayor que (&gt;)</MenuItem>
                      <MenuItem value="gte">Mayor o igual (&gt;=)</MenuItem>
                      <MenuItem value="less_than">Menor que (&lt;)</MenuItem>
                      <MenuItem value="lte">Menor o igual (&lt;=)</MenuItem>
                    </TextField>
                  </Grid>
                  <Grid size={{ xs: 12, sm: 4 }}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Valor Esperado"
                      placeholder="ej: 200 o true"
                      value={assertForm.valor_esperado}
                      onChange={(e) => setAssertForm({ ...assertForm, valor_esperado: e.target.value })}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 8 }}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Mensaje de Error Personalizado"
                      placeholder="ej: El servidor no respondió con el token esperado."
                      value={assertForm.mensaje_error}
                      onChange={(e) => setAssertForm({ ...assertForm, mensaje_error: e.target.value })}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <Autocomplete
                      multiple
                      size="small"
                      options={usuariosLista}
                      getOptionLabel={(u) =>
                        `${u.nombre} ${u.telegram_chat_id ? `(Telegram: ${u.telegram_chat_id})` : "(Sin Telegram)"}`
                      }
                      isOptionEqualToValue={(opt, val) => opt.id === val.id}
                      value={usuariosLista.filter((u) => {
                        const nombres = String(assertForm.responsable_nombre || "")
                          .split(",")
                          .map((s) => s.trim())
                          .filter(Boolean);
                        const chats = String(assertForm.responsable_telefono || "")
                          .split(/[,;]/)
                          .map((s) => s.trim())
                          .filter(Boolean);
                        return (
                          nombres.includes(u.nombre) ||
                          (u.telegram_chat_id && chats.includes(String(u.telegram_chat_id).trim()))
                        );
                      })}
                      onChange={(_e, nuevosUsuarios) => {
                        const knownUserChats = new Set(
                          usuariosLista
                            .map((u) => String(u.telegram_chat_id || "").trim())
                            .filter(Boolean)
                        );
                        const manualChats = String(assertForm.responsable_telefono || "")
                          .split(/[,;]/)
                          .map((s) => s.trim())
                          .filter((c) => c && !knownUserChats.has(c));

                        const selectedChats = nuevosUsuarios
                          .map((u) => String(u.telegram_chat_id || "").trim())
                          .filter(Boolean);

                        const mergedChats = Array.from(new Set([...selectedChats, ...manualChats]));
                        const mergedNames = nuevosUsuarios.map((u) => u.nombre).join(", ");

                        setAssertForm({
                          ...assertForm,
                          responsable_nombre: mergedNames,
                          responsable_telefono: mergedChats.join(", ")
                        });
                      }}
                      renderTags={(value, getTagProps) =>
                        value.map((option, index) => (
                          <Chip
                            {...getTagProps({ index })}
                            key={option.id}
                            size="small"
                            label={option.nombre}
                            color={option.telegram_chat_id ? "primary" : "warning"}
                            variant="outlined"
                          />
                        ))
                      }
                      renderInput={(params) => (
                        <TextField
                          {...params}
                          label="Responsables de Incidencia (Telegram)"
                          placeholder={assertForm.responsable_nombre ? "" : "Elegir uno o más usuarios..."}
                          helperText="Opcional: si se deja vacío, NO se enviará alerta por Telegram"
                        />
                      )}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Teléfono / Chat IDs Alerta (Telegram)"
                      placeholder="ej: 1691982052, 481985492"
                      value={assertForm.responsable_telefono}
                      onChange={(e) => setAssertForm({ ...assertForm, responsable_telefono: e.target.value })}
                      InputProps={{
                        startAdornment: <PhoneIcon fontSize="small" color="action" sx={{ mr: 1 }} />
                      }}
                      helperText="Dejar vacío para NO notificar. Soporta varios Chat IDs separados por coma (,)."
                    />
                  </Grid>
                </Grid>
              </Paper>
            </Box>
          </Stack>
        </DialogContent>

        <DialogActions sx={{ p: 2, borderTop: "1px solid rgba(0,0,0,0.08)" }}>
          <Button onClick={onClose} color="inherit">
            Cancelar
          </Button>
          <Tooltip title={!puedeGuardarPaso ? `No tenés permiso para ${isEdit ? "modificar" : "crear"} pasos de prueba (requiere '${isEdit ? "paso_editar" : "paso_crear"}')` : ""}>
            <span>
              <Button
                onClick={handleSubmit}
                variant="contained"
                color="primary"
                startIcon={<SendIcon />}
                disabled={!puedeGuardarPaso}
              >
                Guardar Configuración
              </Button>
            </span>
          </Tooltip>
        </DialogActions>
      </Dialog>

      <Dialog open={openHelp} onClose={() => setOpenHelp(false)} maxWidth="md" fullWidth>
        <DialogTitle sx={{ fontWeight: 700, bgcolor: "rgba(0, 92, 162, 0.05)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Typography variant="h6" fontWeight={700} color="primary">
            📘 Guía de Carga y Configuración Técnica de Pasos y Aserciones
          </Typography>
          <IconButton size="small" onClick={() => setOpenHelp(false)}>
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers sx={{ p: 3 }}>
          <Stack spacing={3}>
            <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2.5, bgcolor: isDark ? "rgba(255,255,255,0.03)" : "rgba(0, 92, 162, 0.02)", borderColor: "divider" }}>
              <Typography variant="subtitle1" fontWeight={700} color="primary" gutterBottom>
                1. ¿Cómo llenar los Campos Principales del Paso?
              </Typography>
              <Typography variant="body2" component="div" sx={{ lineHeight: 1.7 }}>
                • <strong>Naturaleza del Paso (Obligatorio):</strong> Define cómo el motor ejecutará este paso:<br/>
                &nbsp;&nbsp;&nbsp;&nbsp;◦ <code>⚡ Llamada API (Automático Real)</code>: Ejecuta una petición HTTP real contra el endpoint configurado.<br/>
                &nbsp;&nbsp;&nbsp;&nbsp;◦ <code>🎭 Ejecución Simulada (Mock API)</code>: Simula una respuesta HTTP 200 instantánea sin impactar el servidor.<br/>
                &nbsp;&nbsp;&nbsp;&nbsp;◦ <code>🔌 Consulta / Comando SQL BD</code>: Conecta a PostgreSQL y ejecuta una sentencia SQL de consulta o validación.<br/>
                &nbsp;&nbsp;&nbsp;&nbsp;◦ <code>🐍 Script Python Personalizado</code>: Ejecuta lógica Python y permite leer/escribir variables en <code>contexto["clave"]</code>.<br/>
                &nbsp;&nbsp;&nbsp;&nbsp;◦ <code>📋 Verificación Manual (Checklist)</code>: Pausa la corrida para que el operador inspeccione la pantalla, anote su observación y suba una imagen de evidencia.<br/>
                • <strong>Nombre del Paso (Obligatorio):</strong> Título breve y descriptivo (ej. <em>"Validar cambio de contraseña"</em>).<br/>
                • <strong>Orden de Ejecución:</strong> Número secuencial en el que se ejecutará el paso dentro del caso (1, 2, 3...).<br/>
                • <strong>Descripción u Objetivo QA:</strong> Explica qué se espera comprobar funcionalmente en este paso.<br/>
                • <strong>Detalle Adicional (Opcional):</strong> Campo libre para documentar notas técnicas para el desarrollador, credenciales de prueba, selectores UI o precondiciones. <em>Se muestra en la grilla, en la ejecución y se imprime automáticamente en el Reporte PDF.</em>
              </Typography>
            </Paper>

            <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2.5, bgcolor: isDark ? "rgba(132, 207, 237, 0.05)" : "rgba(0, 92, 162, 0.03)", borderColor: "primary.main" }}>
              <Typography variant="subtitle1" fontWeight={700} color="primary" gutterBottom sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                2. Ejemplo Práctico Paso a Paso: Login con Token CSRF y Variables Dinámicas
              </Typography>
              <Typography variant="body2" paragraph sx={{ lineHeight: 1.6 }}>
                Para probar un flujo de autenticación web con seguridad CSRF (Laravel, Django o Spring), configure dos pasos consecutivos:
              </Typography>
              <Box sx={{ pl: 1 }}>
                <Typography variant="subtitle2" fontWeight={700} color="secondary" gutterBottom>
                  📍 PASO #1: Obtener el Token CSRF (Petición GET)
                </Typography>
                <Typography variant="body2" component="div" sx={{ mb: 1.5, pl: 2 }}>
                  1. <strong>Nombre:</strong> Obtener Token CSRF | <strong>Naturaleza:</strong> Llamada API (Automático Real) | <strong>Método:</strong> GET<br/>
                  2. <strong>URL / Endpoint:</strong> <code>http://servidor:8000/login</code><br/>
                  3. <strong>Pestaña "EXTRACCIÓN DE CONTEXTO":</strong> Clic en <em>Agregar Regla de Extracción</em>:<br/>
                  &nbsp;&nbsp;&nbsp;&nbsp;• <strong>Nombre Variable Destino:</strong> <code>csrf_token</code><br/>
                  &nbsp;&nbsp;&nbsp;&nbsp;• <strong>JSONPath / Header:</strong> <code>Set-Cookie</code> <em>(o <code>XSRF-TOKEN</code> según su API)</em><br/>
                  4. <strong>Assert:</strong> Tipo <code>Status Code HTTP</code> | Operador <code>equals</code> | Valor Esperado <code>200</code>.
                </Typography>
                <Typography variant="subtitle2" fontWeight={700} color="secondary" gutterBottom>
                  📍 PASO #2: Ejecutar el Login (Petición POST con Token)
                </Typography>
                <Typography variant="body2" component="div" sx={{ pl: 2 }}>
                  1. <strong>Nombre:</strong> Ejecutar API Login | <strong>Naturaleza:</strong> Llamada API (Automático Real) | <strong>Método:</strong> POST<br/>
                  2. <strong>URL / Endpoint:</strong> <code>http://servidor:8000/login</code><br/>
                  3. <strong>Pestaña "Headers HTTP":</strong> Inyectar la variable capturada:<br/>
                  &nbsp;&nbsp;&nbsp;&nbsp;• <strong>Header Key:</strong> <code>X-CSRF-TOKEN</code> | <strong>Header Value:</strong> <code>{"{{csrf_token}}"}</code><br/>
                  &nbsp;&nbsp;&nbsp;&nbsp;• <strong>Header Key:</strong> <code>Content-Type</code> | <strong>Header Value:</strong> <code>application/json</code><br/>
                  4. <strong>Pestaña "Body Raw / JSON":</strong><br/>
                  &nbsp;&nbsp;&nbsp;&nbsp;<code>{BODY_RAW_PLACEHOLDER}</code><br/>
                  5. <strong>Assert:</strong> Tipo <code>Status Code HTTP</code> | Operador <code>equals</code> | Valor Esperado <code>200</code>.
                </Typography>
              </Box>
            </Paper>

            <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2.5, bgcolor: isDark ? "rgba(46, 125, 50, 0.08)" : "rgba(46, 125, 50, 0.04)", borderColor: "success.main" }}>
              <Typography variant="subtitle1" fontWeight={700} color="success.main" gutterBottom sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                2B. Ejemplo Práctico Paso a Paso: Login con Python + FastAPI + Angular (Token JWT)
              </Typography>
              <Typography variant="body2" paragraph sx={{ lineHeight: 1.6 }}>
                En arquitecturas desacopladas (<strong>Python + FastAPI</strong> en backend y <strong>Angular / React</strong> en frontend), el login NO requiere CSRF previo: devuelve un <strong>Token JWT</strong> en JSON en el Paso #1 y luego se envía como <code>Bearer</code> en los pasos siguientes:
              </Typography>
              <Box sx={{ pl: 1 }}>
                <Typography variant="subtitle2" fontWeight={700} color="secondary" gutterBottom>
                  📍 PASO #1: Ejecutar Login FastAPI y Capturar el Token JWT (Petición POST)
                </Typography>
                <Typography variant="body2" component="div" sx={{ mb: 1.5, pl: 2 }}>
                  1. <strong>Nombre:</strong> Login FastAPI JWT | <strong>Naturaleza:</strong> Llamada API (Automático Real) | <strong>Método:</strong> POST<br/>
                  2. <strong>URL / Endpoint:</strong> <code>http://servidor:8000/api/v1/auth/login</code><br/>
                  3. <strong>Pestaña "Headers HTTP":</strong><br/>
                  &nbsp;&nbsp;&nbsp;&nbsp;• <strong>Header Key:</strong> <code>Content-Type</code> | <strong>Header Value:</strong> <code>application/json</code><br/>
                  &nbsp;&nbsp;&nbsp;&nbsp;• <strong>Header Key:</strong> <code>Accept</code> | <strong>Header Value:</strong> <code>application/json</code><br/>
                  4. <strong>Pestaña "Body Raw / JSON":</strong><br/>
                  &nbsp;&nbsp;&nbsp;&nbsp;<code>{`{ "email": "admin@local.com", "password": "TuPassword123!" }`}</code><br/>
                  5. <strong>Pestaña "EXTRACCIÓN DE CONTEXTO":</strong> Clic en <em>Agregar Regla de Extracción</em>:<br/>
                  &nbsp;&nbsp;&nbsp;&nbsp;• <strong>Nombre Variable Destino:</strong> <code>token_jwt</code><br/>
                  &nbsp;&nbsp;&nbsp;&nbsp;• <strong>JSONPath / Expresión:</strong> <code>$.access_token</code> <em>(o <code>$.token</code> según lo que devuelva tu API FastAPI)</em><br/>
                  6. <strong>Asserts recomendados:</strong><br/>
                  &nbsp;&nbsp;&nbsp;&nbsp;• Tipo <code>Status Code HTTP</code> | Operador <code>equals</code> | Valor Esperado <code>200</code><br/>
                  &nbsp;&nbsp;&nbsp;&nbsp;• Tipo <code>JSONPath / Valor JSON</code> | Expr <code>$.access_token</code> | Operador <code>len_gt</code> | Valor <code>20</code>
                </Typography>

                <Typography variant="subtitle2" fontWeight={700} color="secondary" gutterBottom>
                  📍 PASO #2: Consumir Endpoint Protegido con Bearer Token (Petición GET)
                </Typography>
                <Typography variant="body2" component="div" sx={{ pl: 2 }}>
                  1. <strong>Nombre:</strong> Consultar Perfil Autenticado (/me) | <strong>Naturaleza:</strong> Llamada API (Automático Real) | <strong>Método:</strong> GET<br/>
                  2. <strong>URL / Endpoint:</strong> <code>http://servidor:8000/api/v1/auth/me</code> <em>(o cualquier endpoint privado consumido por Angular)</em><br/>
                  3. <strong>Pestaña "Headers HTTP":</strong> Inyectar el JWT capturado en el Paso #1:<br/>
                  &nbsp;&nbsp;&nbsp;&nbsp;• <strong>Header Key:</strong> <code>Authorization</code> | <strong>Header Value:</strong> <code>{"Bearer {{token_jwt}}"}</code><br/>
                  &nbsp;&nbsp;&nbsp;&nbsp;• <strong>Header Key:</strong> <code>Accept</code> | <strong>Header Value:</strong> <code>application/json</code><br/>
                  4. <strong>Asserts recomendados:</strong><br/>
                  &nbsp;&nbsp;&nbsp;&nbsp;• Tipo <code>Status Code HTTP</code> | Operador <code>equals</code> | Valor Esperado <code>200</code><br/>
                  &nbsp;&nbsp;&nbsp;&nbsp;• Tipo <code>JSONPath / Valor JSON</code> | Expr <code>$.email</code> | Operador <code>equals</code> | Valor <code>admin@local.com</code>
                </Typography>
              </Box>
            </Paper>

            <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2.5, bgcolor: isDark ? "rgba(237, 108, 2, 0.08)" : "rgba(237, 108, 2, 0.04)", borderColor: "warning.main" }}>
              <Typography variant="subtitle1" fontWeight={700} color="warning.main" gutterBottom sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                2C. Ejemplo Práctico Paso a Paso: Login con Laravel + Filament / Livewire 3
              </Typography>
              <Typography variant="body2" paragraph sx={{ lineHeight: 1.6 }}>
                En sistemas hechos con <strong>Filament PHP / Livewire 3</strong> (ej. paneles <code>/admin/login</code>), la ruta de login solo acepta <code>GET</code>. El inicio de sesión real ocurre vía <strong>POST</strong> al endpoint interno de Livewire (<code>/livewire-.../update</code>) enviando el <code>wire:snapshot</code> y el header obligatorio <code>X-Livewire: 1</code>:
              </Typography>
              <Box sx={{ pl: 1 }}>
                <Typography variant="subtitle2" fontWeight={700} color="secondary" gutterBottom>
                  📍 PASO #1: Obtener CSRF, Cookie y Snapshot de Livewire (Petición GET)
                </Typography>
                <Typography variant="body2" component="div" sx={{ mb: 1.5, pl: 2 }}>
                  1. <strong>API / Endpoint:</strong> <code>GET https://sistema.gob.ar/admin/login</code><br/>
                  2. <strong>Pestaña "EXTRACCIÓN DE CONTEXTO"</strong> (3 reglas):<br/>
                  &nbsp;&nbsp;&nbsp;&nbsp;• <code>csrf_token</code> ← <code>csrf-token</code><br/>
                  &nbsp;&nbsp;&nbsp;&nbsp;• <code>session_cookie</code> ← <code>set-cookie</code><br/>
                  &nbsp;&nbsp;&nbsp;&nbsp;• <code>livewire_snapshot</code> ← <code>wire:snapshot</code> <em>(el motor lo escapa automáticamente en JSON)</em><br/>
                  3. <strong>Assert:</strong> <code>Status Code HTTP</code> | <code>equals</code> | <code>200</code>.
                </Typography>

                <Typography variant="subtitle2" fontWeight={700} color="secondary" gutterBottom>
                  📍 PASO #2: Autenticar vía Livewire Update (Petición POST)
                </Typography>
                <Typography variant="body2" component="div" sx={{ pl: 2 }}>
                  1. <strong>API / Endpoint:</strong> <code>POST https://sistema.gob.ar/livewire-XXXXXXXX/update</code> <em>(ver valor de <code>data-update-uri</code> en el HTML del Paso #1)</em><br/>
                  2. <strong>Pestaña "Headers HTTP"</strong> (5 headers):<br/>
                  &nbsp;&nbsp;&nbsp;&nbsp;• <code>X-Livewire</code> : <code>1</code> <em>(obligatorio; sin esto Livewire devuelve 404)</em><br/>
                  &nbsp;&nbsp;&nbsp;&nbsp;• <code>X-CSRF-TOKEN</code> : <code>{"{{csrf_token}}"}</code><br/>
                  &nbsp;&nbsp;&nbsp;&nbsp;• <code>Cookie</code> : <code>{"{{session_cookie}}"}</code><br/>
                  &nbsp;&nbsp;&nbsp;&nbsp;• <code>Content-Type</code> : <code>application/json</code> | <code>Accept</code> : <code>application/json</code><br/>
                  3. <strong>Pestaña "Body Raw / JSON"</strong> <em>(sin comillas alrededor de <code>{"{{livewire_snapshot}}"}</code>)</em>:<br/>
                  &nbsp;&nbsp;&nbsp;&nbsp;<code>{`{ "_token": "{{csrf_token}}", "components": [{ "snapshot": {{livewire_snapshot}}, "updates": { "data.email": "usuario@gob.ar", "data.password": "Clave123!" }, "calls": [{ "path": "", "method": "authenticate", "params": [] }] }] }`}</code><br/>
                  4. <strong>Asserts recomendados:</strong><br/>
                  &nbsp;&nbsp;&nbsp;&nbsp;• <code>Status Code HTTP</code> | <code>equals</code> | <code>200</code><br/>
                  &nbsp;&nbsp;&nbsp;&nbsp;• <code>Respuesta Contiene Texto</code> | <code>contains</code> | <code>redirect</code> <em>(confirma que autenticó y redirigió al panel)</em>
                </Typography>
              </Box>
            </Paper>

            <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2.5, bgcolor: isDark ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.02)" }}>
              <Typography variant="subtitle1" fontWeight={700} color="primary" gutterBottom>
                2D. Checklist: ¿Qué preguntar al Desarrollador (o revisar en F12 → Red) para sistemas complejos?
              </Typography>
              <Typography variant="body2" color="text.secondary" component="div" sx={{ lineHeight: 1.7 }}>
                • <strong>1. Tecnología / Framework:</strong> ¿Es API REST pura (JWT), Laravel Blade/Fortify, Filament/Livewire, Inertia o SSO? (define si necesita 1 paso o 2 pasos con CSRF/Cookie/Snapshot).<br/>
                • <strong>2. Endpoint y Método reales:</strong> En <strong>F12 → pestaña Red (Network)</strong> al hacer clic en el botón real, confirmar a qué URL exacta pega el <code>POST</code> (ej. en Filament no es <code>/admin/login</code> sino <code>/livewire-.../update</code>).<br/>
                • <strong>3. Headers obligatorios del framework:</strong> Revisar en F12 si exige headers propios como <code>X-Livewire: 1</code>, <code>X-CSRF-TOKEN</code>, <code>Cookie</code>, <code>X-Inertia: true</code> o <code>Authorization: Bearer</code>.<br/>
                • <strong>4. Formato exacto del Body:</strong> Verificar si los campos van planos (<code>email</code>, <code>password</code>) o anidados (<code>data.email</code> dentro de <code>components[0].updates</code>) y si usa JSON o Form-Data.<br/>
                • <strong>5. Qué indica éxito real vs error:</strong> Preguntar si un éxito devuelve <code>200</code> con <code>access_token</code>, <code>200</code> con <code>redirect</code> en JSON, o <code>302</code> con header <code>Location</code> (para saber qué Assert cargar).<br/>
                • <strong>6. Protecciones activas:</strong> Consultar si hay Rate Limit (límite de intentos por minuto), CAPTCHA o 2FA en el entorno de pruebas.
              </Typography>
            </Paper>

            <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2.5, bgcolor: isDark ? "rgba(156, 39, 176, 0.08)" : "rgba(156, 39, 176, 0.04)", borderColor: "secondary.main" }}>
              <Typography variant="subtitle1" fontWeight={700} color="secondary" gutterBottom>
                2E. Pruebas de Rendimiento HTTP (SLA / Benchmark) y SQL (EXPLAIN ANALYZE)
              </Typography>
              <Typography variant="body2" paragraph sx={{ lineHeight: 1.6 }}>
                Podés validar rendimiento sin escribir scripts externos usando el Assert <code>response_time_ms</code>, el <strong>Modo Benchmark HTTP</strong> y el <strong>Asistente EXPLAIN ANALYZE</strong> en PostgreSQL:
              </Typography>
              <Box sx={{ pl: 1 }}>
                <Typography variant="subtitle2" fontWeight={700} color="primary" gutterBottom>
                  ⚡ Ejemplo A — Validar SLA en una llamada API simple (sin carga)
                </Typography>
                <Typography variant="body2" component="div" sx={{ mb: 1.5, pl: 2 }}>
                  • Dejá <strong>Iteraciones = 1</strong>.<br/>
                  • Agregá Assert: Tipo <code>Tiempo de Respuesta / Latencia (ms)</code> | Métrica: <em>(vacío)</em> | Operador: <code>Menor que (&lt;)</code> | Valor: <code>500</code>.
                </Typography>

                <Typography variant="subtitle2" fontWeight={700} color="primary" gutterBottom>
                  📊 Ejemplo B — Benchmark de Carga en Búsqueda Incremental (REST o Filament/Livewire)
                </Typography>
                <Typography variant="body2" component="div" sx={{ mb: 1.5, pl: 2 }}>
                  • En <strong>Modo Benchmark HTTP</strong>: <strong>Iteraciones = 30</strong> | <strong>Concurrencia = 5</strong>.<br/>
                  • Asserts recomendados:<br/>
                  &nbsp;&nbsp;&nbsp;&nbsp;1) <code>response_time_ms</code> | Métrica: <code>p95</code> | <code>less_than</code> | <code>800</code> <em>(Percentil 95 menor a 800 ms)</em><br/>
                  &nbsp;&nbsp;&nbsp;&nbsp;2) <code>response_time_ms</code> | Métrica: <code>max</code> | <code>less_than</code> | <code>1500</code> <em>(Pico máximo menor a 1.5 s)</em><br/>
                  &nbsp;&nbsp;&nbsp;&nbsp;3) <code>response_time_ms</code> | Métrica: <code>error_rate</code> | <code>equals</code> | <code>0</code> <em>(0% de errores HTTP)</em><br/>
                  • El motor imprime automáticamente la tabla completa (<code>Min, Promedio, P50, P95, Máx, RPS, % Error</code>) en el detalle y en el <strong>Reporte PDF</strong>.
                </Typography>

                <Typography variant="subtitle2" fontWeight={700} color="primary" gutterBottom>
                  🔍 Ejemplo C — Auditar Consulta SQL de Búsqueda con EXPLAIN ANALYZE (PostgreSQL)
                </Typography>
                <Typography variant="body2" component="div" sx={{ mb: 1.5, pl: 2 }}>
                  • Naturaleza: <strong>Consulta / Comando SQL BD</strong> + activar switch <strong>EXPLAIN ANALYZE</strong>.<br/>
                  • Consulta SQL: <code>SELECT id, apellido_nombre FROM agente WHERE apellido_nombre ILIKE '%gomez%' LIMIT 25</code><br/>
                  • Asserts recomendados:<br/>
                  &nbsp;&nbsp;&nbsp;&nbsp;1) <code>JSONPath</code> | Expr: <code>$.explain_analyze.has_seq_scan</code> | <code>equals</code> | <code>false</code> <em>(falla si PostgreSQL hace Sequential Scan)</em><br/>
                  &nbsp;&nbsp;&nbsp;&nbsp;2) <code>response_time_ms</code> | Métrica: <code>sql</code> | <code>less_than</code> | <code>200</code> <em>(tiempo real de ejecución SQL &lt; 200 ms)</em>
                </Typography>

                <Typography variant="subtitle2" fontWeight={700} color="primary" gutterBottom>
                  🛢️ Ejemplo D — Monitorear Conexiones Activas o Volumen de Registros en PostgreSQL
                </Typography>
                <Typography variant="body2" component="div" sx={{ pl: 2 }}>
                  • Consulta SQL (sin EXPLAIN): <code>SELECT count(*) AS conexiones_activas FROM pg_stat_activity WHERE state = 'active'</code><br/>
                  • Assert: <code>Resultado Consulta SQL</code> | Expr: <code>conexiones_activas</code> | <code>less_than</code> | <code>50</code>.
                </Typography>
              </Box>
            </Paper>

            <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2.5, bgcolor: isDark ? "rgba(2, 136, 209, 0.08)" : "rgba(2, 136, 209, 0.04)", borderColor: "info.main" }}>
              <Typography variant="subtitle1" fontWeight={700} color="info.main" gutterBottom>
                2F. Automatización de UI Real con Playwright (Debounce, Race Conditions y Login Web)
              </Typography>
              <Typography variant="body2" paragraph sx={{ lineHeight: 1.6 }}>
                Elegí la naturaleza <strong>🌐 Navegador / UI Real (Playwright)</strong> para abrir Chromium real en segundo plano, interactuar con la pantalla como un usuario, contar cuántas peticiones XHR/Fetch disparó el frontend y adjuntar la captura automática al PDF:
              </Typography>
              <Box sx={{ pl: 1 }}>
                <Typography variant="subtitle2" fontWeight={700} color="primary" gutterBottom>
                  🔎 Ejemplo A — Validación B (Medir Debounce en Búsqueda Incremental Filament/Livewire)
                </Typography>
                <Typography variant="body2" component="div" sx={{ mb: 1.5, pl: 2 }}>
                  • <strong>URL Inicial:</strong> <code>https://sag.mecontuc.gob.ar/admin/agentes</code> | <strong>Filtro Red:</strong> <code>/livewire</code><br/>
                  • <strong>Acciones UI:</strong><br/>
                  &nbsp;&nbsp;&nbsp;&nbsp;1) <code>wait_selector</code> → <code>input[type='search']</code><br/>
                  &nbsp;&nbsp;&nbsp;&nbsp;2) <code>reset_network_counter</code> <em>(pone el contador en 0 justo antes de escribir)</em><br/>
                  &nbsp;&nbsp;&nbsp;&nbsp;3) <code>type</code> → Selector: <code>input[type='search']</code> | Valor: <code>administrac</code> | Delay: <code>40</code> ms <em>(escritura rápida de 10+ letras)</em><br/>
                  &nbsp;&nbsp;&nbsp;&nbsp;4) <code>wait_ms</code> → <code>1000</code><br/>
                  • <strong>Asserts:</strong> <code>JSONPath</code> <code>$.ui_metrics.network_requests_count</code> <code>lte</code> <code>3</code> (confirma debounce) + <code>response_time_ms</code> (<code>p95</code>) <code>less_than</code> <code>800</code>.
                </Typography>

                <Typography variant="subtitle2" fontWeight={700} color="primary" gutterBottom>
                  🏁 Ejemplo B — Validación D (Consistencia / Race Conditions en Tabla)
                </Typography>
                <Typography variant="body2" component="div" sx={{ mb: 1.5, pl: 2 }}>
                  • <strong>Acciones UI:</strong><br/>
                  &nbsp;&nbsp;&nbsp;&nbsp;1) <code>type</code> → <code>input[type='search']</code> | Valor: <code>perez</code> | Delay: <code>30</code><br/>
                  &nbsp;&nbsp;&nbsp;&nbsp;2) <code>clear</code> → <code>input[type='search']</code> <em>(sin esperar a que termine la búsqueda anterior)</em><br/>
                  &nbsp;&nbsp;&nbsp;&nbsp;3) <code>type</code> → <code>input[type='search']</code> | Valor: <code>gomez</code> | Delay: <code>30</code><br/>
                  &nbsp;&nbsp;&nbsp;&nbsp;4) <code>wait_ms</code> → <code>1200</code><br/>
                  &nbsp;&nbsp;&nbsp;&nbsp;5) <code>assert_text</code> → Selector: <code>table tbody</code> | Valor: <code>gomez</code> <em>(falla si la respuesta vieja de 'perez' pisó la tabla)</em>.
                </Typography>

                <Typography variant="subtitle2" fontWeight={700} color="primary" gutterBottom>
                  🔐 Ejemplo C — Login Visual Completo en cualquier Web (Laravel, React o Angular)
                </Typography>
                <Typography variant="body2" component="div" sx={{ pl: 2 }}>
                  • <strong>URL Inicial:</strong> <code>https://sistema.gob.ar/login</code><br/>
                  • <strong>Acciones UI:</strong> <code>fill</code> (<code>input[type='email']</code>) → <code>fill</code> (<code>input[type='password']</code>) → <code>click</code> (<code>button[type='submit']</code>) → <code>wait_ms</code> (<code>1500</code>) → <code>assert_text</code> (<code>body</code> contiene <code>Panel</code>).<br/>
                  • Con <strong>Capturar pantalla automáticamente</strong> activo, la evidencia visual queda embebida sola en el Reporte PDF.
                </Typography>
              </Box>
            </Paper>

            <Box>
              <Typography variant="subtitle1" fontWeight={700} color="primary" gutterBottom>
                3. ¿Cómo llenar las Validaciones Automáticas (Asserts)?
              </Typography>
              <Typography variant="body2" color="text.secondary" component="div" sx={{ lineHeight: 1.7 }}>
                • <strong>Tipo de Aserción:</strong> Elija qué evaluar: <code>Status Code HTTP</code> (ej: 200), <code>JSONPath / Valor JSON</code> (ej: <code>$.data.id</code>), <code>Encabezado HTTP Header</code> (ej: <code>Content-Type</code>), <code>Respuesta Contiene Texto</code> o <code>Resultado Consulta SQL</code>.<br/>
                • <strong>Expresión / Ruta:</strong> Para JSONPath escriba la ruta (ej: <code>$.token</code>); para Header el nombre del encabezado; para Status Code puede dejarse vacío.<br/>
                • <strong>Operador QA y Valor Esperado:</strong> Condición lógica (<code>equals</code>, <code>not_equals</code>, <code>contains</code>, <code>greater_than</code>) y el valor contra el que se comparará.<br/>
                • <strong>Botón "+ Nuevo Assert":</strong> Recuerde hacer clic en <em>"Nuevo Assert"</em> para agregar la regla a la lista del paso antes de guardar.
              </Typography>
            </Box>

            <Box>
              <Typography variant="subtitle1" fontWeight={700} color="primary" gutterBottom>
                4. Contacto de Alerta de Incidencias (Telegram)
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Podés seleccionar <strong>uno o varios Responsables de Incidencia</strong> (o escribir varios <strong>Chat IDs separados por coma</strong>) para que el bot de Telegram envíe una alerta detallada a todos ellos cuando ese Assert falle. <strong>Si se deja vacío, no se enviará ninguna notificación.</strong>
              </Typography>
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button type="button" onClick={() => setOpenHelp(false)} variant="contained" color="primary">Entendido</Button>
        </DialogActions>
      </Dialog>

      <Drawer
        anchor="right"
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        sx={{ zIndex: 1400 }}
        PaperProps={{ sx: { width: 360, p: 2.5 } }}
      >
        <Typography variant="h6" fontWeight={700} color="primary" mb={1}>
          📂 Plantillas de Validación (QA Snippets)
        </Typography>
        <Typography variant="caption" color="text.secondary" display="block" mb={2}>
          Haz clic en una plantilla para pre-poblar el formulario de validaciones.
        </Typography>
        <Divider sx={{ mb: 2 }} />

        {snippetsLoading ? (
          <Box textAlign="center" py={4}>
            <CircularProgress size={28} />
          </Box>
        ) : (
          Object.entries(activeSnippetsGrouped).map(([category, snippetItems]) => (
            <Accordion key={category} defaultExpanded sx={{ mb: 1, border: "1px solid rgba(0,0,0,0.08)", boxShadow: "none" }}>
              <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                <Typography variant="subtitle2" fontWeight={700}>{category}</Typography>
              </AccordionSummary>
              <AccordionDetails sx={{ p: 1 }}>
                <Stack spacing={1}>
                  {snippetItems.map((sn) => (
                    <Paper
                      key={sn.id}
                      variant="outlined"
                      onClick={() => handleApplySnippet(sn)}
                      sx={{
                        p: 1.5,
                        cursor: "pointer",
                        borderRadius: 2,
                        transition: "all 0.2s",
                        "&:hover": {
                          borderColor: "primary.main",
                          bgcolor: "rgba(0, 92, 162, 0.04)"
                        }
                      }}
                    >
                      <Typography variant="body2" fontWeight={700} color="primary">
                        {sn.nombre}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" sx={{ display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                        {sn.descripcion}
                      </Typography>
                    </Paper>
                  ))}
                </Stack>
              </AccordionDetails>
            </Accordion>
          ))
        )}

        <Box sx={{ mt: 2 }}>
          <Button fullWidth variant="outlined" color="inherit" onClick={() => setDrawerOpen(false)}>
            Cerrar Drawer
          </Button>
        </Box>
      </Drawer>

      <Dialog
        open={openNewApiDialog}
        onClose={() => setOpenNewApiDialog(false)}
        fullWidth
        maxWidth="sm"
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle sx={{ fontWeight: 700 }}>
          ➕ Registrar Nueva API REST en el Catálogo
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            {!puedeCrearApi && (
              <Alert severity="warning">
                No poseés permisos para registrar nuevas APIs en el catálogo (requiere permiso <code>api_crear</code>).
              </Alert>
            )}
            {apiError && <Alert severity="error">{apiError}</Alert>}
            {(resolvedScope.proyecto_id || resolvedScope.modulo_id || resolvedScope.caso_id) && (
              <Box
                sx={{
                  p: 1.5,
                  borderRadius: 2,
                  bgcolor: isDark ? "rgba(255, 255, 255, 0.04)" : "grey.100",
                  border: "1px solid",
                  borderColor: "divider",
                }}
              >
                <Typography variant="caption" color="text.secondary" fontWeight={700} display="block" sx={{ mb: 0.8 }}>
                  Alcance Institucional Vinculado (Se guardará automáticamente):
                </Typography>
                <Stack direction="row" spacing={1} flexWrap="wrap" gap={0.8}>
                  {resolvedScope.proyecto_id && (
                    <Chip
                      size="small"
                      label={`Proyecto #${resolvedScope.proyecto_id}`}
                      color="primary"
                      variant="outlined"
                      sx={{ fontWeight: 600 }}
                    />
                  )}
                  {resolvedScope.modulo_id && (
                    <Chip
                      size="small"
                      label={`Módulo #${resolvedScope.modulo_id}`}
                      color="info"
                      variant="outlined"
                      sx={{ fontWeight: 600 }}
                    />
                  )}
                  {resolvedScope.caso_id && (
                    <Chip
                      size="small"
                      label={`Caso #${resolvedScope.caso_id}${resolvedScope.caso_nombre ? ` (${resolvedScope.caso_nombre})` : ""}`}
                      color="secondary"
                      variant="outlined"
                      sx={{ fontWeight: 600 }}
                    />
                  )}
                </Stack>
              </Box>
            )}
            <TextField
              fullWidth
              size="small"
              label="Nombre de la API"
              placeholder="ej: API Autenticación Login"
              value={apiForm.nombre}
              onChange={(e) => setApiForm({ ...apiForm, nombre: e.target.value })}
              required
            />
            <Grid container spacing={2}>
              <Grid size={{ xs: 8 }}>
                <TextField
                  fullWidth
                  size="small"
                  label="Base URL / Servidor"
                  placeholder="ej: http://10.6.149.172:8000"
                  value={apiForm.base_url}
                  onChange={(e) => setApiForm({ ...apiForm, base_url: e.target.value })}
                  helperText="Debe comenzar con http:// o https://"
                  required
                />
              </Grid>
              <Grid size={{ xs: 4 }}>
                <TextField
                  select
                  fullWidth
                  size="small"
                  label="Método HTTP"
                  value={apiForm.metodo}
                  onChange={(e) => setApiForm({ ...apiForm, metodo: e.target.value })}
                >
                  <MenuItem value="GET">GET</MenuItem>
                  <MenuItem value="POST">POST</MenuItem>
                  <MenuItem value="PUT">PUT</MenuItem>
                  <MenuItem value="DELETE">DELETE</MenuItem>
                  <MenuItem value="PATCH">PATCH</MenuItem>
                </TextField>
              </Grid>
            </Grid>
            <TextField
              fullWidth
              size="small"
              label="Endpoint / Ruta Específica"
              placeholder="ej: /login"
              value={apiForm.endpoint}
              onChange={(e) => setApiForm({ ...apiForm, endpoint: e.target.value })}
              helperText="Ruta relativa del recurso (ej: /login, /api/v1/usuarios). Debe empezar con /"
              required
            />
            <TextField
              fullWidth
              size="small"
              multiline
              rows={2}
              label="Descripción u Objetivo"
              placeholder="Servicio de autenticación y entrega de credenciales JWT..."
              value={apiForm.descripcion}
              onChange={(e) => setApiForm({ ...apiForm, descripcion: e.target.value })}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setOpenNewApiDialog(false)} color="inherit" disabled={apiSaving}>
            Cancelar
          </Button>
          <Tooltip title={!puedeCrearApi ? "No tenés permiso para crear APIs (requiere 'api_crear')" : ""}>
            <span>
              <Button onClick={handleSaveNewApi} variant="contained" color="primary" disabled={apiSaving || !puedeCrearApi}>
                {apiSaving ? <CircularProgress size={20} /> : "Guardar e Inyectar API"}
              </Button>
            </span>
          </Tooltip>
        </DialogActions>
      </Dialog>
    </>
  );
}
