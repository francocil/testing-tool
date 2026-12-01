import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Box, Typography, Paper, Stack, Button, TextField, MenuItem,
  Breadcrumbs, Link, CircularProgress, Alert
} from "@mui/material";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";

import { getProyectos } from "../../api/proyectos";
import { getModulosPorProyecto } from "../../api/modulos";
import { getCasosPorModulo } from "../../api/casosPrueba";
import { crearEjecucion } from "../../api/ejecuciones";
import usePermission from "../../hooks/usePermission";

export default function EjecucionCreatePage() {
  const navigate = useNavigate();
  const { user } = usePermission();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const [proyectos, setProyectos] = useState([]);
  const [modulos, setModulos] = useState([]);
  const [casos, setCasos] = useState([]);

  const [form, setForm] = useState({
    proyectoId: "",
    moduloId: "",
    casoId: "",
    modo: "automatico"
  });

  // Cargar proyectos
  useEffect(() => {
    getProyectos()
      .then(setProyectos)
      .catch(() => setError("Error al cargar proyectos"));
  }, []);

  // Cargar módulos al seleccionar proyecto
  const handleProyectoChange = async (id) => {
    setForm({ ...form, proyectoId: id, moduloId: "", casoId: "" });
    setCasos([]);
    try {
      const data = await getModulosPorProyecto(id);
      setModulos(data);
    } catch {
      setError("Error al cargar módulos");
    }
  };

  // Cargar casos al seleccionar módulo
  const handleModuloChange = async (id) => {
    setForm({ ...form, moduloId: id, casoId: "" });
    try {
      const data = await getCasosPorModulo(id);
      setCasos(data.filter(c => c.estado === "activo"));
    } catch {
      setError("Error al cargar casos");
    }
  };

  // Crear ejecución y navegar con ID (Task 77)
  const handleStart = async () => {
    if (!form.casoId) return;

    setLoading(true);
    try {
      const nueva = await crearEjecucion({
        caso_id: Number(form.casoId),
        usuario_id: user.id,
        modo: form.modo
      });

      // 🔥 FIX TASK 77: Navegación con ID de ejecución
      navigate(
        `/proyectos/${form.proyectoId}/modulos/${form.moduloId}/casos/${form.casoId}/ejecucion/${nueva.id}`
      );

    } catch (err) {
      setError(err.response?.data?.detail || "No se pudo iniciar la ejecución");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box p={3}>
      <Typography variant="h4" fontWeight={700} mb={3} color="primary">
        Nueva Ejecución de Prueba
      </Typography>

      <Paper
        sx={{
          p: 4,
          borderRadius: 3,
          maxWidth: 600,
          background: "rgba(255,255,255,0.05)",
          backdropFilter: "blur(10px)"
        }}
      >
        <Stack spacing={3}>
          {error && <Alert severity="error">{error}</Alert>}

          <TextField
            select
            fullWidth
            label="1. Seleccionar Proyecto"
            value={form.proyectoId}
            onChange={(e) => handleProyectoChange(e.target.value)}
          >
            {proyectos.map((p) => (
              <MenuItem key={p.id} value={p.id}>
                {p.nombre}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            select
            fullWidth
            label="2. Seleccionar Módulo"
            value={form.moduloId}
            disabled={!form.proyectoId}
            onChange={(e) => handleModuloChange(e.target.value)}
          >
            {modulos.map((m) => (
              <MenuItem key={m.id} value={m.id}>
                {m.nombre}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            select
            fullWidth
            label="3. Seleccionar Caso de Prueba"
            value={form.casoId}
            disabled={!form.moduloId}
            onChange={(e) => setForm({ ...form, casoId: e.target.value })}
            helperText="Solo se listan casos en estado 'ACTIVO'"
          >
            {casos.map((c) => (
              <MenuItem key={c.id} value={c.id}>
                {c.nombre} (v{c.version_actual})
              </MenuItem>
            ))}
          </TextField>

          <TextField
            select
            fullWidth
            label="4. Modo de Ejecución"
            value={form.modo}
            onChange={(e) => setForm({ ...form, modo: e.target.value })}
          >
            <MenuItem value="automatico">Automático (Completo)</MenuItem>
            <MenuItem value="paso_a_paso">Paso a Paso (Manual)</MenuItem>
            <MenuItem value="simulado">Simulado (Sin red)</MenuItem>
          </TextField>

          <Box sx={{ display: "flex", gap: 2, pt: 2 }}>
            <Button
              variant="text"
              startIcon={<ArrowBackIcon />}
              onClick={() => navigate("/ejecuciones")}
            >
              Cancelar
            </Button>

            <Button
              variant="contained"
              fullWidth
              size="large"
              startIcon={
                loading ? (
                  <CircularProgress size={20} color="inherit" />
                ) : (
                  <PlayArrowIcon />
                )
              }
              disabled={!form.casoId || loading}
              onClick={handleStart}
            >
              {loading ? "Iniciando..." : "Lanzar Ejecución"}
            </Button>
          </Box>
        </Stack>
      </Paper>
    </Box>
  );
}
