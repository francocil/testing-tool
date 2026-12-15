import { useState, useEffect } from "react";
import {
  Dialog, DialogTitle, DialogContent, DialogActions, TextField,
  Button, Stack, Typography, Alert, CircularProgress, MenuItem
} from "@mui/material";

import PersonAddIcon from "@mui/icons-material/PersonAdd";
import { createUsuario, updateUsuario } from "../../api/usuario";
import { getAgentes } from "../../api/agentes";
/**
 * Formulario institucional para la gestión de usuarios (Task 56/58/171/172).
 * Soporta creación manual y creación vinculada desde la ficha de Agente (SRS-1.2).
 */

export default function UserForm({ user, prefilledAgente, onClose, onSaved }) {
  const [agentes, setAgentes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingAgentes, setLoadingAgentes] = useState(false);
  const [error, setError] = useState(null);

  const isEdit = Boolean(user);
  const isFromAgente = Boolean(prefilledAgente);

  // Inicializamos el formulario: al habilitar acceso desde Agente, la contraseña inicial es igual al correo.
  const [form, setForm] = useState({
    nombre: user?.nombre || prefilledAgente?.apellido_nombre || "",
    email: user?.email || prefilledAgente?.email || "",
    password: !user && prefilledAgente?.email ? prefilledAgente.email : "",
    agente_id: user?.agente_id || prefilledAgente?.id || "",
    telegram_chat_id: user?.telegram_chat_id || ""
  });

  useEffect(() => {
    if (!isFromAgente) {
      const loadAgentes = async () => {
        setLoadingAgentes(true);
        try {
          const data = await getAgentes();
          setAgentes(data || []);
        } catch (err) {
          console.error("Error al cargar agentes para vinculación");
        } finally {
          setLoadingAgentes(false);
        }
      };
      loadAgentes();
    }
  }, [isFromAgente]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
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
      <DialogTitle component="div" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <PersonAddIcon color="primary" />
        <Typography variant="h6" fontWeight={700}>
          {isEdit ? "Editar Usuario" : isFromAgente ? "Habilitar Acceso a Agente" : "Nuevo Usuario"}
        </Typography>
      </DialogTitle>

      <form onSubmit={handleSubmit}>
        <DialogContent dividers>
          <Stack spacing={2.5}>
            {error && <Alert severity="error">{error}</Alert>}
            <TextField
              label="Nombre Completo"
              fullWidth
              required
              disabled={isFromAgente && !isEdit}
              value={form.nombre}
              onChange={(e) => setForm({ ...form, nombre: e.target.value })}
            />

            <TextField
              label="Correo Electrónico"
              type="email"
              fullWidth
              required
              disabled={isEdit || isFromAgente}
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />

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
                  ? "Dejar en blanco para mantener"
                  : isFromAgente
                  ? "Igual al correo electrónico. Se enviará un correo con el enlace para cambiar la contraseña."
                  : "Asigne una contraseña inicial (se enviará correo con enlace para cambiarla)"
              }
            />

            <TextField
              label="Chat ID de Telegram"
              fullWidth
              placeholder="ej: 123456789"
              value={form.telegram_chat_id}
              onChange={(e) => setForm({ ...form, telegram_chat_id: e.target.value })}
              helperText="ID numérico de Telegram para recepción de alertas automáticas"
            />

            {isFromAgente ? (

              <TextField
                label="Vínculo Institucional"
                fullWidth
                disabled
                value={`${prefilledAgente?.apellido_nombre || ""} (Agente Seleccionado)`}
              />
            ) : (
              <TextField
                select
                label="Vínculo Institucional"
                fullWidth
                value={form.agente_id}
                disabled={isEdit}
                onChange={(e) => setForm({ ...form, agente_id: e.target.value })}
              >
                <MenuItem value=""><em>Sin vincular</em></MenuItem>

                {agentes.map((a) => (
                  <MenuItem key={a.id} value={a.id}>
                    {a.apellido_nombre} ({a.dni})
                  </MenuItem>
                ))}
              </TextField>
            )}
          </Stack>
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button onClick={onClose}>Cancelar</Button>
          <Button
            type="submit"
            variant="contained"
            disabled={loading}
            startIcon={loading && <CircularProgress size={20} color="inherit" />}
          >
            {isEdit ? "Actualizar" : "Crear y Vincular"}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

