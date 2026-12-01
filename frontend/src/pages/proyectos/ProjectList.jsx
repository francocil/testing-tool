import { useEffect, useState } from "react";
import {
  Box, Typography, Paper, Stack, Button, Table, TableBody, TableCell,
  TableHead, TableRow, TablePagination, Skeleton, TextField,
  MenuItem, IconButton, Tooltip, InputAdornment, Grid,
  Dialog, DialogTitle, DialogContent, DialogActions,
  FormControlLabel, Checkbox
} from "@mui/material";

import SearchIcon from "@mui/icons-material/Search";
import AddIcon from "@mui/icons-material/Add";
import VisibilityIcon from "@mui/icons-material/Visibility";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import FolderIcon from "@mui/icons-material/Folder";
import GroupIcon from "@mui/icons-material/Group";
import CloseIcon from "@mui/icons-material/Close";
import ProjectAssignmentEditor from "./components/ProjectAssignmentEditor";

import { useNavigate } from "react-router-dom";

import { getProyectos, deleteProyecto } from "../../api/proyectos";
import { getReparticiones } from "../../api/reparticiones";
import { getDirecciones } from "../../api/direcciones";
import { getAreas } from "../../api/areas";

import usePermission from "/src/hooks/usePermission";

const ProjectList = () => {
  const navigate = useNavigate();
  const { can, user } = usePermission();
  const [misProyectos, setMisProyectos] = useState(true);

  // =============================
  // ESTADOS
  // =============================
  const [proyectos, setProyectos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [assignmentModalProject, setAssignmentModalProject] = useState(null);

  // Filtros
  const [nombre, setNombre] = useState("");
  const [estado, setEstado] = useState("");
  const [sort, setSort] = useState("fecha_creacion:desc");

  // Filtros institucionales
  const [reparticionId, setReparticionId] = useState("");
  const [direccionId, setDireccionId] = useState("");
  const [areaId, setAreaId] = useState("");

  const [reparticiones, setReparticiones] = useState([]);
  const [direcciones, setDirecciones] = useState([]);
  const [areas, setAreas] = useState([]);


  // Paginación real
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [total, setTotal] = useState(0);

  // =============================
  // CARGA INICIAL DE INSTITUCIONAL
  // =============================
  const loadReparticiones = async () => {
    const data = await getReparticiones();
    setReparticiones(data);
  };

  const loadDirecciones = async (repId) => {
    if (!repId) {
      setDirecciones([]);
      return;
    }
    const data = await getDirecciones({ reparticion_id: repId });
    setDirecciones(data);
  };

  const loadAreas = async (dirId) => {
    if (!dirId) {
      setAreas([]);
      return;
    }
    const data = await getAreas({ direccion_id: dirId });
    setAreas(data);
  };

  useEffect(() => {
    loadReparticiones();
  }, []);

  // =============================
  // LOAD DATA (con filtros)
  // =============================
  const load = async () => {
    setLoading(true);

    const params = {
      limit: rowsPerPage,
      offset: page * rowsPerPage,
      sort,
    };

    if (nombre.trim() !== "") params.nombre = nombre;
    if (estado !== "") params.estado = estado;

    if (reparticionId) params.reparticion_id = reparticionId;
    if (direccionId) params.direccion_id = direccionId;
    if (areaId) params.area_id = areaId;
    if (misProyectos && user?.id) {
      params.usuario_id = user.id;
    }

    const data = await getProyectos(params);

    setProyectos(data.items || data);     // soporta backend real
    setTotal(data.total || data.length);  // soporta total real
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, [page, rowsPerPage, sort, estado, reparticionId, direccionId, areaId, misProyectos]);

  useEffect(() => {
    const timer = setTimeout(() => {
      load();
    }, 300);
    return () => clearTimeout(timer);
  }, [nombre]);

  // =============================
  // DELETE (PROTEGIDO)
  // =============================
  const handleDelete = async (id) => {
    if (!can("proyecto_eliminar")) {
      alert("No tenés permiso para eliminar proyectos.");
      return;
    }

    if (!window.confirm("¿Eliminar proyecto?")) return;

    await deleteProyecto(id);
    load();
  };
  // ============================================================
  //  RENDER PRINCIPAL
  // ============================================================
  return (
    <Box sx={{ p: 3 }}>

      {/* HEADER MODERNO */}
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="center"
        mb={3}
      >
        <Typography variant="h5" sx={{ fontWeight: 600 }}>
          Gestión de Proyectos
        </Typography>

        {/* 🔥 BOTÓN CREAR PROTEGIDO */}
        {can("proyecto_crear") && (
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => navigate("/proyectos/crear")}
          >
            Nuevo Proyecto
          </Button>
        )}
      </Stack>

      {/* BARRA DE FILTROS ESTILO APIS */}
      <Paper elevation={3} sx={{ p: 2, mb: 3, borderRadius: 3 }}>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 3.5 }}>
            <TextField
              fullWidth
              size="small"
              label="Buscar por nombre u objetivo"
              InputLabelProps={{ shrink: true }}
              value={nombre}
              onChange={(e) => {
                setNombre(e.target.value);
                setPage(0);
              }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon color="action" />
                  </InputAdornment>
                ),
              }}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6, md: 2 }} sx={{ display: "flex", alignItems: "center" }}>
            <FormControlLabel
              control={
                <Checkbox
                  checked={misProyectos}
                  onChange={(e) => {
                    setMisProyectos(e.target.checked);
                    setPage(0);
                  }}
                  color="primary"
                />
              }
              label={
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  Mis proyectos
                </Typography>
              }
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6, md: 2.5 }}>
            <TextField
              select
              fullWidth
              size="small"
              label="Estado"
              InputLabelProps={{ shrink: true }}
              value={estado}
              onChange={(e) => {
                setEstado(e.target.value);
                setPage(0);
              }}
            >
              <MenuItem value="">Todos los Estados</MenuItem>
              <MenuItem value="activo">Activo</MenuItem>
              <MenuItem value="inactivo">Inactivo</MenuItem>
            </TextField>
          </Grid>

          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <TextField
              select
              fullWidth
              size="small"
              label="Repartición"
              InputLabelProps={{ shrink: true }}
              value={reparticionId}
              onChange={async (e) => {
                const val = e.target.value;
                setReparticionId(val);
                setDireccionId("");
                setAreaId("");
                setPage(0);
                await loadDirecciones(val);
                setAreas([]);
              }}
            >
              <MenuItem value="">Todas las Reparticiones</MenuItem>
              {reparticiones.map((r) => (
                <MenuItem key={r.id} value={r.id}>
                  {r.nombre}
                </MenuItem>
              ))}
            </TextField>
          </Grid>

          <Grid size={{ xs: 12, sm: 6, md: 2.5 }}>
            <TextField
              select
              fullWidth
              size="small"
              label="Ordenar por"
              InputLabelProps={{ shrink: true }}
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(0);
              }}
            >
              <MenuItem value="fecha_creacion:desc">Fecha creación (desc)</MenuItem>
              <MenuItem value="fecha_creacion:asc">Fecha creación (asc)</MenuItem>
              <MenuItem value="nombre:asc">Nombre (A-Z)</MenuItem>
              <MenuItem value="nombre:desc">Nombre (Z-A)</MenuItem>
              <MenuItem value="version:desc">Versión (desc)</MenuItem>
              <MenuItem value="version:asc">Versión (asc)</MenuItem>
            </TextField>
          </Grid>
        </Grid>
      </Paper>

      {/* PAPER GLASS INSTITUCIONAL */}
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
        {/* LOADING */}
        {loading ? (
          <Box sx={{ p: 3 }}>
            {[...Array(6)].map((_, i) => (
              <Skeleton key={i} height={50} sx={{ mb: 1 }} />
            ))}
          </Box>
        ) : (
          <Table>
            <TableHead sx={{ bgcolor: "rgba(0, 92, 162, 0.05)" }}>
              <TableRow>
                <TableCell width={40} />
                <TableCell><strong>ID</strong></TableCell>
                <TableCell><strong>Nombre</strong></TableCell>
                <TableCell><strong>Objetivo</strong></TableCell>
                <TableCell><strong>Estado</strong></TableCell>
                <TableCell><strong>Creación</strong></TableCell>
                <TableCell align="right"><strong>Acciones</strong></TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {proyectos.map((p, index) => (
                <TableRow
                  key={p.id}
                  hover
                  sx={{
                    cursor: can("proyecto_ver_todos") ? "pointer" : "default",
                    bgcolor:
                      index % 2 === 0
                        ? "rgba(0,0,0,0.02)"
                        : "transparent",
                    transition: "background-color 0.2s",
                  }}
                  onClick={() => {
                    if (can("proyecto_ver_todos")) {
                      navigate(`/proyectos/${p.id}`);
                    }
                  }}
                >
                  {/* Ícono de carpeta */}
                  <TableCell>
                    <FolderIcon color="primary" sx={{ opacity: 0.7 }} />
                  </TableCell>

                  <TableCell>#{p.id}</TableCell>

                  <TableCell>
                    <Typography variant="body2" fontWeight={600}>
                      {p.nombre}
                    </Typography>
                  </TableCell>

                  {/* 🔥 OBJETIVO GENERAL (del primer código) */}
                  <TableCell>
                    <Typography variant="body2">
                      {p.objetivo_general || "—"}
                    </Typography>
                  </TableCell>

                  <TableCell>
                    <Typography
                      variant="caption"
                      sx={{ textTransform: "uppercase" }}
                    >
                      {p.estado}
                    </Typography>
                  </TableCell>

                  <TableCell variant="caption">
                    {p.fecha_creacion?.substring(0, 10)}
                  </TableCell>

                  {/* ACCIONES PROTEGIDAS */}
                  <TableCell align="right">
                    <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                      {/* 👥 USUARIOS ASIGNADOS */}
                      <Tooltip title="Usuarios Asignados">
                        <IconButton
                          size="small"
                          color="info"
                          onClick={(e) => {
                            e.stopPropagation();
                            setAssignmentModalProject(p);
                          }}
                        >
                          <GroupIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>

                      {/* 🔥 VER */}
                      {can("proyecto_ver_todos") && (
                        <Tooltip title="Ver Detalle">
                          <IconButton
                            size="small"
                            color="primary"
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate(`/proyectos/${p.id}`);
                            }}
                          >
                            <VisibilityIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}

                      {/* 🔥 EDITAR */}
                      {can("proyecto_editar") && (
                        <Tooltip title="Editar">
                          <IconButton
                            size="small"
                            color="primary"
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate(`/proyectos/${p.id}/editar`);
                            }}
                          >
                            <EditIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}

                      {/* 🔥 ELIMINAR */}
                      {can("proyecto_eliminar") && (
                        <Tooltip title="Eliminar">
                          <IconButton
                            size="small"
                            color="error"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDelete(p.id);
                            }}
                          >
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}
                    </Stack>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}

        {/* PAGINACIÓN REAL */}
        <TablePagination
          component="div"
          count={total}
          page={page}
          onPageChange={(e, n) => setPage(n)}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={(e) => {
            setRowsPerPage(parseInt(e.target.value, 10));
            setPage(0);
          }}
          labelRowsPerPage="Filas por página"
        />
      </Paper>
      

      {/* DIALOG DE ASIGNACIÓN DE USUARIOS AL PROYECTO */}
      <Dialog
        open={Boolean(assignmentModalProject)}
        onClose={() => setAssignmentModalProject(null)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Stack direction="row" spacing={1} alignItems="center">
            <GroupIcon color="primary" />
            <Typography variant="h6" fontWeight={700}>
              Usuarios Asignados: {assignmentModalProject?.nombre}
            </Typography>
          </Stack>
          <IconButton onClick={() => setAssignmentModalProject(null)} size="small">
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers sx={{ p: 2 }}>
          {assignmentModalProject && (
            <ProjectAssignmentEditor proyectoId={assignmentModalProject.id} />
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAssignmentModalProject(null)}>Cerrar</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default ProjectList;
