// cod: frontend\src\components\steps\StepList.jsx
// ============================================================
//  STEPLIST - GESTIÓN DE PASOS (PRO ULTRA UNIFICADO)
//  ✔ Zebra Rows ✔ Glassmorphism Unificado ✔ Micro-acciones
//  ✔ Filtros desacoplados del contenedor de grilla (Filtros PRO v2)
//  ✔ Encabezado limpio sin Paper y sin botón redundante "Gestionar APIs"
// ============================================================

import { useState, useMemo } from "react";
import usePermission from "/src/hooks/usePermission";
import {
  Box,
  Paper,
  Stack,
  Typography,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  TablePagination,
  TextField,
  MenuItem,
  Tooltip,
  IconButton
} from "@mui/material";
import VisibilityIcon from "@mui/icons-material/Visibility";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import FlagIcon from "@mui/icons-material/Flag";

const StepList = ({ pasos = [], onView, onEdit, onDelete }) => {
  const { can } = usePermission();
  const canEditStep = can("paso_editar");
  const canDeleteStep = can("paso_eliminar");

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [filtros, setFiltros] = useState({
    texto: "",
    tipo: "",
    estado: "",
  });

  const tiposUnicos = useMemo(() => {
    return [...new Set(pasos.map((p) => p.tipo).filter(Boolean))];
  }, [pasos]);

  const estadosUnicos = useMemo(() => {
    return [...new Set(pasos.map((p) => p.estado).filter(Boolean))];
  }, [pasos]);

  const pasosFiltrados = useMemo(() => {
    const t = filtros.texto.toLowerCase();
    return pasos.filter((p) => {
      return (
        (!t ||
          p.nombre.toLowerCase().includes(t) ||
          p.descripcion?.toLowerCase().includes(t) ||
          p.detalle_adicional?.toLowerCase().includes(t)) &&
        (!filtros.tipo || p.tipo === filtros.tipo) &&
        (!filtros.estado || p.estado === filtros.estado)
      );
    });
  }, [pasos, filtros]);

  const paginated = useMemo(() => {
    const start = page * rowsPerPage;
    return pasosFiltrados.slice(start, start + rowsPerPage);
  }, [pasosFiltrados, page, rowsPerPage]);

  return (
    <Box sx={{ mt: 4 }}>
      {/* 🧭 2. ENCABEZADO CLEAN SIN BOTÓN REDUNDANTE */}
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="center"
        mb={3}
      >
        <Typography variant="h5" sx={{ fontWeight: 600 }}>
          Pasos del Caso de Prueba
        </Typography>
      </Stack>

      {/* 🔍 3. FILTROS MODERNOS (DESACOPLADOS - SIN GLASS) */}
      <Paper
        elevation={3}
        sx={{
          p: 2,
          mb: 3,
          borderRadius: 3,
          background: (theme) => theme.palette.mode === 'light' ? "rgba(255,255,255,0.85)" : "rgba(15,15,15,0.85)"
        }}
      >
        <Stack direction="row" spacing={2}>
          <TextField
            label="Buscar paso..."
            variant="outlined"
            size="small"
            fullWidth
            value={filtros.texto}
            onChange={(e) => {
              setFiltros({ ...filtros, texto: e.target.value });
              setPage(0);
            }}
          />

          <TextField
            select
            label="Tipo"
            variant="outlined"
            size="small"
            value={filtros.tipo}
            onChange={(e) => {
              setFiltros({ ...filtros, tipo: e.target.value });
              setPage(0);
            }}
            sx={{ minWidth: 200 }}
          >
            <MenuItem value="">Todos los Tipos</MenuItem>
            {tiposUnicos.map((t) => (
              <MenuItem key={t} value={t}>
                {t.toUpperCase()}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            select
            label="Estado"
            variant="outlined"
            size="small"
            value={filtros.estado}
            onChange={(e) => {
              setFiltros({ ...filtros, estado: e.target.value });
              setPage(0);
            }}
            sx={{ minWidth: 200 }}
          >
            <MenuItem value="">Todos los Estados</MenuItem>
            {estadosUnicos.map((e) => (
              <MenuItem key={e} value={e}>
                {e.toUpperCase()}
              </MenuItem>
            ))}
          </TextField>
        </Stack>
      </Paper>

      {/* 📋 4. GRILLA PRO ULTRA - CONTENEDOR GLASSMORPHISM UNIFICADO */}
      <Paper
        elevation={3}
        sx={{
          borderRadius: 3,
          overflow: "hidden",
          background: (theme) =>
            theme.palette.mode === "light"
              ? "rgba(255,255,255,0.85)"
              : "rgba(15,15,15,0.85)",
          backdropFilter: "blur(10px)",
        }}
      >
        <Table size="small">
          <TableHead sx={{ bgcolor: "rgba(0, 92, 162, 0.05)" }}>
            <TableRow>
              <TableCell width={40} />
              <TableCell><strong>Orden</strong></TableCell>
              <TableCell><strong>Nombre del Paso</strong></TableCell>
              <TableCell><strong>Descripción de la Acción</strong></TableCell>
              <TableCell><strong>URL</strong></TableCell>
              <TableCell><strong>Detalle Adicional</strong></TableCell>
              <TableCell><strong>Tipo</strong></TableCell>
              <TableCell><strong>Estado</strong></TableCell>
              <TableCell align="right"><strong>Acciones</strong></TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {paginated.map((p, idx) => (
              <TableRow
                key={p.id}
                hover
                sx={{
                  bgcolor: idx % 2 === 0 ? "rgba(0,0,0,0.02)" : "transparent",
                  transition: "background-color 0.2s",
                }}
              >
                <TableCell><FlagIcon color="primary" sx={{ opacity: 0.7 }} /></TableCell>
                <TableCell>{p.orden}</TableCell>
                <TableCell>
                  <Typography variant="body2" fontWeight={600}>
                    {p.nombre}
                  </Typography>
                </TableCell>
                <TableCell>{p.descripcion}</TableCell>
                <TableCell sx={{ maxWidth: 220, wordBreak: "break-all" }}>
                  {p.url ? (
                    <Typography
                      variant="caption"
                      component="a"
                      href={p.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      sx={{
                        color: "primary.main",
                        textDecoration: "underline",
                        display: "block",
                        cursor: "pointer"
                      }}
                    >
                      {p.url}
                    </Typography>
                  ) : (
                    <Typography variant="caption" color="text.disabled">
                      -
                    </Typography>
                  )}
                </TableCell>
                <TableCell sx={{ maxWidth: 260, wordBreak: "break-word" }}>
                  {p.detalle_adicional ? (
                    <Typography variant="caption" color="text.secondary">
                      {p.detalle_adicional}
                    </Typography>
                  ) : (
                    <Typography variant="caption" color="text.disabled">
                      -
                    </Typography>
                  )}
                </TableCell>
                <TableCell>
                  <Typography variant="body2" sx={{ textTransform: "uppercase" }}>
                    {p.tipo}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Typography variant="body2" sx={{ textTransform: "uppercase" }}>
                    {p.estado}
                  </Typography>
                </TableCell>
                <TableCell align="right">
                  <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                    <Tooltip title="Ver Paso">
                      <IconButton
                        size="small"
                        color="primary"
                        onClick={(e) => {
                          e.stopPropagation();
                          onView(p);
                        }}
                      >
                        <VisibilityIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>

                    <Tooltip title={canEditStep ? "Editar Paso" : "Ver Configuración (Modo solo lectura - requiere 'paso_editar')"}>
                      <IconButton
                        size="small"
                        color="primary"
                        onClick={(e) => {
                          e.stopPropagation();
                          onEdit(p);
                        }}
                      >
                        <EditIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>

                    <Tooltip title={canDeleteStep ? "Eliminar Paso" : "No poseés permiso para eliminar pasos (requiere 'paso_eliminar')"}>
                      <span>
                        <IconButton
                          size="small"
                          color="error"
                          disabled={!canDeleteStep}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (canDeleteStep) onDelete(p.id);
                          }}
                        >
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </span>
                    </Tooltip>
                  </Stack>
                </TableCell>
              </TableRow>
            ))}

            {paginated.length === 0 && (
              <TableRow>
                <TableCell colSpan={8} align="center" sx={{ py: 3, opacity: 0.7 }}>
                  No hay pasos registrados que coincidan con los filtros.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>

        <TablePagination
          component="div"
          count={pasosFiltrados.length}
          page={page}
          onPageChange={(e, newPage) => setPage(newPage)}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={(e) => {
            setRowsPerPage(parseInt(e.target.value, 10));
            setPage(0);
          }}
          labelRowsPerPage="Filas por página"
        />
      </Paper>
    </Box>
  );
};

export default StepList;