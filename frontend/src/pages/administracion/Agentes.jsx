// ============================================================
//  GESTIÓN DE AGENTES - VERSIÓN FINAL FUSIONADA (Task 56/58/156)
//  PRO ULTRA — Estética Institucional Unificada + Ayuda Contextual
// ============================================================

import { useEffect, useState, useMemo, useRef } from "react";
import {
  Box, Typography, Button, Paper, Stack, TextField, MenuItem, Table,
  TableHead, TableRow, TableCell, TableBody, TablePagination, Dialog,
  DialogTitle, DialogContent, DialogActions, FormLabel, FormControl,
  Tooltip, IconButton, Skeleton, Alert, Switch, FormControlLabel, FormHelperText
} from "@mui/material";
import VisibilityIcon from "@mui/icons-material/Visibility";
import AccountCircleIcon from "@mui/icons-material/AccountCircle";
import PersonIcon from "@mui/icons-material/Person";
import PersonAddIcon from "@mui/icons-material/PersonAdd";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import AddIcon from "@mui/icons-material/Add";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";
import PeopleIcon from "@mui/icons-material/People";

import {
  getAgentes,
  createAgente,
  updateAgente,
  deleteAgente,
  obtenerAgente,
} from "../../api/agentes";
import { getReparticiones } from "../../api/reparticiones";
import { getDirecciones } from "../../api/direcciones";
import { getAreas } from "../../api/areas";
import { getUsuarios } from "../../api/usuario";
import UserForm from "./UserForm";
import usePermission from "/src/hooks/usePermission";

// Importar Componente de Ayuda Contextual (Task 156)
import HelpGuideModal from "../../components/HelpGuideModal";

// 📚 DATOS DE AYUDA CONTEXTUAL PARA AGENTES (LOS 4 PILARES)
const AYUDA_AGENTES = {
  title: "Gestión de Agentes Institucionales",
  subtitle: "Administración del padrón de personal y funcionarios del Estado",
  icon: <PeopleIcon color="primary" fontSize="large" />,
  data: {
    significado: "Un Agente es la ficha administrativa que representa a una persona o empleado dentro de la estructura institucional. Contiene sus datos de identidad (DNI, CUIL), su ubicación jerárquica (Repartición, Dirección, Área) y su cargo oficial.",
    uso: [
      "Presiona 'Nuevo Agente' para dar de alta una ficha de personal.",
      "Ingresa el CUIL del agente; el sistema auto-calculará su DNI y género.",
      "Asigna el organismo de pertenencia (Repartición, Dirección y Área).",
      "Indica el Cargo institucional oficial.",
      "Para darle acceso al sistema con credenciales JWT, usa el botón 'Crear cuenta de usuario' (icono de persona +) en la grilla."
    ],
    donde: [
      "Padrón central de personal y legajos del sistema.",
      "Vinculación obligatoria para la creación de Cuentas de Usuario.",
      "Trazabilidad y auditoría de acciones realizadas por el operador."
    ],
    ejemplos: [
      { titulo: "Agente Técnico QA", categoria: "Legajo", valor: "Juan Pérez — CUIL: 20-34567890-8 | DNI: 34567890", desc: "Asignado a: Dirección General de Innovación Digital > Área QA." },
      { titulo: "Habilitación de Usuario", categoria: "Vínculo", valor: "Agente #12 -> Usuario: juan.perez@gob.ar", desc: "Permite iniciar sesión manteniendo la trazabilidad del agente." }
    ]
  }
};

