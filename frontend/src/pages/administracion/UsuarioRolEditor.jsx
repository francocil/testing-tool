// ============================================================
//  USUARIO ROL EDITOR - GESTIÓN DE ROLES POR USUARIO (Fase 4)
// ============================================================

import { useEffect, useState } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Box,
  CircularProgress,
  FormGroup,
  FormControlLabel,
  Checkbox,
  Stack,
  Paper
} from "@mui/material";
import AdminPanelSettingsIcon from "@mui/icons-material/AdminPanelSettings";

import { getRoles } from "../../api/roles";
import {
  getRolesPorUsuario,
  asignarRolAUsuario,
  quitarRolDeUsuario
} from "../../api/usuarioRol";

export default function UsuarioRolEditor({ usuario, onClose }) {
  const [roles, setRoles] = useState([]);
  const [rolesUsuario, setRolesUsuario] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  // ------------------------------------------------------------
  // Carga de datos (Roles globales + Asignaciones actuales)
  // ------------------------------------------------------------
  const loadData = async () => {
    setLoading(true);
    try {
      // Carga paralela para optimizar tiempos de respuesta
      const [allRoles, userRoles] = await Promise.all([
        getRoles(),
        getRolesPorUsuario(usuario.id)
      ]);
      setRoles(allRoles);
      setRolesUsuario(userRoles);
    } catch (err) {
      console.error("Error cargando roles de usuario:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (usuario?.id) loadData();
  }, [usuario?.id]);

  // ------------------------------------------------------------
  // Verificación y Cambio de Estado
  // ------------------------------------------------------------
  const hasRole = (rolId) => rolesUsuario.some((r) => r.rol_id === rolId);

  const toggleRol = async (rol) => {
    setUpdating(true);
    try {
      if (hasRole(rol.id)) {
        const ur = rolesUsuario.find((r) => r.rol_id === rol.id);
        await quitarRolDeUsuario(ur.id);
      } else {
        await asignarRolAUsuario(usuario.id, rol.id);
      }
      // Recarga inmediata para sincronizar con auditoría forense (SDD-02)
      const newUserRoles = await getRolesPorUsuario(usuario.id);
      setRolesUsuario(newUserRoles);
    } catch (err) {
      alert("Error al actualizar la configuración de seguridad.");
    } finally {
      setUpdating(false);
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
      <DialogTitle sx={{ bgcolor: "rgba(0, 92, 162, 0.05)", borderBottom: '1px solid rgba(0,0,0,0.1)' }}>
        <Stack direction="row" spacing={1} alignItems="center">
          <AdminPanelSettingsIcon color="primary" />
          <Box>
            <Typography variant="h6" fontWeight={800}>Roles del Usuario</Typography>
            <Typography variant="caption" color="text.secondary">Agente: {usuario.nombre}</Typography>
          </Box>
        </Stack>
      </DialogTitle>

      <DialogContent dividers sx={{ py: 3 }}>
        {loading ? (
          <Box textAlign="center" py={5}><CircularProgress /></Box>
        ) : (
          <FormGroup>
            {roles.map((rol) => (
              <Paper
                key={rol.id}
                elevation={0}
                sx={{
                  // 🔥 REQUERIMIENTO: Uno debajo de otro con separación del alto del checkbox
                  mb: "18px", 
                  p: 1,
                  px: 2,
                  borderRadius: 2,
                  border: '1px solid',
                  borderColor: hasRole(rol.id) ? 'primary.light' : 'divider',
                  bgcolor: hasRole(rol.id) ? 'rgba(0, 92, 162, 0.03)' : 'transparent',
                  transition: 'all 0.2s',
                  '&:hover': { bgcolor: 'rgba(0,0,0,0.02)' }
                }}
              >
                <FormControlLabel
                  control={
                    <Checkbox 
                      checked={hasRole(rol.id)} 
                      onChange={() => toggleRol(rol)}
                      disabled={updating}
                    />
                  }
                  label={
                    <Typography variant="body2" fontWeight={700}>
                      {rol.nombre}
                    </Typography>
                  }
                  sx={{ width: '100%', m: 0 }}
                />
              </Paper>
            ))}
          </FormGroup>
        )}
      </DialogContent>

      <DialogActions sx={{ p: 2, bgcolor: "rgba(0,0,0,0.02)" }}>
        <Button onClick={onClose} variant="outlined" color="primary" fullWidth>
          Finalizar Asignación
        </Button>
      </DialogActions>
    </Dialog>
  );
}