import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Box,
  Paper,
  Stack,
  Typography,
  TextField,
  Button,
  MenuItem,
  CircularProgress,
  Alert,
  Chip,
  Tooltip,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import SaveIcon from "@mui/icons-material/Save";
import {
  createCasoPrueba,
  getCasoPrueba,
  updateCasoPrueba,
} from "../../api/casosPrueba";
import { getUsuarios } from "../../api/usuario";
import { getAsignacionesPorModulo } from "../../api/usuarioModulo";
import { asignarUsuarioACaso } from "../../api/usuarioCaso";
import usePermission from "/src/hooks/usePermission";

const emptyForm = {
  nombre: "",
  objetivo: "",
  descripcion: "",
  precondiciones: "",
  postcondiciones: "",
  usuario_prueba: "",
  perfil_prueba: "",
  estado: "activo",
  porcentaje_aceptacion: "100",
  asignado_a_usuario_id: "",
};

export default function CaseForm() {
  const { id, moduloId, casoId } = useParams();
  const navigate = useNavigate();
  const { user, roles, can } = usePermission();
  const isEdit = Boolean(casoId);
  const puedeGuardar = isEdit ? can("caso_editar") : can("caso_crear");

  const [form, setForm] = useState(emptyForm);
  const [usuarios, setUsuarios] = useState([]);
  const [usuariosModulo, setUsuariosModulo] = useState([]);
  const [loading, setLoading] = useState(isEdit);
  const [loadingUsuarios, setLoadingAgentes] = useState(false);
  const [error, setError] = useState(null);

  const isAdmin = roles.includes("administrador");

  // Cargar usuarios asignados al módulo (para herencia automática)
  useEffect(() => {
    if (moduloId) {
      getAsignacionesPorModulo(moduloId)
        .then((asignaciones) => {
          const uList = (asignaciones || []).map((a) => a.usuario).filter(Boolean);
          setUsuariosModulo(uList);
          if (!isEdit && uList.length > 0) {
            const currentInMod = uList.find((u) => u.id === user?.id);
            setForm((prev) => ({
              ...prev,
              asignado_a_usuario_id: currentInMod ? currentInMod.id : uList[0].id,
            }));
          }
        })
        .catch((err) => console.error("Error al cargar usuarios del módulo:", err));
    }
  }, [moduloId, isEdit, user]);

  // Cargar usuarios para el combo si es Admin
  useEffect(() => {
    if (isAdmin) {
      const loadUsers = async () => {
        setLoadingAgentes(true);
        try {
          const data = await getUsuarios();
          setUsuarios(data || []);
        } catch (err) {
          console.error("Error al cargar usuarios para asignación:", err);
        } finally {
          setLoadingAgentes(false);
        }
      };
      loadUsers();
    }
  }, [isAdmin]);

  // Cargar datos del caso si es edición
  useEffect(() => {
    const load = async () => {
      if (!isEdit) {
        if (!isAdmin && user && !form.asignado_a_usuario_id) {
          setForm((prev) => ({ ...prev, asignado_a_usuario_id: user.id }));
        }
        return;
      }
      try {
        setLoading(true);
        const data = await getCasoPrueba(casoId);
        setForm({
          nombre: data.nombre || "",
          objetivo: data.objetivo || "",
          descripcion: data.descripcion || "",
          precondiciones: data.precondiciones || "",
          postcondiciones: data.postcondiciones || "",
          usuario_prueba: data.usuario_prueba || "",
          perfil_prueba: data.perfil_prueba || "",
          estado: data.estado || "activo",
          porcentaje_aceptacion:
            data.porcentaje_aceptacion != null
              ? String(data.porcentaje_aceptacion)
              : "",
          asignado_a_usuario_id: data.asignado_a_usuario_id || "",
        });
        setError(null);
      } catch (err) {
        console.error(err);
        setError("No se pudo cargar el caso de prueba.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [isEdit, casoId, user, isAdmin]);

  const handleBack = () => {
    navigate(`/proyectos/${id}/modulos/${moduloId}/casos`);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === "porcentaje_aceptacion") {
      if (value === "") {
        setForm((prev) => ({ ...prev, [name]: "" }));
        return;
      }
      const parsed = Number(value);
      if (isNaN(parsed)) return;
      if (parsed > 100) {
        setForm((prev) => ({ ...prev, [name]: "100" }));
        return;
      }
      if (parsed < 0) {
        setForm((prev) => ({ ...prev, [name]: "1" }));
        return;
      }
      setForm((prev) => ({ ...prev, [name]: value }));
      return;
    }

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handlePorcentajeBlur = () => {
    if (form.porcentaje_aceptacion === "" || form.porcentaje_aceptacion == null) {
      setForm((prev) => ({ ...prev, porcentaje_aceptacion: "100" }));
      return;
    }
    const val = Number(form.porcentaje_aceptacion);
    if (isNaN(val) || val < 1) {
      setForm((prev) => ({ ...prev, porcentaje_aceptacion: "1" }));
    } else if (val > 100) {
      setForm((prev) => ({ ...prev, porcentaje_aceptacion: "100" }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!puedeGuardar) {
      alert(`No poseés permisos para ${isEdit ? "modificar" : "crear"} casos de prueba (requiere permiso '${isEdit ? "caso_editar" : "caso_crear"}').`);
      return;
    }

    const numPorcentaje = Number(form.porcentaje_aceptacion);
    if (
      form.porcentaje_aceptacion === "" ||
      isNaN(numPorcentaje) ||
      numPorcentaje < 1 ||
      numPorcentaje > 100
    ) {
      setError("El porcentaje de aceptación debe ser un número entre 1% y 100%.");
      return;
    }

    const payload = {
      modulo_id: Number(moduloId),
      nombre: form.nombre.trim(),
      objetivo: form.objetivo.trim() || null,
      descripcion: form.descripcion.trim() || null,
      precondiciones: form.precondiciones.trim() || null,
      postcondiciones: form.postcondiciones.trim() || null,
      usuario_prueba: form.usuario_prueba?.trim() || null,
      perfil_prueba: form.perfil_prueba?.trim() || null,
      estado: form.estado,
      porcentaje_aceptacion:
        form.porcentaje_aceptacion !== ""
          ? Number(form.porcentaje_aceptacion)
          : null,
      asignado_a_usuario_id: form.asignado_a_usuario_id ? Number(form.asignado_a_usuario_id) : null,
    };

    try {
      setError(null);
      if (isEdit) {
        await updateCasoPrueba(casoId, payload);
      } else {
        const created = await createCasoPrueba(payload);
        // Garantizar que todos los usuarios del módulo queden asignados al nuevo caso
        if (created?.id && usuariosModulo.length > 0) {
          for (const u of usuariosModulo) {
            try {
              await asignarUsuarioACaso({ usuario_id: u.id, caso_id: Number(created.id) });
            } catch {
              // si el backend ya lo asignó automáticamente, ignorar conflicto
            }
          }
        }
      }
      navigate(`/proyectos/${id}/modulos/${moduloId}/casos`);
    } catch (err) {
      console.error(err);
      if (err.response?.status === 409) {
        setError("Ya existe un caso de prueba con ese nombre en este módulo.");
      } else {
        setError(err.response?.data?.detail || "Ocurrió un error al guardar el caso de prueba.");
      }
    }
  };

  if (loading) {
    return (
      <Box sx={{ p: 3, display: "flex", justifyContent: "center" }}>
        <CircularProgress />
      </Box>
    );
  }

  const opcionesUsuarios = isAdmin ? usuarios : usuariosModulo;

  return (
    <Box sx={{ p: 3 }}>
      <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 3 }}>
        <Button variant="text" startIcon={<ArrowBackIcon />} onClick={handleBack}>
          Volver
        </Button>
        <Typography variant="h5" sx={{ fontWeight: 600 }}>
          {isEdit ? "Editar Caso de Prueba" : "Crear Caso de Prueba"}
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
        {!puedeGuardar && (
          <Alert severity="warning" sx={{ mb: 2.5, borderRadius: 2 }}>
            <strong>Modo Solo Lectura:</strong> No poseés permisos para {isEdit ? "modificar" : "crear"} casos de prueba (requiere permiso <code>{isEdit ? "caso_editar" : "caso_crear"}</code>). Puedes visualizar los datos pero no guardar cambios.
          </Alert>
        )}

        <form onSubmit={handleSubmit}>
          <Stack spacing={2.5}>
            {error && <Alert severity="error">{error}</Alert>}

            <TextField
              label="Nombre del caso de prueba"
              name="nombre"
              value={form.nombre}
              onChange={handleChange}
              required
              fullWidth
            />

            {/* AVISO DE HERENCIA AUTOMÁTICA DE USUARIOS DEL MÓDULO */}
            {!isEdit && (
              <Box
                sx={{
                  p: 1.5,
                  borderRadius: 2,
                  bgcolor: (theme) =>
                    theme.palette.mode === "light"
                      ? "rgba(0, 92, 162, 0.05)"
                      : "rgba(255, 255, 255, 0.05)",
                  border: "1px dashed",
                  borderColor: "primary.main",
                }}
              >
                <Typography variant="caption" sx={{ fontWeight: 600, display: "block", mb: 0.5 }} color="primary">
                  👥 Usuarios que se asignarán automáticamente al caso (miembros del módulo):
                </Typography>
                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                  {usuariosModulo.length > 0 ? (
                    usuariosModulo.map((u) => (
                      <Chip
                        key={u.id}
                        label={`${u.nombre} (${u.email})`}
                        size="small"
                        color={u.id === user?.id ? "primary" : "default"}
                      />
                    ))
                  ) : (
                    <Typography variant="caption" color="text.secondary">
                      No hay otros usuarios asignados a este módulo. Se te asignará a ti como creador.
                    </Typography>
                  )}
                </Stack>
              </Box>
            )}

            {/* RESPONSABLE PRINCIPAL */}
            <TextField
              select
              label="Responsable Principal"
              name="asignado_a_usuario_id"
              value={form.asignado_a_usuario_id}
              onChange={handleChange}
              fullWidth
              disabled={loadingUsuarios}
              helperText="Responsable directo del caso. Todos los demás miembros del módulo quedan asignados automáticamente como colaboradores."
            >
              <MenuItem value=""><em>Sin Asignar</em></MenuItem>
              {opcionesUsuarios.map((u) => (
                <MenuItem key={u.id} value={u.id}>
                  {u.nombre} ({u.email})
                </MenuItem>
              ))}
            </TextField>

            <TextField
              label="Objetivo general"
              name="objetivo"
              value={form.objetivo}
              onChange={handleChange}
              multiline
              minRows={2}
              fullWidth
            />

            <TextField
              label="Descripción detallada"
              name="descripcion"
              value={form.descripcion}
              onChange={handleChange}
              multiline
              minRows={3}
              fullWidth
            />

            {/* USUARIO Y PERFIL DE PRUEBA */}
            <Box
              sx={{
                p: 2,
                borderRadius: 2,
                border: "1px dashed",
                borderColor: "primary.main",
                bgcolor: (theme) =>
                  theme.palette.mode === "light"
                    ? "rgba(25, 118, 210, 0.04)"
                    : "rgba(144, 202, 249, 0.05)",
              }}
            >
              <Typography
                variant="subtitle2"
                color="primary"
                fontWeight={700}
                sx={{ mb: 0.5, display: "flex", alignItems: "center", gap: 1 }}
              >
                🔐 Usuario y Perfil de Prueba (Informativo para Desarrolladores)
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ mb: 2, display: "block" }}>
                Permite a los desarrolladores identificar la cuenta y el rol/perfil en el sistema bajo prueba para reproducir las pruebas con las mismas condiciones.
              </Typography>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <TextField
                  label="Usuario de Prueba"
                  name="usuario_prueba"
                  placeholder="ej: operador_mesa, admin_compras, mrodriguez"
                  value={form.usuario_prueba}
                  onChange={handleChange}
                  fullWidth
                  size="small"
                  helperText="Usuario/credencial con el que se ejecuta la prueba"
                />
                <TextField
                  label="Perfil / Rol del Usuario"
                  name="perfil_prueba"
                  placeholder="ej: Mesa de Entradas, Administrador, Consulta"
                  value={form.perfil_prueba}
                  onChange={handleChange}
                  fullWidth
                  size="small"
                  helperText="Rol/perfil asignado en el sistema evaluado"
                />
              </Stack>
            </Box>

            <TextField
              label="Precondiciones"
              name="precondiciones"
              value={form.precondiciones}
              onChange={handleChange}
              multiline
              minRows={2}
              fullWidth
            />

            <TextField
              label="Postcondiciones"
              name="postcondiciones"
              value={form.postcondiciones}
              onChange={handleChange}
              multiline
              minRows={2}
              fullWidth
            />

            <TextField
              select
              label="Estado"
              name="estado"
              value={form.estado}
              onChange={handleChange}
              fullWidth
            >
              <MenuItem value="activo">Activo</MenuItem>
              <MenuItem value="inactivo">Inactivo</MenuItem>
              <MenuItem value="borrador">Borrador</MenuItem>
            </TextField>

            <TextField
              label="Porcentaje de aceptación (%)"
              name="porcentaje_aceptacion"
              value={form.porcentaje_aceptacion}
              onChange={handleChange}
              onBlur={handlePorcentajeBlur}
              onKeyDown={(e) => {
                if (["e", "E", "+", "-"].includes(e.key)) {
                  e.preventDefault();
                }
              }}
              type="number"
              inputProps={{ min: 1, max: 100, step: 1 }}
              helperText={
                form.porcentaje_aceptacion !== "" &&
                (Number(form.porcentaje_aceptacion) < 1 || Number(form.porcentaje_aceptacion) > 100)
                  ? "El valor debe estar estrictamente entre 1% y 100%"
                  : "Porcentaje mínimo de éxito requerido (entre 1% y 100%)"
              }
              error={
                form.porcentaje_aceptacion !== "" &&
                (Number(form.porcentaje_aceptacion) < 1 || Number(form.porcentaje_aceptacion) > 100)
              }
              fullWidth
            />

            <Box sx={{ display: "flex", justifyContent: "flex-end", mt: 2 }}>
              <Tooltip title={!puedeGuardar ? `No tenés permiso para ${isEdit ? "guardar cambios" : "crear casos"} (requiere '${isEdit ? "caso_editar" : "caso_crear"}')` : ""}>
                <span>
                  <Button type="submit" variant="contained" disabled={!puedeGuardar} startIcon={<SaveIcon />}>
                    {isEdit ? "Guardar cambios" : "Crear caso"}
                  </Button>
                </span>
              </Tooltip>
            </Box>
          </Stack>
        </form>
      </Paper>
    </Box>
  );
}
