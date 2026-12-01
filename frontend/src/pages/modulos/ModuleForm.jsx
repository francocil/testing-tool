import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Box,
  Typography,
  TextField,
  Button,
  Paper,
  Stack,
  MenuItem,
  Autocomplete,
  Chip,
  Alert,
  Tooltip,
} from "@mui/material";
import SaveIcon from "@mui/icons-material/Save";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import {
  createModulo,
  getModulo,
  updateModulo,
} from "../../api/modulos";
import { getUsuarios } from "../../api/usuario";
import {
  getAsignacionesPorModulo,
  asignarUsuarioAModulo,
} from "../../api/usuarioModulo";
import usePermission from "/src/hooks/usePermission";

const tiposInterfaz = [
  "Pantalla",
  "API",
  "SQL",
  "Script",
  "Reporte",
  "Servicio",
  "Microservicio",
  "Batch",
];

const tiposGUI = [
  "Web",
  "Desktop",
  "Mobile",
  "Terminal",
  "Servicio (sin GUI)",
];

const ModuleForm = () => {
  const { id, moduloId } = useParams();
  const isEdit = Boolean(moduloId);
  const navigate = useNavigate();
  const { user, can } = usePermission();
  const puedeGuardar = isEdit ? can("modulo_editar") : can("modulo_crear");

  const [form, setForm] = useState({
    nombre: "",
    tipo_interfaz: "",
    tipo_gui: "",
    descripcion: "",
  });
  const [usuariosDisponibles, setUsuariosDisponibles] = useState([]);
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingModulo, setLoadingModulo] = useState(false);
  const [error, setError] = useState(null);

  // Cargar lista de usuarios del sistema
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const users = await getUsuarios();
        setUsuariosDisponibles(users || []);
      } catch (err) {
        console.error("Error al cargar usuarios:", err);
      }
    };
    fetchUsers();
  }, []);

  // Pre-seleccionar el usuario logueado en modo creación
  useEffect(() => {
    if (!isEdit && user && selectedUsers.length === 0) {
      setSelectedUsers([user]);
    }
  }, [isEdit, user]);

  // Cargar módulo si es edición
  useEffect(() => {
    const loadModulo = async () => {
      if (!isEdit) return;
      try {
        setLoadingModulo(true);
        const data = await getModulo(moduloId);
        setForm({
          nombre: data.nombre,
          tipo_interfaz: data.tipo_interfaz,
          tipo_gui: data.tipo_gui,
          descripcion: data.descripcion || "",
        });

        // Cargar usuarios asignados al módulo existente
        try {
          const asignaciones = await getAsignacionesPorModulo(moduloId);
          if (asignaciones && asignaciones.length > 0) {
            setSelectedUsers(asignaciones.map((a) => a.usuario).filter(Boolean));
          }
        } catch (e) {
          console.error("Error al cargar asignaciones de módulo:", e);
        }
      } finally {
        setLoadingModulo(false);
      }
    };
    loadModulo();
  }, [moduloId, isEdit]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === "tipo_interfaz") {
      const sinGUI = ["SQL", "API", "Script", "Servicio", "Microservicio", "Batch"].includes(value);
      if (sinGUI) {
        setForm((prev) => ({
          ...prev,
          tipo_interfaz: value,
          tipo_gui: "Servicio (sin GUI)",
        }));
      } else {
        setForm((prev) => ({
          ...prev,
          tipo_interfaz: value,
        }));
      }
    } else {
      setForm((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleBack = () => {
    navigate(`/proyectos/${id}`);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!puedeGuardar) {
      setError(`No poseés permisos para ${isEdit ? "modificar" : "crear"} módulos (requiere permiso '${isEdit ? "modulo_editar" : "modulo_crear"}').`);
      return;
    }

    if (!form.nombre.trim()) {
      setError("El nombre es obligatorio.");
      return;
    }

    // Validación: al menos un usuario asignado al módulo (puede ser quien lo crea)
    if (!selectedUsers || selectedUsers.length === 0) {
      setError("Debe asignar al menos un usuario al módulo (puede ser quien lo está creando).");
      return;
    }

    try {
      setLoading(true);
      const userIds = selectedUsers.map((u) => u.id);
      const payload = {
        proyecto_id: Number(id),
        nombre: form.nombre.trim(),
        tipo_interfaz: form.tipo_interfaz,
        tipo_gui: form.tipo_gui,
        descripcion: form.descripcion.trim() || null,
        usuarios_ids: userIds,
        responsable_id: userIds[0] || null,
      };

      if (isEdit) {
        await updateModulo(moduloId, payload);
        // Sincronizar asignaciones si es edición
        try {
          const actuales = await getAsignacionesPorModulo(moduloId);
          const actualesIds = new Set(actuales.map((a) => a.usuario_id));
          for (const uid of userIds) {
            if (!actualesIds.has(uid)) {
              await asignarUsuarioAModulo({ usuario_id: uid, modulo_id: Number(moduloId) });
            }
          }
        } catch (errAssign) {
          console.warn("Aviso al sincronizar asignaciones:", errAssign);
        }
      } else {
        const created = await createModulo(payload);
        // Garantizar asignaciones en el backend
        if (created?.id && userIds.length > 0) {
          for (const uid of userIds) {
            try {
              await asignarUsuarioAModulo({ usuario_id: uid, modulo_id: Number(created.id) });
            } catch {
              // si ya fue creado por el backend en create_modulo, ignora conflicto
            }
          }
        }
      }
      navigate(`/proyectos/${id}`);
    } catch (err) {
      if (err.response?.status === 409) {
        setError("Ya existe un módulo con ese nombre en este proyecto.");
      } else {
        setError(err.response?.data?.detail || "Error al guardar el módulo.");
      }
    } finally {
      setLoading(false);
    }
  };

  const isGuiDisabled = ["SQL", "API", "Script", "Servicio", "Microservicio", "Batch"].includes(form.tipo_interfaz);

  return (
    <Box sx={{ p: 3 }}>
      <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 3 }}>
        <Button variant="text" startIcon={<ArrowBackIcon />} onClick={handleBack}>
          Volver
        </Button>
        <Typography variant="h5" sx={{ fontWeight: 600 }}>
          {isEdit ? "Editar Módulo" : "Crear Módulo"}
        </Typography>
      </Stack>

      <Paper
        elevation={3}
        sx={{
          p: 3,
          borderRadius: 3,
          maxWidth: 700,
          background: (theme) =>
            theme.palette.mode === "light"
              ? "rgba(255,255,255,0.85)"
              : "rgba(15,15,15,0.9)",
          backdropFilter: "blur(10px)",
        }}
      >
        {loadingModulo ? (
          <Typography>Cargando módulo...</Typography>
        ) : (
          <form onSubmit={handleSubmit}>
            <Stack spacing={2.5}>
              {!puedeGuardar && (
                <Alert severity="warning" sx={{ borderRadius: 2 }}>
                  <strong>Modo Solo Lectura:</strong> No poseés permisos para {isEdit ? "modificar" : "crear"} módulos (requiere permiso <code>{isEdit ? "modulo_editar" : "modulo_crear"}</code>). Puedes visualizar los datos pero no guardar cambios.
                </Alert>
              )}
              <TextField
                label="Nombre del módulo"
                name="nombre"
                value={form.nombre}
                onChange={handleChange}
                fullWidth
                required
              />

              <TextField
                select
                label="Tipo de interfaz"
                name="tipo_interfaz"
                value={form.tipo_interfaz}
                onChange={handleChange}
                fullWidth
                required
              >
                {tiposInterfaz.map((t) => (
                  <MenuItem key={t} value={t}>
                    {t}
                  </MenuItem>
                ))}
              </TextField>

              <TextField
                select
                label="Tipo de GUI"
                name="tipo_gui"
                value={form.tipo_gui}
                onChange={handleChange}
                fullWidth
                required
                disabled={isGuiDisabled}
              >
                {tiposGUI.map((t) => (
                  <MenuItem key={t} value={t}>
                    {t}
                  </MenuItem>
                ))}
              </TextField>

              {/* ASIGNACIÓN DE USUARIOS AL MÓDULO */}
              <Autocomplete
                multiple
                options={usuariosDisponibles}
                getOptionLabel={(option) => `${option.nombre} (${option.email})`}
                value={selectedUsers}
                isOptionEqualToValue={(option, val) => option.id === val.id}
                onChange={(event, newValue) => {
                  setSelectedUsers(newValue);
                  if (newValue.length > 0) setError(null);
                }}
                renderTags={(tagValue, getTagProps) =>
                  tagValue.map((option, index) => (
                    <Chip
                      label={`${option.nombre}`}
                      {...getTagProps({ index })}
                      key={option.id}
                      color={option.id === user?.id ? "primary" : "default"}
                    />
                  ))
                }
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Usuarios asignados al módulo *"
                    placeholder="Seleccionar usuarios..."
                    helperText="Validación obligatoria: Debe asignar al menos un usuario (por defecto, quien lo crea)."
                    error={selectedUsers.length === 0}
                  />
                )}
              />

              <TextField
                label="Descripción"
                name="descripcion"
                value={form.descripcion}
                onChange={handleChange}
                fullWidth
                multiline
                minRows={2}
              />

              {error && (
                <Typography color="error" variant="body2" sx={{ fontWeight: 600 }}>
                  {error}
                </Typography>
              )}

              <Box sx={{ display: "flex", justifyContent: "flex-end", mt: 2 }}>
                <Tooltip title={!puedeGuardar ? `No tenés permiso para ${isEdit ? "guardar cambios" : "crear módulos"} (requiere '${isEdit ? "modulo_editar" : "modulo_crear"}')` : ""}>
                  <span>
                    <Button
                      type="submit"
                      variant="contained"
                      startIcon={<SaveIcon />}
                      disabled={loading || !puedeGuardar}
                    >
                      {isEdit ? "Guardar cambios" : "Crear módulo"}
                    </Button>
                  </span>
                </Tooltip>
              </Box>
            </Stack>
          </form>
        )}
      </Paper>
    </Box>
  );
};

export default ModuleForm;
