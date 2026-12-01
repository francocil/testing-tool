import { useEffect, useState } from "react";
import { useNavigate, useParams, Link as RouterLink } from "react-router-dom";
import {
  Box,
  Typography,
  TextField,
  Button,
  Paper,
  Stack,
  MenuItem,
  FormControlLabel,
  Switch,
  Chip,
  Divider,
  Grid,
  CircularProgress,
  Link,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Tooltip,
  Alert,
} from "@mui/material";
import usePermission from "/src/hooks/usePermission";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import SaveIcon from "@mui/icons-material/Save";
import AddIcon from "@mui/icons-material/Add";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline"; // 🔥 NUEVO ÍCONO DE AYUDA
import axios from "../../api/axiosClient";
import { getProyectos } from "../../api/proyectos";
import { getModulosPorProyecto } from "../../api/modulos";
import { getCasosPorModulo } from "../../api/casosPrueba";

const METODOS = ["GET", "POST", "PUT", "PATCH", "DELETE"];

export default function ApiForm() {
  const { apiId } = useParams();
  const navigate = useNavigate();
  const { can } = usePermission();
  const isEdit = Boolean(apiId);
  const puedeGuardar = isEdit ? can("api_editar") : can("api_crear");
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [tagInput, setTagInput] = useState("");
  const [openHelp, setOpenHelp] = useState(false); // 🔥 Estado para el Modal de Ayuda Contextual

  // Estructuras de selección
  const [proyectos, setProyectos] = useState([]);
  const [modulos, setModulos] = useState([]);
  const [casos, setCasos] = useState([]);

  // Estado inicial
  const [form, setForm] = useState({
    nombre: "",
    descripcion: "",
    metodo: "GET",
    base_url: "",
    endpoint: "",
    timeout_segundos: 10,
    retries: 0,
    verify_ssl: true,
    follow_redirects: true,
    tags: [],
    proyecto_id: "",
    modulo_id: "",
    caso_id: "",
  });

  const cargarEstructuras = async () => {
    try {
      const proys = await getProyectos();
      setProyectos(proys.items || proys);
    } catch (err) {
      console.error("Error al cargar proyectos para el formulario", err);
    }
  };

  useEffect(() => {
    cargarEstructuras();
  }, []);

  useEffect(() => {
    if (!isEdit) return;
    const loadApi = async () => {
      try {
        setLoading(true);
        const res = await axios.get(`/apis/${apiId}`);
        const data = res.data;
        if (data.proyecto_id) {
          const mods = await getModulosPorProyecto(data.proyecto_id);
          setModulos(mods);
        }
        if (data.modulo_id) {
          const cs = await getCasosPorModulo(data.modulo_id);
          setCasos(cs);
        }
        setForm({
          ...data,
          tags: Array.isArray(data.tags) ? data.tags : [],
          proyecto_id: data.proyecto_id || "",
          modulo_id: data.modulo_id || "",
          caso_id: data.caso_id || "",
        });
      } catch (err) {
        console.error("Error cargando API:", err);
      } finally {
        setLoading(false);
      }
    };
    loadApi();
  }, [apiId, isEdit]);

  const handleProyectoChange = async (proyId) => {
    setForm((prev) => ({
      ...prev,
      proyecto_id: proyId,
      modulo_id: "",
      caso_id: "",
    }));
    setModulos([]);
    setCasos([]);
    if (proyId) {
      try {
        const mods = await getModulosPorProyecto(proyId);
        setModulos(mods);
      } catch (err) {
        console.error("Error cargando módulos", err);
      }
    }
  };

  const handleModuloChange = async (modId) => {
    setForm((prev) => ({
      ...prev,
      modulo_id: modId,
      caso_id: "",
    }));
    setCasos([]);
    if (modId) {
      try {
        const cs = await getCasosPorModulo(modId);
        setCasos(cs);
      } catch (err) {
        console.error("Error cargando casos", err);
      }
    }
  };

  const handleChange = (e) => {
    const { name, value, checked, type } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleAddTag = () => {
    const tag = tagInput.trim();
    if (tag && !form.tags.includes(tag)) {
      setForm((prev) => ({
        ...prev,
        tags: [...prev.tags, tag],
      }));
      setTagInput("");
    }
  };

  const handleDeleteTag = (tagToDelete) => {
    setForm((prev) => ({
      ...prev,
      tags: prev.tags.filter((t) => t !== tagToDelete),
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!puedeGuardar) {
      alert(`No poseés permisos para ${isEdit ? "modificar" : "crear"} APIs en el catálogo (requiere permiso '${isEdit ? "api_editar" : "api_crear"}').`);
      return;
    }
    if (!form.nombre.trim() || !form.endpoint.trim()) {
      alert("Los campos Nombre y Endpoint son obligatorios.");
      return;
    }
    const urlCompleta = (form.base_url || "") + (form.endpoint || "");
    if (
      !urlCompleta.toLowerCase().startsWith("http://") &&
      !urlCompleta.toLowerCase().startsWith("https://")
    ) {
      alert("La URL de la API (Base URL + Endpoint) debe comenzar con http:// o https://");
      return;
    }
    setSaving(true);
    const payload = {
      ...form,
      proyecto_id: form.proyecto_id ? Number(form.proyecto_id) : null,
      modulo_id: form.modulo_id ? Number(form.modulo_id) : null,
      caso_id: form.caso_id ? Number(form.caso_id) : null,
      timeout_segundos: Number(form.timeout_segundos),
      retries: Number(form.retries),
    };
    try {
      if (isEdit) {
        await axios.put(`/apis/${apiId}`, payload);
      } else {
        await axios.post("/apis", payload);
      }
      navigate("/apis");
    } catch (err) {
      console.error("Error al guardar API:", err);
      alert("Error al guardar la definición de API.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Box p={4} display="flex" justifyContent="center">
        <CircularProgress />
      </Box>
    );
  }

  const renderProyectoValue = (value) => {
    if (!value) return "Proyecto";
    const p = proyectos.find((x) => String(x.id) === String(value));
    return p?.nombre || "Proyecto";
  };

  const renderModuloValue = (value) => {
    if (!value) return "Módulo";
    const m = modulos.find((x) => String(x.id) === String(value));
    return m?.nombre || "Módulo";
  };

  const renderCasoValue = (value) => {
    if (!value) return "Caso de Prueba";
    const c = casos.find((x) => String(x.id) === String(value));
    return c?.nombre || "Caso de Prueba";
  };

  return (
    <Box sx={{ p: 3 }}>
      <Stack direction="row" spacing={1} sx={{ mb: 2 }}>
        <Link component={RouterLink} to="/apis" underline="hover">
          APIs
        </Link>
        <Typography>/</Typography>
        <Typography fontWeight={700}>
          {isEdit ? "Editar" : "Nueva"}
        </Typography>
      </Stack>

      <Stack direction="row" spacing={1.5} alignItems="center" mb={3}>
        <Typography variant="h5" fontWeight={700}>
          {isEdit ? `Editando API: ${form.nombre}` : "Nueva Definición de API Scoped"}
        </Typography>
        <Tooltip title="Ver guía de configuración">
          <IconButton size="small" color="primary" onClick={() => setOpenHelp(true)}>
            <HelpOutlineIcon fontSize="medium" />
          </IconButton>
        </Tooltip>
      </Stack>

      <Paper
        elevation={3}
        sx={{
          p: 4,
          borderRadius: 3,
          background: (theme) =>
            theme.palette.mode === "light"
              ? "rgba(255,255,255,0.8)"
              : "rgba(30,30,30,0.8)",
          backdropFilter: "blur(10px)",
        }}
      >
        {!puedeGuardar && (
          <Alert severity="warning" sx={{ mb: 3, borderRadius: 2 }}>
            <strong>Modo Solo Lectura:</strong> No poseés permisos para {isEdit ? "modificar" : "crear"} APIs en el catálogo (requiere permiso <code>{isEdit ? "api_editar" : "api_crear"}</code>). Puedes visualizar los parámetros técnicos pero no guardar cambios.
          </Alert>
        )}

        <form onSubmit={handleSave}>
          <Grid container spacing={3}>
            {/* ASOCIACIÓN DE CASO DE PRUEBA */}
            <Grid size={{ xs: 12 }}>
              <Divider sx={{ my: 1 }}>
                <Chip
                  label="Vínculo de Alcance / Caso de Prueba"
                  size="small"
                  color="primary"
                />
              </Divider>
            </Grid>

            <Grid size={{ xs: 12, md: 4 }}>
              <TextField
                select
                fullWidth
                label="Proyecto Asignado"
                name="proyecto_id"
                value={form.proyecto_id}
                onChange={(e) => handleProyectoChange(e.target.value)}
                SelectProps={{
                  displayEmpty: true,
                  renderValue: (value) => renderProyectoValue(value),
                }}
              >
                <MenuItem value="">
                  <em>Librería Global / Sin asignar</em>
                </MenuItem>
                {proyectos.map((p) => (
                  <MenuItem key={p.id} value={p.id}>
                    {p.nombre}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            <Grid size={{ xs: 12, md: 4 }}>
              <TextField
                select
                fullWidth
                label="Módulo Asignado"
                name="modulo_id"
                value={form.modulo_id}
                disabled={!form.proyecto_id}
                onChange={(e) => handleModuloChange(e.target.value)}
                SelectProps={{
                  displayEmpty: true,
                  renderValue: (value) => renderModuloValue(value),
                }}
              >
                <MenuItem value="">
                  <em>Seleccione Módulo...</em>
                </MenuItem>
                {modulos.map((m) => (
                  <MenuItem key={m.id} value={m.id}>
                    {m.nombre}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            <Grid size={{ xs: 12, md: 4 }}>
              <TextField
                select
                fullWidth
                label="Caso de Prueba Específico"
                name="caso_id"
                value={form.caso_id}
                disabled={!form.modulo_id}
                onChange={handleChange}
                SelectProps={{
                  displayEmpty: true,
                  renderValue: (value) => renderCasoValue(value),
                }}
              >
                <MenuItem value="">
                  <em>Seleccione Caso de Prueba...</em>
                </MenuItem>
                {casos.map((c) => (
                  <MenuItem key={c.id} value={c.id}>
                    {c.nombre}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            {/* INFORMACIÓN TÉCNICA */}
            <Grid size={{ xs: 12 }}>
              <Divider sx={{ my: 1 }}>
                <Chip label="Información Técnica de API" size="small" />
              </Divider>
            </Grid>

            <Grid size={{ xs: 12, md: 8 }}>
              <TextField
                fullWidth
                label="Nombre de la API"
                name="nombre"
                value={form.nombre}
                onChange={handleChange}
                required
                sx={{ mb: 2 }}
              />
              <TextField
                fullWidth
                multiline
                rows={2}
                label="Descripción detallada"
                name="descripcion"
                value={form.descripcion}
                onChange={handleChange}
              />
            </Grid>

            <Grid size={{ xs: 12, md: 4 }}>
              <TextField
                select
                fullWidth
                label="Método HTTP"
                name="metodo"
                value={form.metodo}
                onChange={handleChange}
                required
              >
                {METODOS.map((m) => (
                  <MenuItem key={m} value={m}>
                    {m}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                fullWidth
                label="Base URL (Servidor)"
                name="base_url"
                placeholder="https://api.institucion.gob.ar"
                value={form.base_url}
                onChange={handleChange}
              />
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                fullWidth
                label="Endpoint"
                name="endpoint"
                required
                placeholder="/v1/recurso"
                value={form.endpoint}
                onChange={handleChange}
              />
            </Grid>

            {/* CONFIGURACIÓN DE RED */}
            <Grid size={{ xs: 12 }}>
              <Divider sx={{ my: 1 }}>
                <Chip label="Configuración de Red" size="small" />
              </Divider>
            </Grid>

            <Grid size={{ xs: 12, md: 3 }}>
              <FormControlLabel
                control={
                  <Switch
                    name="verify_ssl"
                    checked={form.verify_ssl}
                    onChange={handleChange}
                    color="primary"
                  />
                }
                label="Verificar SSL"
              />
            </Grid>

            <Grid size={{ xs: 12, md: 3 }}>
              <FormControlLabel
                control={
                  <Switch
                    name="follow_redirects"
                    checked={form.follow_redirects}
                    onChange={handleChange}
                    color="primary"
                  />
                }
                label="Seguir Redirecciones"
              />
            </Grid>

            <Grid size={{ xs: 12, md: 3 }}>
              <TextField
                fullWidth
                type="number"
                label="Timeout (seg)"
                name="timeout_segundos"
                value={form.timeout_segundos}
                onChange={handleChange}
              />
            </Grid>

            <Grid size={{ xs: 12, md: 3 }}>
              <TextField
                fullWidth
                type="number"
                label="Reintentos"
                name="retries"
                value={form.retries}
                onChange={handleChange}
              />
            </Grid>

            {/* SISTEMA DE ETIQUETAS */}
            <Grid size={{ xs: 12 }}>
              <Typography variant="subtitle2" mb={1}>
                Categorización (Tags)
              </Typography>
              <Stack direction="row" spacing={1} alignItems="center" mb={2}>
                <TextField
                  size="small"
                  label="Nueva etiqueta"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddTag();
                    }
                  }}
                />
                <Button
                  variant="outlined"
                  startIcon={<AddIcon />}
                  onClick={handleAddTag}
                >
                  Añadir
                </Button>
              </Stack>
              <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
                {form.tags.map((t) => (
                  <Chip
                    key={t}
                    label={t}
                    onDelete={() => handleDeleteTag(t)}
                    color="info"
                    variant="outlined"
                  />
                ))}
              </Box>
            </Grid>

            {/* ACCIONES */}
            <Grid
              size={{ xs: 12 }}
              sx={{
                mt: 2,
                display: "flex",
                justifyContent: "flex-end",
                gap: 2,
              }}
            >
              <Button
                variant="text"
                startIcon={<ArrowBackIcon />}
                onClick={() => navigate("/apis")}
              >
                Cancelar
              </Button>
              <Tooltip title={!puedeGuardar ? `No tenés permiso para ${isEdit ? "guardar cambios" : "crear APIs"} (requiere '${isEdit ? "api_editar" : "api_crear"}')` : ""}>
                <span>
                  <Button
                    type="submit"
                    variant="contained"
                    color="primary"
                    startIcon={
                      saving ? (
                        <CircularProgress size={20} color="inherit" />
                      ) : (
                        <SaveIcon />
                      )
                    }
                    disabled={saving || !puedeGuardar}
                  >
                    {isEdit ? "Guardar Cambios" : "Crear API"}
                  </Button>
                </span>
              </Tooltip>
            </Grid>
          </Grid>
        </form>
      </Paper>

      {/* 🔥 MODAL DE AYUDA CONTEXTUAL INTERACTIVO (GLASSMORPHISM PRO ULTRA) */}
      <Dialog
        open={openHelp}
        onClose={() => setOpenHelp(false)}
        fullWidth
        maxWidth="md"
        PaperProps={{
          sx: {
            borderRadius: 3,
            background: (theme) =>
              theme.palette.mode === "light"
                ? "rgba(255,255,255,0.95)"
                : "rgba(20,20,20,0.95)",
            backdropFilter: "blur(10px)",
          },
        }}
      >
        <DialogTitle sx={{ fontWeight: 700, bgcolor: "rgba(0, 92, 162, 0.05)" }}>
          📚 Guía de Configuración e Integración de APIs
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2.5}>
            <Box>
              <Typography variant="subtitle1" fontWeight={700} color="primary" gutterBottom>
                1. Base URL y Endpoint (Protocolo HTTP Obligatorio)
              </Typography>
              <Typography variant="body2" color="text.secondary" paragraph>
                La combinación de <strong>Base URL</strong> (ej: <code>https://api.institucion.gob.ar</code>) y{" "}
                <strong>Endpoint</strong> (ej: <code>/v1/usuarios</code>) es resuelta dinámicamente por el Motor Híbrido.
                Es estrictamente obligatorio que la dirección comience con el esquema <code>http://</code> o <code>https://</code> para habilitar el modo automático real.
              </Typography>
            </Box>

            <Box>
              <Typography variant="subtitle1" fontWeight={700} color="primary" gutterBottom>
                2. Autenticación Dinámica e Inyectabilidad de Variables
              </Typography>
              <Typography variant="body2" color="text.secondary" paragraph>
                Puedes usar la sintaxis de reemplazo de doble llave <code>{"{{variable}}"}</code> dentro de tus URLs, endpoints, headers, o cuerpos JSON de API.
                El motor recuperará en caliente los tokens de acceso o IDs calculados en pasos anteriores del caso de prueba e inyectará de forma síncrona el valor real.
              </Typography>
            </Box>

            <Box>
              <Typography variant="subtitle1" fontWeight={700} color="primary" gutterBottom>
                3. Configuración de Red y Seguridad (SSL)
              </Typography>
              <Typography variant="body2" color="text.secondary" paragraph>
                * <strong>Verificar SSL:</strong> Desactívalo temporalmente si estás interactuando con servidores locales de desarrollo o certificados autofirmados (evita errores técnicos de protocolo).<br/>
                * <strong>Seguir Redirecciones:</strong> Si está activo, el motor de ejecución redirigirá automáticamente las solicitudes HTTP 3xx de forma transparente.
              </Typography>
            </Box>

            <Box>
              <Typography variant="subtitle1" fontWeight={700} color="primary" gutterBottom>
                4. Ámbito de Alcance (Scoped API)
              </Typography>
              <Typography variant="body2" color="text.secondary" paragraph>
                Puedes acotar la visualización y uso de esta API vinculándola a un Proyecto, Módulo y Caso de Prueba específico.
                Si dejas estos campos en blanco, la API estará disponible globalmente en la biblioteca de recursos para ser vinculada por cualquier QA.
              </Typography>
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setOpenHelp(false)} variant="contained">
            Entendido, ¡gracias!
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
