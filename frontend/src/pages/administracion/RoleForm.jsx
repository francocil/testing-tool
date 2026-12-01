// ============================================================
//  ROLE FORM - GESTIÓN DE ROLES (ESTILO PROYECTOS)
// ============================================================

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  Stack,
  Typography,
  Box,
  CircularProgress,
  Alert
} from "@mui/material";

import SaveIcon from "@mui/icons-material/Save";
import SecurityIcon from "@mui/icons-material/Security";
import { createRol, updateRol } from "../../api/roles";

export default function RoleForm({ role, onClose, onSaved }) {
  const [nombre, setNombre] = useState(role ? role.nombre : "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const isEdit = Boolean(role);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!nombre.trim()) return;

    setLoading(true);
    setError(null);
    try {
      if (isEdit) {
        await updateRol(role.id, { nombre: nombre.trim() });
      } else {
        await createRol({ nombre: nombre.trim() });
      }
      onSaved();
    } catch (err) {
      setError(err.response?.data?.detail || "Ocurrió un error al guardar el rol.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog 
      open={true} 
      onClose={onClose} 
      fullWidth 
      maxWidth="xs"
      PaperProps={{
        sx: {
          borderRadius: 3,
          background: (theme) => theme.palette.mode === 'light' ? "rgba(255,255,255,0.9)" : "rgba(30,30,30,0.9)",
          backdropFilter: "blur(10px)",
        }
      }}
    >
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <SecurityIcon color="primary" />
        <Typography variant="h6" fontWeight={700}>
          {isEdit ? "Editar Rol" : "Nuevo Rol Institucional"}
        </Typography>
      </DialogTitle>

      <form onSubmit={handleSubmit}>
        <DialogContent dividers>
          <Stack spacing={3} sx={{ mt: 1 }}>
            {error && <Alert severity="error">{error}</Alert>}
            
            <TextField
              fullWidth
              label="Nombre del Rol"
              placeholder="EJ: SUPERVISOR_TECNICO"
              value={nombre}
              onChange={(e) => setNombre(e.target.value.toUpperCase())}
              required
              autoFocus
              helperText="Use mayúsculas y guiones bajos para nombres técnicos."
            />
            
            <Typography variant="caption" color="text.secondary">
              Los cambios en el nombre del rol afectarán la visibilidad de los usuarios asociados de forma inmediata.
            </Typography>
          </Stack>
        </DialogContent>

        <DialogActions sx={{ p: 2, gap: 1 }}>
          <Button onClick={onClose} color="inherit">
            Cancelar
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={loading || !nombre.trim()}
            startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <SaveIcon />}
          >
            {loading ? "Guardando..." : "Guardar Rol"}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}