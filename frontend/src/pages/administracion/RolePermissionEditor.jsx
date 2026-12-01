// ============================================================
//  ROLE PERMISSION EDITOR - MATRIZ DE PERMISOS (ESTILO PROYECTO)
// ============================================================

import { useEffect, useState, useMemo } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Box,
  CircularProgress,
  Grid,
  Checkbox,
  FormControlLabel,
  Paper,
  Stack,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Divider,
  Chip
} from "@mui/material";

import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import SecurityIcon from "@mui/icons-material/Security";
import ShieldIcon from "@mui/icons-material/Shield";

import { getPermisos } from "../../api/permisos";
import {
  getPermisosPorRol,
  asignarPermisoARol,
  quitarPermisoDeRol
} from "../../api/rolPermiso";

const CATEGORIAS = {
  "PROYECTOS": "proyecto_",
  "MÓDULOS": "modulo_",
  "CASOS": "caso_",
  "PASOS": "paso_",
  "EJECUCIONES": "ejecucion_",
  "APIS": "api_",
  "DOCUMENTOS": ["ver_documentos", "crear_documentos", "eliminar_documento", "descargar_documento"],
  "SEGURIDAD": "seguridad_",
  "ORGANIGRAMA": ["ver_reparticiones", "crear_reparticion", "editar_reparticion", "eliminar_reparticion", "ver_direcciones", "crear_direccion", "editar_direccion", "eliminar_direccion", "ver_areas", "crear_area", "editar_area", "eliminar_area", "ver_organigrama"],
  "AUDITORÍA": "auditoria_",
  "CONFIGURACIÓN VISUAL": "apariencia_",
  "PARÁMETROS": "parametro_"
};

export default function RolePermissionEditor({ role, onClose }) {
  const [permisos, setPermisos] = useState([]);
  const [permisosRol, setPermisosRol] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [allPerms, rolePerms] = await Promise.all([
        getPermisos(),
        getPermisosPorRol(role.id)
      ]);
      setPermisos(allPerms);
      setPermisosRol(rolePerms);
    } catch (err) {
      console.error("Error en Matriz:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (role?.id) loadData();
  }, [role?.id]);

  const hasPerm = (permisoId) => permisosRol.some((p) => p.permiso_id === permisoId);

  const togglePermiso = async (permiso) => {
    setUpdating(true);
    try {
      if (hasPerm(permiso.id)) {
        const rp = permisosRol.find((p) => p.permiso_id === permiso.id);
        await quitarPermisoDeRol(rp.id);
      } else {
        await asignarPermisoARol(role.id, permiso.id);
      }
      // Recarga inmediata para sincronizar con auditoría forense
      const newRolePerms = await getPermisosPorRol(role.id);
      setPermisosRol(newRolePerms);
    } catch (err) {
      alert("Error al actualizar la matriz de seguridad.");
    } finally {
      setUpdating(false);
    }
  };

  const groupedPerms = useMemo(() => {
    const groups = {};
    Object.keys(CATEGORIAS).forEach(cat => groups[cat] = []);
    groups["OTROS"] = [];

    permisos.forEach(p => {
      let matched = false;
      for (const [nombreCat, criteria] of Object.entries(CATEGORIAS)) {
        if (Array.isArray(criteria)) {
          if (criteria.includes(p.nombre)) { groups[nombreCat].push(p); matched = true; break; }
        } else {
          if (p.nombre.startsWith(criteria)) { groups[nombreCat].push(p); matched = true; break; }
        }
      }
      if (!matched) groups["OTROS"].push(p);
    });
    return groups;
  }, [permisos]);

  return (
    <Dialog 
      open={true} 
      onClose={onClose} 
      fullWidth 
      maxWidth="md" 
      scroll="paper"
      PaperProps={{
        sx: {
          borderRadius: 3,
          background: (theme) => theme.palette.mode === 'light' ? "rgba(255,255,255,0.9)" : "rgba(20,20,20,0.9)",
          backdropFilter: "blur(15px)",
        }
      }}
    >
      <DialogTitle sx={{ bgcolor: "rgba(0, 92, 162, 0.05)", borderBottom: "1px solid rgba(0,0,0,0.1)" }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center">
          <Stack direction="row" spacing={1} alignItems="center">
            <ShieldIcon color="primary" />
            <Box>
              <Typography variant="h6" fontWeight={800}>Matriz de Seguridad</Typography>
              <Typography variant="caption" color="text.secondary">Rol: {role.nombre}</Typography>
            </Box>
          </Stack>
          {updating && <CircularProgress size={20} />}
        </Stack>
      </DialogTitle>

      <DialogContent dividers sx={{ py: 3 }}>
        {loading ? (
          <Box textAlign="center" py={10}><CircularProgress /></Box>
        ) : (
          <Stack spacing={2}>
            {Object.entries(groupedPerms).map(([cat, perms]) => (
              perms.length > 0 && (
                <Accordion 
                  key={cat} 
                  defaultExpanded={cat === "SEGURIDAD"}
                  sx={{ 
                    borderRadius: 2, 
                    boxShadow: 'none',
                    border: '1px solid rgba(0,0,0,0.08)',
                    '&:before': { display: 'none' } 
                  }}
                >
                  <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                    <Stack direction="row" spacing={2} alignItems="center">
                      <Typography fontWeight={700} color="primary" variant="subtitle2">{cat}</Typography>
                      <Chip label={perms.length} size="small" variant="outlined" sx={{ height: 20, fontSize: '0.65rem' }} />
                    </Stack>
                  </AccordionSummary>
                  <AccordionDetails sx={{ bgcolor: "rgba(0,0,0,0.01)" }}>
                    <Grid container spacing={1.5}>
                      {perms.map((p) => (
                        <Grid item xs={12} sm={6} key={p.id}>
                          <Paper 
                            elevation={0}
                            sx={{ 
                              p: 1, 
                              px: 2,
                              borderRadius: 2,
                              border: '1px solid',
                              borderColor: hasPerm(p.id) ? 'primary.light' : 'divider',
                              bgcolor: hasPerm(p.id) ? 'rgba(0, 92, 162, 0.03)' : 'background.paper',
                              transition: 'all 0.2s'
                            }}
                          >
                            <FormControlLabel
                              control={
                                <Checkbox 
                                  checked={hasPerm(p.id)} 
                                  onChange={() => togglePermiso(p)} 
                                  disabled={updating}
                                  size="small"
                                />
                              }
                              label={
                                <Box>
                                  <Typography variant="body2" fontWeight={600} sx={{ fontSize: '0.85rem' }}>{p.nombre}</Typography>
                                  <Typography variant="caption" display="block" sx={{ opacity: 0.7, lineHeight: 1.1 }}>{p.descripcion}</Typography>
                                </Box>
                              }
                            />
                          </Paper>
                        </Grid>
                      ))}
                    </Grid>
                  </AccordionDetails>
                </Accordion>
              )
            ))}
          </Stack>
        )}
      </DialogContent>

      <DialogActions sx={{ p: 2, bgcolor: "rgba(0,0,0,0.02)" }}>
        <Button onClick={onClose} variant="outlined" color="primary">Finalizar Revisión</Button>
      </DialogActions>
    </Dialog>
  );
}