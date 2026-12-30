import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  Stack,
  Typography,
  Alert,
  CircularProgress,
  Autocomplete,
  Box,
  Chip,
  Link,
} from "@mui/material";

import PersonAddIcon from "@mui/icons-material/PersonAdd";
import { createUsuario, updateUsuario, getUsuarios } from "../../api/usuario";
import { getAgentes } from "../../api/agentes";

/**
 * Formulario institucional para la gestión de usuarios.
 * Todo nuevo usuario parte obligatoriamente de una persona física (Agente) existente
 * sin cuenta previa. Nombre Completo y Correo se toman en modo solo lectura del Agente.
 */
export default function UserForm({ user, prefilledAgente, existingUsers, onClose, onSaved }) {
  const navigate = useNavigate();
  const [agentes, setAgentes] = useState([]);
  const [usuariosExistentes, setUsuariosExistentes] = useState(
    Array.isArray(existingUsers) ? existingUsers : []
  );
  const [loading, setLoading] = useState(false);
  const [loadingAgentes, setLoadingAgentes] = useState(false);
  const [error, setError] = useState(null);

  const isEdit = Boolean(user);
  const isFromAgente = Boolean(prefilledAgente);

  const [selectedAgente, setSelectedAgente] = useState(prefilledAgente || null);

  const [form, setForm] = useState({
    nombre: user?.nombre || prefilledAgente?.apellido_nombre || "",
    email: user?.email || prefilledAgente?.email || "",
    password: !user && prefilledAgente?.email ? prefilledAgente.email : "",
    agente_id: user?.agente_id || prefilledAgente?.id || "",
    telegram_chat_id: user?.telegram_chat_id || "",
  });

  useEffect(() => {
    if (isFromAgente) return;
    const loadDatos = async () => {
      setLoadingAgentes(true);
      try {
        const [agentesData, usuariosData] = await Promise.all([
          getAgentes(),
          Array.isArray(existingUsers) ? Promise.resolve(existingUsers) : getUsuarios(),
        ]);
        const listaAgentes = Array.isArray(agentesData) ? agentesData : [];
        const listaUsuarios = Array.isArray(usuariosData) ? usuariosData : [];
        setAgentes(listaAgentes);
        setUsuariosExistentes(listaUsuarios);

        if (isEdit && user?.agente_id) {
          const found = listaAgentes.find((a) => a.id === user.agente_id);
          if (found) setSelectedAgente(found);
        }
      } catch (err) {
        console.error("Error al cargar agentes para vinculación:", err);
      } finally {
        setLoadingAgentes(false);
      }
    };
    loadDatos();
  }, [isFromAgente, isEdit, user?.agente_id, existingUsers]);

  // Agentes disponibles (que aún no tienen una cuenta de usuario vinculada)
  const agentesDisponibles = useMemo(() => {
    const ocupados = new Set(
      (usuariosExistentes || [])
        .map((u) => u.agente_id)
        .filter((id) => id !== null && id !== undefined)
    );
    return (agentes || [])
      .filter((a) => !ocupados.has(a.id))
      .sort((a, b) =>
        (a.apellido_nombre || "").localeCompare(b.apellido_nombre || "", "es", {
          sensitivity: "base",
        })
      );
  }, [agentes, usuariosExistentes]);

  const handleSelectAgente = (_, agente) => {
    setSelectedAgente(agente);
    setError(null);
    if (agente) {
      setForm((prev) => ({
        ...prev,
        agente_id: agente.id,
        nombre: agente.apellido_nombre || "",
        email: agente.email || "",
        password: prev.password || agente.email || "",
      }));
    } else {
      setForm((prev) => ({
        ...prev,
        agente_id: "",
        nombre: "",
        email: "",
        password: "",
      }));
    }
  };

  const agenteSinEmail = !isEdit && Boolean(form.agente_id) && !(form.email || "").trim();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!isEdit && !form.agente_id) {
      setError("Debés seleccionar una persona física (Agente) existente.");
      return;
    }
    if (!isEdit && !(form.email || "").trim()) {
      setError("El agente seleccionado no tiene correo electrónico cargado. Editá su ficha en Agentes primero.");
      return;
    }

    setLoading(true);
    try {
      const payload = { ...form };
      if (!payload.agente_id) delete payload.agente_id;
      if (!payload.telegram_chat_id?.trim()) delete payload.telegram_chat_id;
      if (isEdit) {
        if (!payload.password) delete payload.password;
        await updateUsuario(user.id, payload);
      } else {
        await createUsuario(payload);
      }
      onSaved();
    } catch (err) {
      setError(err.response?.data?.detail || "Ocurrió un error al procesar el usuario.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle component="div" sx={{ display: "flex", alignItems: "center", gap: 1 }}>
        <PersonAddIcon color="primary" />
        <Typography variant="h6" fontWeight={700}>
          {isEdit
            ? "Editar Usuario"
            : isFromAgente
            ? "Habilitar Acceso a Agente"
            : "Nuevo Usuario"}
        </Typography>
      </DialogTitle>

      <form onSubmit={handleSubmit}>
        <DialogContent dividers>
          <Stack spacing={2.2}>
            {error && <Alert severity="error">{error}</Alert>}

            {/* 1. BUSCADOR DE PERSONA FÍSICA / AGENTE (PRIMER CAMPO EN ALTA) */}
            {!isEdit && !isFromAgente && (
              <Box>
                <Autocomplete
                  options={agentesDisponibles}
                  loading={loadingAgentes}
                  value={selectedAgente}
                  onChange={handleSelectAgente}
                  isOptionEqualToValue={(opt, val) => opt.id === val?.id}
                  getOptionLabel={(opt) =>
                    opt ? `${opt.apellido_nombre || ""}${opt.dni ? ` — DNI ${opt.dni}` : ""}` : ""
                  }
                  filterOptions={(options, { inputValue }) => {
                    const q = (inputValue || "").trim().toLowerCase();
                    if (!q) return options;
                    return options.filter(
                      (a) =>
                        (a.apellido_nombre || "").toLowerCase().includes(q) ||
                        String(a.dni || "").toLowerCase().includes(q) ||
                        (a.email || "").toLowerCase().includes(q)
                    );
                  }}
                  noOptionsText={
                    loadingAgentes
                      ? "Cargando agentes..."
                      : "No hay personas disponibles sin usuario"
                  }
                  renderOption={(props, option) => {
                    const { key, ...rest } = props;
                    return (
                      <li key={key} {...rest}>
                        <Box sx={{ width: "100%" }}>
                          <Typography variant="body2" fontWeight={600}>
                            {option.apellido_nombre}
                          </Typography>
                          <Stack direction="row" spacing={1} alignItems="center">
                            {option.dni && (
                              <Typography variant="caption" color="text.secondary">
                                DNI: {option.dni}
                              </Typography>
                            )}
                            {option.email ? (
                              <Typography variant="caption" color="primary">
                                {option.email}
                              </Typography>
                            ) : (
                              <Chip label="Sin email" size="small" color="warning" sx={{ height: 18, fontSize: "0.68rem" }} />
                            )}
                          </Stack>
                        </Box>
                      </li>
                    );
                  }}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      label="Buscar Persona / Agente *"
                      placeholder="Escribí apellido, nombre, DNI o correo..."
                      required
                      InputProps={{
                        ...params.InputProps,
                        endAdornment: (
                          <>
                            {loadingAgentes ? <CircularProgress color="inherit" size={18} /> : null}
                            {params.InputProps.endAdornment}
                          </>
                        ),
                      }}
                    />
                  )}
                />
                <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.75 }}>
                  Solo se listan personas sin usuario asignado. ¿No está en la lista?{" "}
                  <Link
                    component="button"
                    type="button"
                    underline="hover"
                    onClick={() => {
                      onClose();
                      navigate("/administracion/agentes");
                    }}
                    sx={{ fontWeight: 700 }}
                  >
                    Dar de alta en Agentes
                  </Link>
                </Typography>
              </Box>
            )}

            {isFromAgente && (
              <TextField
                label="Persona / Agente Vinculado"
                fullWidth
                disabled
                value={`${prefilledAgente?.apellido_nombre || ""}${prefilledAgente?.dni ? ` (DNI ${prefilledAgente.dni})` : ""}`}
              />
            )}

            {isEdit && (
              <TextField
                label="Vínculo Institucional"
                fullWidth
                disabled
                value={
                  selectedAgente
                    ? `${selectedAgente.apellido_nombre}${selectedAgente.dni ? ` (DNI ${selectedAgente.dni})` : ""}`
                    : user?.agente_id
                    ? `Agente #${user.agente_id}`
                    : "Cuenta de sistema (sin vínculo institucional)"
                }
              />
            )}

            {agenteSinEmail && (
              <Alert severity="warning">
                Esta persona no tiene correo electrónico cargado en <strong>Agentes</strong>. Completá su email primero para poder crearle acceso.
              </Alert>
            )}

            {/* 2. NOMBRE Y CORREO (SOLO LECTURA TOMADOS DEL AGENTE) */}
            <TextField
              label="Nombre Completo"
              fullWidth
              required
              disabled={!isEdit || Boolean(user?.agente_id)}
              value={form.nombre}
              onChange={(e) => setForm({ ...form, nombre: e.target.value })}
              helperText={!isEdit ? "Se completa automáticamente desde el Agente seleccionado" : ""}
            />

            <TextField
              label="Correo Electrónico"
              type="email"
              fullWidth
              required
              disabled
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              helperText={!isEdit ? "Se toma automáticamente de la ficha del Agente" : ""}
            />

            {/* 3. CONTRASEÑA */}
            <TextField
              label={isEdit ? "Nueva Contraseña (Opcional)" : "Contraseña de Acceso"}
              type={isFromAgente && !isEdit ? "text" : "password"}
              fullWidth
              required={!isEdit}
              disabled={isFromAgente && !isEdit}
              autoComplete="new-password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              helperText={
                isEdit
                  ? "Dejar en blanco para mantener la actual"
                  : isFromAgente
                  ? "Igual al correo electrónico. Se enviará un correo con el enlace para cambiar la contraseña."
                  : "Se precarga con el correo del agente (podés cambiarla). Se enviará correo con enlace para actualizarla."
              }
            />

            {/* 4. TELEGRAM */}
            <TextField
              label="Chat ID de Telegram"
              fullWidth
              placeholder="ej: 123456789"
              value={form.telegram_chat_id}
              onChange={(e) => setForm({ ...form, telegram_chat_id: e.target.value })}
              helperText="ID numérico de Telegram para recepción de alertas automáticas"
            />
          </Stack>
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button onClick={onClose}>Cancelar</Button>
          <Button
            type="submit"
            variant="contained"
            disabled={loading || (!isEdit && (!form.agente_id || agenteSinEmail))}
            startIcon={loading && <CircularProgress size={20} color="inherit" />}
          >
            {isEdit ? "Actualizar" : "Crear y Vincular"}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
