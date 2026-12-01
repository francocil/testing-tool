import { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Box, Typography, Paper, Table, TableHead, TableRow, TableCell,
  TableBody, Chip, Stack, TextField, TablePagination,
  IconButton, Tooltip, InputAdornment, Button
} from "@mui/material";
import VisibilityIcon from "@mui/icons-material/Visibility";
import SearchIcon from "@mui/icons-material/Search";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { getTodasLasEjecuciones } from "../../api/ejecuciones";

export default function EjecucionesPage() {
  const [ejecuciones, setEjecuciones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filtro, setFiltro] = useState("");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const navigate = useNavigate();

  useEffect(() => {
    getTodasLasEjecuciones().then(data => {
      setEjecuciones(data || []);
      setLoading(false);
    });
  }, []);

  const filteredData = useMemo(() => {
    return ejecuciones.filter(e =>
      (e.caso_nombre || "").toLowerCase().includes(filtro.toLowerCase()) ||
      e.id.toString().includes(filtro)
    );
  }, [ejecuciones, filtro]);

  const paginatedData = filteredData.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage
  );

  return (
    <Box p={3}>
      {/* ENCABEZADO PRO ULTRA CON BOTÓN VOLVER DE SEGURIDAD */}
      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={3}>
        <Stack direction="row" spacing={2} alignItems="center">
          <Button
            variant="outlined"
            color="primary"
            startIcon={<ArrowBackIcon />}
            onClick={() => navigate("/reportes/global")}
            sx={{ borderRadius: 2, textTransform: "none", fontWeight: 600 }}
          >
            Volver a Reporte de Calidad
          </Button>
          <Typography variant="h4" fontWeight={700} color="primary">
            Historial Global de Ejecuciones
          </Typography>
        </Stack>
      </Stack>

      {/* FILTROS PRO ULTRA */}
      <Paper elevation={3} sx={{ p: 2, mb: 3, borderRadius: 3 }}>
        <TextField
          fullWidth
          variant="outlined"
          size="small"
          placeholder="Filtrar por nombre de caso o ID..."
          value={filtro}
          onChange={(e) => setFiltro(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon color="action" />
              </InputAdornment>
            )
          }}
        />
      </Paper>

      {/* GRILLA PRO ULTRA */}
      <Paper
        elevation={3}
        sx={{
          borderRadius: 3,
          overflow: "hidden",
          background: (theme) =>
            theme.palette.mode === "light"
              ? "rgba(255,255,255,0.85)"
              : "rgba(15,15,15,0.85)",
          backdropFilter: "blur(10px)"
        }}
      >
        <Table>
          <TableHead sx={{ bgcolor: "rgba(0, 92, 162, 0.05)" }}>
            <TableRow>
              <TableCell><strong>ID</strong></TableCell>
              <TableCell><strong>Caso de Prueba</strong></TableCell>
              <TableCell><strong>Fecha</strong></TableCell>
              <TableCell><strong>Resultado</strong></TableCell>
              <TableCell><strong>Aceptación</strong></TableCell>
              <TableCell align="right"><strong>Acciones</strong></TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {paginatedData.map((ejec, index) => (
              <TableRow
                key={ejec.id}
                hover
                sx={{
                  bgcolor: index % 2 === 0 ? "rgba(0,0,0,0.02)" : "transparent",
                  transition: "background-color 0.2s"
                }}
              >
                <TableCell>#{ejec.id}</TableCell>
                <TableCell>
                  <Typography variant="body2" fontWeight={600}>
                    {ejec.caso_nombre}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    v{ejec.caso_version}
                  </Typography>
                </TableCell>

                <TableCell>{new Date(ejec.fecha).toLocaleString()}</TableCell>

                <TableCell>
                  <Chip
                    label={ejec.resultado_global?.toUpperCase() || "PENDIENTE"}
                    color={ejec.resultado_global === "ok" ? "success" : "error"}
                    size="small"
                  />
                </TableCell>

                <TableCell fontWeight={700}>
                  {ejec.porcentaje_aceptacion}%
                </TableCell>

                <TableCell align="right">
                  <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                    <Tooltip title="Ver Logs">
                      <IconButton
                        size="small"
                        color="primary"
                        onClick={() =>
                          navigate(`/proyectos/${ejec.modulo_id}/casos/${ejec.caso_id}`)
                        }
                      >
                        <VisibilityIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </Stack>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        <TablePagination
          component="div"
          count={filteredData.length}
          page={page}
          rowsPerPage={rowsPerPage}
          onPageChange={(_, newPage) => setPage(newPage)}
          onRowsPerPageChange={(e) =>
            setRowsPerPage(parseInt(e.target.value, 10))
          }
        />
      </Paper>
    </Box>
  );
}