const Agentes = () => {
  const { can } = usePermission();

  const puedeVer = can("seguridad_usuario_ver");
  const puedeCrear = can("seguridad_usuario_crear");
  const puedeEditar = can("seguridad_usuario_editar");
  const puedeEliminar = can("seguridad_usuario_eliminar");

  if (!puedeVer) {
    return (
      <Box sx={{ p: 3 }}>
        <Typography variant="h6" color="error" fontWeight={600}>
          No tenés permisos para ver agentes.
        </Typography>
      </Box>
    );
  }

  // ESTADOS
  const [agentes, setAgentes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [filtros, setFiltros] = useState({
    texto: "",
    reparticion_id: "",
    direccion_id: "",
    area_id: "",
  });

  const [reparticiones, setReparticiones] = useState([]);
  const [direccionesFiltro, setDireccionesFiltro] = useState([]);
  const [areasFiltro, setAreasFiltro] = useState([]);
  const [direccionesForm, setDireccionesForm] = useState([]);
  const [areasForm, setAreasForm] = useState([]);

  const [open, setOpen] = useState(false);
  const [openView, setOpenView] = useState(false);
  const [openDelete, setOpenDelete] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [selected, setSelected] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState({});
  const [errors, setErrors] = useState({});
  const [detalle, setDetalle] = useState(null);
  const cuilRef = useRef(null);

  // Task 156: Ayuda Contextual
  const [openHelpGuide, setOpenHelpGuide] = useState(false);

  // Task 58: Crear usuario desde agente
  const [showUserForm, setShowUserForm] = useState(false);
  const [prefilledAgente, setPrefilledAgente] = useState(null);
  const [usuarios, setUsuarios] = useState([]);

  const usuariosPorAgente = useMemo(() => {
    const map = new Map();
    (usuarios || []).forEach((u) => {
      if (u.agente_id != null) {
        map.set(u.agente_id, u);
      }
    });
    return map;
  }, [usuarios]);

  const validarCuil = (cuil) => {
    if (!cuil) return false;
    const limpio = cuil.replace(/-/g, "");
    return limpio.length === 11 && !isNaN(limpio);
  };

  const generoPorCuil = (cuil) => {
    if (!cuil) return "";
    const limpio = cuil.replace(/-/g, "");
    if (limpio.length >= 2) {
      const prefijo = limpio.substring(0, 2);
      if (prefijo === "20") return "Masculino";
      if (prefijo === "27") return "Femenino";
      if (["23", "24", "25", "26"].includes(prefijo)) return "Otro / No Binario";
    }
    return "";
  };

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [ags, reps, usrs] = await Promise.all([
          getAgentes(),
          getReparticiones(),
          getUsuarios().catch(() => []),
        ]);
        setAgentes(ags || []);
        setReparticiones(reps || []);
        setUsuarios(Array.isArray(usrs) ? usrs : []);
      } catch (err) {
        console.error("Error al cargar agentes iniciales:", err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const [ordenNombre, setOrdenNombre] = useState("asc");

  const agentesFiltrados = useMemo(() => {
    return agentes
      .filter((a) => {
        const t = filtros.texto.toLowerCase();
        return (
          (!t ||
            (a.dni || "").toString().includes(t) ||
            (a.apellido_nombre || "").toLowerCase().includes(t) ||
            (a.email || "").toLowerCase().includes(t)) &&
          (!filtros.reparticion_id ||
            a.reparticion_id === Number(filtros.reparticion_id)) &&
          (!filtros.direccion_id ||
            a.direccion_id === Number(filtros.direccion_id)) &&
          (!filtros.area_id || a.area_id === Number(filtros.area_id))
        );
      })
      .sort((a, b) => {
        const cmp = (a.apellido_nombre || "").localeCompare(
          b.apellido_nombre || "",
          "es",
          { sensitivity: "base" }
        );
        return ordenNombre === "desc" ? -cmp : cmp;
      });
  }, [agentes, filtros, ordenNombre]);

  const paginatedAgentes = useMemo(() => {
    const start = page * rowsPerPage;
    return agentesFiltrados.slice(start, start + rowsPerPage);
  }, [agentesFiltrados, page, rowsPerPage]);

  useEffect(() => {
    if (filtros.reparticion_id) {
      getDirecciones({ reparticion_id: filtros.reparticion_id }).then(
        setDireccionesFiltro
      );
      setFiltros((prev) => ({
        ...prev,
        direccion_id: "",
        area_id: "",
      }));
      setAreasFiltro([]);
    } else {
      setDireccionesFiltro([]);
      setAreasFiltro([]);
    }
  }, [filtros.reparticion_id]);

  useEffect(() => {
    if (filtros.direccion_id) {
      getAreas({ direccion_id: filtros.direccion_id }).then(setAreasFiltro);
      setFiltros((prev) => ({
        ...prev,
        area_id: "",
      }));
    } else {
      setAreasFiltro([]);
    }
  }, [filtros.direccion_id]);

  const loadDireccionesForm = async (reparticion_id) => {
    if (!reparticion_id) {
      setDireccionesForm([]);
      return;
    }
    try {
      const data = await getDirecciones({ reparticion_id });
      setDireccionesForm(data || []);
    } catch (err) {
      console.error("Error al cargar direcciones para el formulario", err);
    }
  };

  const loadAreasForm = async (direccion_id) => {
    if (!direccion_id) {
      setAreasForm([]);
      return;
    }
    try {
      const data = await getAreas({ direccion_id });
      setAreasForm(data || []);
    } catch (err) {
      console.error("Error al cargar áreas para el formulario", err);
    }
  };

  const handleOpenCreate = () => {
    if (!puedeCrear) return;
    setEditMode(false);
    setErrors({});
    setForm({
      dni: "",
      cuil: "",
      apellido_nombre: "",
      email: "",
      reparticion_id: "",
      direccion_id: "",
      area_id: "",
      cargo: "",
      genero: "",
    });
    setDireccionesForm([]);
    setAreasForm([]);
    setOpen(true);
  };

  const handleOpenEdit = async (agente) => {
    if (!puedeEditar) return;
    setEditMode(true);
    setSelected(agente.id);
    setErrors({});
    await loadDireccionesForm(agente.reparticion_id);
    await loadAreasForm(agente.direccion_id);
    setForm({
      dni: agente.dni,
      cuil: agente.cuil || "",
      apellido_nombre: agente.apellido_nombre,
      email: agente.email,
      reparticion_id: agente.reparticion_id,
      direccion_id: agente.direccion_id,
      area_id: agente.area_id,
      cargo: agente.cargo,
      genero: agente.genero || generoPorCuil(agente.cuil || ""),
    });
    setOpen(true);
  };

  const handleOpenView = async (id) => {
    if (!puedeVer) return;
    const data = await obtenerAgente(id);
    await loadDireccionesForm(data.reparticion_id);
    await loadAreasForm(data.direccion_id);
    const rep = reparticiones.find((r) => r.id === data.reparticion_id);
    const dir = direccionesForm.find((d) => d.id === data.direccion_id);
    const ar = areasForm.find((a) => a.id === data.area_id);
    setDetalle({
      ...data,
      reparticion_nombre: rep?.nombre || "",
      direccion_nombre: dir?.nombre || "",
      area_nombre: ar?.nombre || "",
    });
    setOpenView(true);
  };

  const handleClose = () => {
    setOpen(false);
    setSelected(null);
  };

  const validateForm = () => {
    const tempErrors = {};
    if (!form.cuil || !validarCuil(form.cuil)) tempErrors.cuil = "CUIL es requerido e inválido.";
    if (!form.apellido_nombre?.trim()) tempErrors.apellido_nombre = "Apellido y Nombre son requeridos.";
    if (!form.email?.trim()) tempErrors.email = "Email es requerido.";
    if (!form.reparticion_id) tempErrors.reparticion_id = "Repartición es requerida.";
    if (!form.direccion_id) tempErrors.direccion_id = "Dirección es requerida.";
    if (!form.area_id) tempErrors.area_id = "Área es requerida.";
    if (!form.cargo?.trim()) tempErrors.cargo = "Cargo es requerido.";
    setErrors(tempErrors);
    return Object.keys(tempErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;
    try {
      const payload = { ...form };
      if (editMode) {
        if (!puedeEditar) return;
        await updateAgente(selected, payload);
      } else {
        if (!puedeCrear) return;
        await createAgente(payload);
      }
      handleClose();
      const updated = await getAgentes();
      setAgentes(updated || []);
    } catch (error) {
      const status = error.response?.status;
      if (status === 401) {
        setErrors({ global: "Sesión expirada. Volvé a iniciar sesión." });
      } else if (status === 422) {
        setErrors({ global: "Datos inválidos. Revisá el formulario." });
      } else if (status === 409) {
        setErrors({
          global: "DNI, CUIL o Email ya existen en el sistema.",
        });
      } else {
        setErrors({ global: "Error inesperado al guardar el agente." });
      }
    }
  };

  const handleOpenDelete = (agente) => {
    if (!puedeEliminar) return;
    setDeleteTarget(agente);
    setOpenDelete(true);
  };

  const handleConfirmDelete = async () => {
    if (!puedeEliminar) return;
    try {
      await deleteAgente(deleteTarget.id);
      setOpenDelete(false);
      setDeleteTarget(null);
      const updated = await getAgentes();
      setAgentes(updated || []);
    } catch (error) {
      alert("Error al eliminar el agente.");
    }
  };

  const handleCancelDelete = () => {
    setOpenDelete(false);
    setDeleteTarget(null);
  };

  const handleOpenCreateUser = (agente) => {
    setPrefilledAgente(agente);
    setShowUserForm(true);
  };

  if (loading) {
    return (
      <Box sx={{ p: 3 }}>
        {[...Array(6)].map((_, i) => (
          <Skeleton
            key={i}
            height={50}
            sx={{
              mb: 1,
              borderRadius: 2,
              opacity: 0.6,
            }}
          />
        ))}
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      {/* ENCABEZADO PRO ULTRA + BOTÓN DE AYUDA CONTEXTUAL (Task 156) */}
      <Paper
        elevation={3}
        sx={{
          borderRadius: 3,
          overflow: "hidden",
          backdropFilter: "blur(10px)",
          background: (theme) =>
            theme.palette.mode === "light"
              ? "rgba(255,255,255,0.85)"
              : "rgba(15,15,15,0.85)",
          p: 3,
          mb: 3,
        }}
      >
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
        >
          <Stack direction="row" alignItems="center" spacing={1.5}>
            <Typography variant="h5" fontWeight={600}>
              Gestión de Agentes
            </Typography>
            <Tooltip title="Guía de ayuda: Gestión de Agentes">
              <IconButton color="primary" onClick={() => setOpenHelpGuide(true)} sx={{ bgcolor: "rgba(0,92,162,0.08)" }}>
                <HelpOutlineIcon fontSize="medium" />
              </IconButton>
            </Tooltip>
          </Stack>

          {puedeCrear && (
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={handleOpenCreate}
            >
              Nuevo Agente
            </Button>
          )}
        </Stack>
      </Paper>

      {/* FILTROS PRO ULTRA */}
      <Paper
        elevation={3}
        sx={{
          p: 2,
          mb: 3,
          borderRadius: 3
        }}
      >
        <Stack direction={{ xs: "column", md: "row" }} spacing={1.5} alignItems="center">
          <TextField
            variant="outlined"
            size="small"
            label="Buscar (DNI, Nombre, Email)"
            value={filtros.texto}
            onChange={(e) => {
              setFiltros({ ...filtros, texto: e.target.value });
              setPage(0);
            }}
            autoComplete="off"
            disabled={open}
            sx={{ flex: 1, minWidth: { xs: "100%", md: 200 } }}
          />

          <TextField
            select
            variant="outlined"
            size="small"
            label="Repartición"
            value={filtros.reparticion_id}
            onChange={(e) => {
              setFiltros({ ...filtros, reparticion_id: e.target.value });
              setPage(0);
            }}
            sx={{ width: { xs: "100%", md: 165 } }}
          >
            <MenuItem value="">Todas</MenuItem>
            {reparticiones.map((r) => (
              <MenuItem key={r.id} value={r.id}>
                {r.nombre}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            select
            variant="outlined"
            size="small"
            label="Dirección"
            value={filtros.direccion_id}
            onChange={(e) => {
              setFiltros({ ...filtros, direccion_id: e.target.value });
              setPage(0);
            }}
            sx={{ width: { xs: "100%", md: 165 } }}
            disabled={!filtros.reparticion_id}
          >
            <MenuItem value="">Todas</MenuItem>
            {direccionesFiltro.map((d) => (
              <MenuItem key={d.id} value={d.id}>
                {d.nombre}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            select
            variant="outlined"
            size="small"
            label="Área"
            value={filtros.area_id}
            onChange={(e) => {
              setFiltros({ ...filtros, area_id: e.target.value });
              setPage(0);
            }}
            sx={{ width: { xs: "100%", md: 165 } }}
            disabled={!filtros.direccion_id}
          >
            <MenuItem value="">Todas</MenuItem>
            {areasFiltro.map((a) => (
              <MenuItem key={a.id} value={a.id}>
                {a.nombre}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            select
            variant="outlined"
            size="small"
            label="Ordenar por nombre"
            value={ordenNombre}
            onChange={(e) => {
              setOrdenNombre(e.target.value);
              setPage(0);
            }}
            sx={{ width: { xs: "100%", md: 175 } }}
          >
            <MenuItem value="asc">Nombre (A - Z)</MenuItem>
            <MenuItem value="desc">Nombre (Z - A)</MenuItem>
          </TextField>
        </Stack>
      </Paper>

      {/* TABLA INSTITUCIONAL */}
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
          p: 3,
        }}
      >
        <Table>
          <TableHead sx={{ bgcolor: "rgba(0, 92, 162, 0.05)" }}>
            <TableRow>
              <TableCell><strong>Agente</strong></TableCell>
              <TableCell><strong>DNI</strong></TableCell>
              <TableCell><strong>Email</strong></TableCell>
              <TableCell align="right"><strong>Acciones</strong></TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {paginatedAgentes.map((a, index) => (
              <TableRow
                key={a.id}
                hover
                sx={{
                  bgcolor: index % 2 === 0 ? "rgba(0,0,0,0.02)" : "transparent",
                  transition: "background-color 0.2s",
                }}
              >
                <TableCell>
                  <Typography variant="body2" fontWeight={600}>
                    {a.apellido_nombre}
                  </Typography>
                </TableCell>
                <TableCell>{a.dni}</TableCell>
                <TableCell>{a.email}</TableCell>
                <TableCell align="right">
                  <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                    {puedeCrear && (() => {
                      const usuarioAsignado = usuariosPorAgente.get(a.id);
                      if (usuarioAsignado) {
                        return (
                          <Tooltip title={`Ya tiene usuario asignado (${usuarioAsignado.email})`}>
                            <span>
                              <IconButton
                                size="small"
                                disabled
                                sx={{
                                  "&.Mui-disabled": {
                                    color: "success.main",
                                    opacity: 0.85,
                                  },
                                }}
                              >
                                <PersonIcon fontSize="small" />
                              </IconButton>
                            </span>
                          </Tooltip>
                        );
                      }
                      return (
                        <Tooltip title="Crear cuenta de usuario">
                          <IconButton
                            size="small"
                            color="primary"
                            onClick={() => handleOpenCreateUser(a)}
                          >
                            <PersonAddIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      );
                    })()}

                    {puedeVer && (
                      <Tooltip title="Ver Detalle">
                        <IconButton
                          size="small"
                          color="primary"
                          onClick={() => handleOpenView(a.id)}
                        >
                          <VisibilityIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}

                    {puedeEditar && (
                      <Tooltip title="Editar">
                        <IconButton
                          size="small"
                          color="primary"
                          onClick={() => handleOpenEdit(a)}
                        >
                          <EditIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}

                    {puedeEliminar && (
                      <Tooltip title="Eliminar">
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => handleOpenDelete(a)}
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

        <TablePagination
          component="div"
          count={agentesFiltrados.length}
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

      {/* MODAL CREACIÓN / EDICIÓN */}
      <Dialog open={open} onClose={handleClose} fullWidth maxWidth="sm">
        <DialogTitle
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1,
            pb: 1,
            fontWeight: 600,
          }}
        >
          <AccountCircleIcon color="primary" />
          {editMode ? "Editar Agente" : "Nuevo Agente"}
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2.5} sx={{ mt: 1 }}>
            {errors.global && <Alert severity="error">{errors.global}</Alert>}

            <TextField
              inputRef={cuilRef}
              label="CUIL"
              value={form.cuil || ""}
              onChange={(e) => {
                const value = e.target.value;
                const limpio = value.replace(/-/g, "");
                let dniExtraido = "";
                if (limpio.length >= 10) {
                  dniExtraido = limpio.substring(2, 10);
                }
                setForm({
                  ...form,
                  cuil: value,
                  dni: dniExtraido,
                  genero: generoPorCuil(value),
                });
                setErrors((prev) => ({
                  ...prev,
                  cuil: undefined,
                  dni: undefined,
                }));
              }}
              onBlur={() => {
                if (!validarCuil(form.cuil)) {
                  setErrors((prev) => ({
                    ...prev,
                    cuil: "CUIL inválido",
                  }));
                  setTimeout(() => cuilRef.current?.focus(), 0);
                }
              }}
              fullWidth
              error={Boolean(errors.cuil)}
              helperText={errors.cuil}
            />

            <TextField
              label="DNI"
              value={form.dni || ""}
              fullWidth
              InputProps={{ readOnly: true }}
              error={Boolean(errors.dni)}
              helperText={errors.dni}
            />

            <TextField
              label="Género"
              value={form.genero || ""}
              fullWidth
              InputProps={{ readOnly: true }}
            />

            <TextField
              label="Apellido, Nombre"
              value={form.apellido_nombre || ""}
              onChange={(e) =>
                setForm({ ...form, apellido_nombre: e.target.value })
              }
              fullWidth
              error={Boolean(errors.apellido_nombre)}
              helperText={errors.apellido_nombre}
            />

            <TextField
              label="Email"
              value={form.email || ""}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              fullWidth
              error={Boolean(errors.email)}
              helperText={errors.email}
            />

            <TextField
              select
              label="Repartición"
              value={form.reparticion_id || ""}
              onChange={async (e) => {
                const value = e.target.value;
                setForm({
                  ...form,
                  reparticion_id: value,
                  direccion_id: "",
                  area_id: "",
                });
                await loadDireccionesForm(value);
                setAreasForm([]);
                setErrors((prev) => ({
                  ...prev,
                  reparticion_id: undefined,
                  direccion_id: undefined,
                  area_id: undefined,
                }));
              }}
              fullWidth
              error={Boolean(errors.reparticion_id)}
              helperText={errors.reparticion_id}
            >
              {reparticiones.map((r) => (
                <MenuItem key={r.id} value={r.id}>
                  {r.nombre}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              select
              label="Dirección"
              value={form.direccion_id || ""}
              onChange={async (e) => {
                const value = e.target.value;
                setForm({ ...form, direccion_id: value, area_id: "" });
                await loadAreasForm(value);
                setErrors((prev) => ({
                  ...prev,
                  direccion_id: undefined,
                  area_id: undefined,
                }));
              }}
              fullWidth
              disabled={!form.reparticion_id}
              error={Boolean(errors.direccion_id)}
              helperText={errors.direccion_id}
            >
              {direccionesForm.map((d) => (
                <MenuItem key={d.id} value={d.id}>
                  {d.nombre}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              select
              label="Área"
              value={form.area_id || ""}
              onChange={(e) =>
                setForm({ ...form, area_id: e.target.value })
              }
              fullWidth
              disabled={!form.direccion_id}
              error={Boolean(errors.area_id)}
              helperText={errors.area_id}
            >
              {areasForm.map((a) => (
                <MenuItem key={a.id} value={a.id}>
                  {a.nombre}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              label="Cargo"
              value={form.cargo || ""}
              onChange={(e) => setForm({ ...form, cargo: e.target.value })}
              fullWidth
              error={Boolean(errors.cargo)}
              helperText={errors.cargo}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={handleClose}>Cancelar</Button>
          <Button variant="contained" onClick={handleSubmit}>
            Guardar
          </Button>
        </DialogActions>
      </Dialog>

      {/* MODAL DETALLE */}
      <Dialog
        open={openView}
        onClose={() => setOpenView(false)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1,
            pb: 1,
            fontWeight: 600,
          }}
        >
          <VisibilityIcon color="primary" />
          Información del Agente
        </DialogTitle>
        <DialogContent dividers sx={{ paddingTop: 3 }}>
          {detalle && (
            <Stack spacing={2}>
              <FormControl fullWidth>
                <FormLabel sx={{ mb: 0.5 }}>DNI</FormLabel>
                <TextField
                  value={detalle.dni}
                  fullWidth
                  InputProps={{ readOnly: true }}
                  variant="outlined"
                />
              </FormControl>

              <TextField
                label="CUIL"
                value={detalle.cuil || ""}
                fullWidth
                InputProps={{ readOnly: true }}
                InputLabelProps={{ shrink: true }}
              />

              <TextField
                label="Género"
                value={detalle.genero || ""}
                fullWidth
                InputProps={{ readOnly: true }}
                InputLabelProps={{ shrink: true }}
              />

              <TextField
                label="Apellido y Nombre"
                value={detalle.apellido_nombre}
                fullWidth
                InputProps={{ readOnly: true }}
                InputLabelProps={{ shrink: true }}
              />

              <TextField
                label="Email"
                value={detalle.email}
                fullWidth
                InputProps={{ readOnly: true }}
                InputLabelProps={{ shrink: true }}
              />

              <TextField
                label="Cargo"
                value={detalle.cargo}
                fullWidth
                InputProps={{ readOnly: true }}
                InputLabelProps={{ shrink: true }}
              />

              <TextField
                label="Repartición"
                value={detalle.reparticion_nombre}
                fullWidth
                InputProps={{ readOnly: true }}
                InputLabelProps={{ shrink: true }}
              />

              <TextField
                label="Dirección"
                value={detalle.direccion_nombre}
                fullWidth
                InputProps={{ readOnly: true }}
                InputLabelProps={{ shrink: true }}
              />

              <TextField
                label="Área"
                value={detalle.area_nombre}
                fullWidth
                InputProps={{ readOnly: true }}
                InputLabelProps={{ shrink: true }}
              />

              <TextField
                label="Fecha de creación"
                value={detalle.fecha_creacion?.substring(0, 10) || ""}
                fullWidth
                InputProps={{ readOnly: true }}
                InputLabelProps={{ shrink: true }}
              />

              {detalle.fecha_baja && (
                <TextField
                  label="Fecha de baja"
                  value={detalle.fecha_baja.substring(0, 10)}
                  fullWidth
                  InputProps={{ readOnly: true }}
                  InputLabelProps={{ shrink: true }}
                />
              )}
            </Stack>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setOpenView(false)}>Cerrar</Button>
        </DialogActions>
      </Dialog>

      {/* MODAL ELIMINACIÓN */}
      <Dialog open={openDelete} onClose={handleCancelDelete}>
        <DialogTitle fontWeight={600}>Confirmar eliminación</DialogTitle>
        <DialogContent sx={{ mt: 1 }}>
          ¿Seguro que querés eliminar al agente{" "}
          <strong>{deleteTarget?.apellido_nombre}</strong>?
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={handleCancelDelete}>Cancelar</Button>
          <Button
            color="error"
            variant="contained"
            onClick={handleConfirmDelete}
          >
            Eliminar
          </Button>
        </DialogActions>
      </Dialog>

      {/* MODAL TASK 58 — CREAR USUARIO */}
      {showUserForm && (
        <UserForm
          prefilledAgente={prefilledAgente}
          onClose={() => setShowUserForm(false)}
          onSaved={async () => {
            setShowUserForm(false);
            try {
              const usrs = await getUsuarios();
              setUsuarios(Array.isArray(usrs) ? usrs : []);
            } catch {
              // ignore
            }
            alert("Usuario creado y vinculado exitosamente. Se envió un correo con el enlace para cambiar la contraseña.");
          }}
        />
      )}

      {/* MODAL DE AYUDA CONTEXTUAL INTERACTIVO (TASK 156) */}
      <HelpGuideModal
        open={openHelpGuide}
        onClose={() => setOpenHelpGuide(false)}
        title={AYUDA_AGENTES.title}
        subtitle={AYUDA_AGENTES.subtitle}
        icon={AYUDA_AGENTES.icon}
        data={AYUDA_AGENTES.data}
      />
    </Box>
  );
};

export default Agentes;
