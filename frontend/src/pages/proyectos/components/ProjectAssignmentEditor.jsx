// ============================================================
//  PROJECT ASSIGNMENT EDITOR (Glassmorphism + MUI)
// ============================================================

import { useEffect, useState } from "react";
import {
  Box,
  Paper,
  Typography,
  Stack,
  Button,
  Autocomplete,
  TextField,
  Divider,
  List,
  ListItem,
  ListItemText,
  CircularProgress,
} from "@mui/material";

import {
  getAsignacionesPorProyecto,
  asignarUsuarioAProyecto,
  quitarUsuarioDeProyecto,
} from "../../../api/usuarioProyecto";

import { getUsuarios } from "../../../api/usuario";
import usePermission from "../../../hooks/usePermission";

const ProjectAssignmentEditor = ({ proyectoId }) => {
  const { can } = usePermission();
  const canAssign = can("seguridad_usuario_rol_asignar");

  const [usuarios, setUsuarios] = useState([]);
  const [asignados, setAsignados] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [loading, setLoading] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const asignaciones = await getAsignacionesPorProyecto(proyectoId);
      setAsignados(asignaciones || []);
    } catch (err) {
      console.error("Error al cargar asignaciones del proyecto:", err);
    }

    if (canAssign) {
      try {
        const allUsers = await getUsuarios();
        setUsuarios(allUsers || []);
      } catch (err) {
        console.error("Error al cargar lista de usuarios:", err);
      }
    }
    setLoading(false);
  };

  useEffect(() => {
    if (proyectoId) {
      loadData();
    }
  }, [proyectoId, canAssign]);

  const handleAssign = async () => {
    if (!selectedUser) return;

    try {
      await asignarUsuarioAProyecto({
        usuario_id: selectedUser.id,
        proyecto_id: proyectoId,
      });

      setSelectedUser(null);
      await loadData();
    } catch (err) {
      alert(err.response?.data?.detail || "Error al asignar el usuario al proyecto.");
    }
  };

  const handleRemove = async (asignacionId) => {
    try {
      await quitarUsuarioDeProyecto(asignacionId);
      await loadData();
    } catch (err) {
      alert("Error al quitar la asignación.");
    }
  };

  return (
    <Paper
      elevation={2}
      sx={{
        p: 3,
        borderRadius: 3,
        background: (theme) =>
          theme.palette.mode === "light"
            ? "rgba(255,255,255,0.95)"
            : "rgba(25,25,25,0.95)",
      }}
    >
      <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
        Asignación de Usuarios al Proyecto
      </Typography>

      {/* SELECTOR DE USUARIO (SOLO CON PERMISO) */}
      {canAssign && (
        <Box sx={{ mb: 3 }}>
          <Autocomplete
            options={usuarios}
            getOptionLabel={(u) => `${u.nombre} (${u.email})`}
            value={selectedUser}
            onChange={(e, value) => setSelectedUser(value)}
            disabled={loading}
            renderInput={(params) => (
              <TextField {...params} label="Seleccionar usuario para asignar" size="small" />
            )}
          />

          <Button
            variant="contained"
            sx={{ mt: 1.5 }}
            onClick={handleAssign}
            disabled={!selectedUser || loading}
          >
            Asignar usuario
          </Button>

          <Divider sx={{ my: 2.5 }} />
        </Box>
      )}

      {/* LISTA DE ASIGNADOS */}
      <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 1 }}>
        Usuarios Asignados ({asignados.length})
      </Typography>

      {loading && asignados.length === 0 ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 2 }}>
          <CircularProgress size={24} />
        </Box>
      ) : (
        <List size="small">
          {asignados.map((a) => (
            <ListItem
              key={a.id}
              secondaryAction={
                canAssign ? (
                  <Button
                    variant="outlined"
                    color="error"
                    size="small"
                    onClick={() => handleRemove(a.id)}
                  >
                    Quitar
                  </Button>
                ) : null
              }
            >
              <ListItemText
                primary={`${a.usuario?.nombre || 'Usuario'} (${a.usuario?.email || '-'})`}
                secondary={`Asignado el ${new Date(
                  a.fecha_asignacion
                ).toLocaleString()}`}
              />
            </ListItem>
          ))}

          {asignados.length === 0 && (
            <Typography variant="body2" color="text.secondary" sx={{ fontStyle: "italic", py: 1 }}>
              No hay usuarios asignados a este proyecto todavía.
            </Typography>
          )}
        </List>
      )}
    </Paper>
  );
};

export default ProjectAssignmentEditor;
