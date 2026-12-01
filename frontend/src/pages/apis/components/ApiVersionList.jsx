import { useEffect, useState } from "react";
import axios from "../../../api/axiosClient";

// MUI
import {
  Box,
  Typography,
  Paper,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Button,
  Chip,
  Stack,
  Alert,
  CircularProgress,
  Tooltip,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from "@mui/material";

// Icons
import AddIcon from "@mui/icons-material/Add";
import VisibilityIcon from "@mui/icons-material/Visibility";
import RestoreIcon from "@mui/icons-material/Restore";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import DownloadIcon from "@mui/icons-material/Download";
import HistoryIcon from "@mui/icons-material/History";

export default function ApiVersionList({ apiId }) {
  const [versiones, setVersiones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [detalle, setDetalle] = useState(null);
  const [error, setError] = useState("");
  const [creando, setCreando] = useState(false);

  const cargarVersiones = async () => {
    try {
      setLoading(true);
      setError("");
      const res = await axios.get(`/apis/versiones/by-api/${apiId}`);
      setVersiones(res.data || []);
    } catch (err) {
      console.error("Error al cargar versiones:", err);
      setError("Error al cargar el historial de versiones.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (apiId) {
      cargarVersiones();
    }
  }, [apiId]);

  const verDetalle = async (id) => {
    try {
      const res = await axios.get(`/apis/versiones/${id}`);
      setDetalle(res.data);
    } catch (err) {
      alert("Error al cargar el detalle de la versión.");
    }
  };

  const crearVersion = async () => {
    try {
      setCreando(true);
      await axios.post(`/apis/versiones/crear-desde-api/${apiId}`);
      await cargarVersiones();
    } catch (err) {
      alert("Error al crear una nueva versión.");
    } finally {
      setCreando(false);
    }
  };

  const restaurar = async (id) => {
    if (!window.confirm("¿Estás seguro de que querés restaurar esta versión como la actual de la API?"))
      return;

    try {
      await axios.post(`/apis/versiones/rollback/${id}`);
      alert("Versión restaurada correctamente.");
      await cargarVersiones();
    } catch (err) {
      alert("Error al restaurar la versión.");
    }
  };

  const clonar = async (id) => {
    if (!window.confirm("¿Querés clonar esta versión como una nueva API independiente?"))
      return;

    try {
      const res = await axios.post(`/apis/versiones/clonar/${id}`);
      const nuevaId = res.data.api_id;
      alert("API clonada con éxito.");
      window.location.href = `/apis/${nuevaId}`;
    } catch (err) {
      alert("Error al clonar la versión.");
    }
  };

  const exportar = async (id) => {
    try {
      const res = await axios.get(`/apis/versiones/exportar/${id}`, {
        responseType: "blob",
      });

      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `api_version_${id}.json`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      alert("Error al exportar la versión.");
    }
  };

  const formatearFecha = (fechaStr) => {
    if (!fechaStr) return "—";
    try {
      const d = new Date(fechaStr);
      return d.toLocaleString("es-AR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return fechaStr;
    }
  };

  const getMetodoColor = (metodo) => {
    switch (metodo?.toUpperCase()) {
      case "GET":
        return "success";
      case "POST":
        return "primary";
      case "PUT":
        return "warning";
      case "PATCH":
        return "secondary";
      case "DELETE":
        return "error";
      default:
        return "default";
    }
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" py={5}>
        <CircularProgress size={32} />
      </Box>
    );
  }

  return (
    <Box>
      {/* Encabezado */}
      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "flex-start", sm: "center" }}
        spacing={2}
        mb={3}
      >
        <Stack direction="row" spacing={1.5} alignItems="center">
          <HistoryIcon color="primary" sx={{ fontSize: 28 }} />
          <Box>
            <Typography variant="h6" fontWeight={700}>
              Historial de Versiones
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Snapshots de versiones registradas, opciones de rollback y clonación
            </Typography>
          </Box>
        </Stack>

        <Button
          variant="contained"
          color="primary"
          startIcon={creando ? <CircularProgress size={16} color="inherit" /> : <AddIcon />}
          onClick={crearVersion}
          disabled={creando}
          sx={{ textTransform: "none", borderRadius: 2, fontWeight: 700 }}
        >
          {creando ? "Creando..." : "Crear nueva versión"}
        </Button>
      </Stack>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {versiones.length === 0 ? (
        <Box sx={{ py: 6, textAlign: "center" }}>
          <Typography variant="body1" color="text.secondary">
            No hay versiones históricas registradas para esta API.
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Podés crear una nueva versión snapshot usando el botón superior.
          </Typography>
        </Box>
      ) : (
        <Paper
          elevation={1}
          sx={{
            borderRadius: 2.5,
            overflow: "hidden",
            border: "1px solid",
            borderColor: "divider",
          }}
        >
          <Table size="small">
            <TableHead sx={{ bgcolor: "rgba(0, 92, 162, 0.05)" }}>
              <TableRow>
                <TableCell><strong>ID</strong></TableCell>
                <TableCell><strong>Versión</strong></TableCell>
                <TableCell><strong>Método</strong></TableCell>
                <TableCell><strong>Endpoint</strong></TableCell>
                <TableCell><strong>Fecha de Creación</strong></TableCell>
                <TableCell align="right"><strong>Acciones</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {versiones.map((v, index) => (
                <TableRow
                  key={v.id}
                  hover
                  sx={{
                    bgcolor: index % 2 === 0 ? "rgba(0,0,0,0.02)" : "transparent",
                  }}
                >
                  <TableCell>#{v.id}</TableCell>
                  <TableCell>
                    <Chip
                      label={v.version || `v${v.id}`}
                      size="small"
                      variant="outlined"
                      sx={{ fontWeight: 600 }}
                    />
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={v.metodo}
                      size="small"
                      color={getMetodoColor(v.metodo)}
                      sx={{ fontWeight: 700 }}
                    />
                  </TableCell>
                  <TableCell>
                    <code>{v.endpoint}</code>
                  </TableCell>
                  <TableCell>
                    <Typography variant="caption" color="text.secondary">
                      {formatearFecha(v.fecha_creacion)}
                    </Typography>
                  </TableCell>
                  <TableCell align="right">
                    <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                      <Tooltip title="Ver detalle JSON">
                        <IconButton size="small" color="primary" onClick={() => verDetalle(v.id)}>
                          <VisibilityIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>

                      <Tooltip title="Restaurar (Rollback)">
                        <IconButton size="small" color="warning" onClick={() => restaurar(v.id)}>
                          <RestoreIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>

                      <Tooltip title="Clonar como nueva API">
                        <IconButton size="small" color="info" onClick={() => clonar(v.id)}>
                          <ContentCopyIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>

                      <Tooltip title="Descargar snapshot JSON">
                        <IconButton size="small" color="default" onClick={() => exportar(v.id)}>
                          <DownloadIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </Stack>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Paper>
      )}

      {/* Diálogo / Modal de Detalle JSON */}
      <Dialog
        open={Boolean(detalle)}
        onClose={() => setDetalle(null)}
        maxWidth="md"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle sx={{ fontWeight: 700 }}>
          Detalle Snapshot de Versión #{detalle?.id} (v{detalle?.version})
        </DialogTitle>
        <DialogContent dividers>
          <Box
            component="pre"
            sx={{
              m: 0,
              p: 2,
              borderRadius: 2,
              bgcolor: (theme) =>
                theme.palette.mode === "dark" ? "background.default" : "grey.100",
              border: "1px solid",
              borderColor: "divider",
              color: "text.primary",
              fontFamily: "Consolas, Menlo, Monaco, monospace",
              fontSize: "0.85rem",
              maxHeight: "500px",
              overflow: "auto",
            }}
          >
            {JSON.stringify(detalle, null, 2)}
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button
            variant="contained"
            onClick={() => setDetalle(null)}
            sx={{ textTransform: "none", borderRadius: 2 }}
          >
            Cerrar
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
