import { useEffect, useState, useMemo } from "react";
import {
  Box, Typography, Paper, Stack, Button, Table, TableBody, TableCell,
  TableHead, TableRow, TablePagination, TextField, Chip, InputAdornment,
  IconButton, Tooltip, MenuItem
} from "@mui/material";

import PersonAddIcon from "@mui/icons-material/PersonAdd";
import SearchIcon from "@mui/icons-material/Search";
import DeleteIcon from "@mui/icons-material/Delete";
import EditIcon from "@mui/icons-material/Edit";
import AdminPanelSettingsIcon from "@mui/icons-material/AdminPanelSettings";
import AccountCircleIcon from "@mui/icons-material/AccountCircle";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";
import PersonIcon from "@mui/icons-material/Person";
import TelegramIcon from "@mui/icons-material/Telegram";
import { getUsuarios, deleteUsuario } from "../../api/usuario";
import UsuarioRolEditor from "./UsuarioRolEditor";
import UserForm from "./UserForm";
import usePermission from "/src/hooks/usePermission";
import HelpGuideModal from "../../components/HelpGuideModal";

const AYUDA_USUARIOS = {
  title: "Administración de Usuarios del Sistema",
  subtitle: "Cuentas de acceso, credenciales JWT y asignación de roles",
  icon: <PersonIcon color="primary" fontSize="large" />,

  data: {
    significado: "Un Usuario es la cuenta de acceso individual utilizada para iniciar sesión en la plataforma mediante credenciales seguras (email y contraseña hash). Todo nuevo usuario parte obligatoriamente de una persona física (Agente) existente del organigrama y posee uno o más Roles con permisos específicos.",

    uso: [
      "Presiona 'Nuevo Usuario' y buscá por apellido, nombre, DNI o correo a la persona física (Agente) que aún no tiene cuenta.",
      "El Nombre Completo y el Correo Electrónico se completan automáticamente desde la ficha del Agente en modo solo lectura; solo definís la contraseña inicial y el Chat ID de Telegram opcional.",
      "Si la persona no figura en el buscador, usá el acceso rápido 'Dar de alta en Agentes' para registrarla primero.",
      "Usa el botón 'Gestionar Roles' (icono de escudo/engranaje) en la grilla para otorgar roles (ADMINISTRADOR, TESTER, DESARROLLADOR, etc.)."
    ],

    donde: [
      "Sistema de Autenticación y Autorización JWT.",
      "Asignación de Responsables en Casos de Prueba, Módulos y Proyectos.",
      "Filtros de auditoría forense y atribución de ejecuciones."
    ],

    ejemplos: [
      { titulo: "Cuenta Tester QA", categoria: "Acceso", valor: "Email: tester.qa@gob.ar | Rol: TESTER | Telegram: 123456789", desc: "Permite diseñar casos, ejecutar pruebas y recibir alertas de fallo por Telegram." },
      { titulo: "Cuenta Desarrollador", categoria: "Acceso", valor: "Email: dev.haberes@gob.ar | Rol: DESARROLLADOR", desc: "Permite inspeccionar logs de error y cargar comentarios técnicos." }
    ]
  }
};

export default function UsuariosPage() {
  const { can } = usePermission();
  const [usuarios, setUsuarios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filtro, setFiltro] = useState("");
  const [ordenNombre, setOrdenNombre] = useState("asc");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [showRoleEditor, setShowRoleEditor] = useState(false);
  const [showUserForm, setShowUserForm] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [openHelpGuide, setOpenHelpGuide] = useState(false);

  const loadUsuarios = async () => {
    setLoading(true);
    try {
      const data = await getUsuarios();
      setUsuarios(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (can("seguridad_usuario_ver")) loadUsuarios();
  }, []);

  const usuariosFiltrados = useMemo(() => {
    const t = filtro.toLowerCase();
    return usuarios
      .filter(
        (u) =>
          (u.nombre || "").toLowerCase().includes(t) ||
          (u.email || "").toLowerCase().includes(t) ||
          (u.telegram_chat_id && u.telegram_chat_id.includes(t))
      )
      .sort((a, b) => {
        const cmp = (a.nombre || "").localeCompare(b.nombre || "", "es", { sensitivity: "base" });
        return ordenNombre === "desc" ? -cmp : cmp;
      });
  }, [usuarios, filtro, ordenNombre]);

  if (!can("seguridad_usuario_ver"))
    return (
      <Box p={3}>
        <Typography color="error">Acceso restringido.</Typography>
      </Box>
    );
  return (
    <Box sx={{ p: 3 }}>
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="center"
        mb={3}
      >
        <Stack direction="row" alignItems="center" spacing={1.5}>
          <Typography variant="h5" sx={{ fontWeight: 600 }}>
            Administración de Usuarios
          </Typography>
          <Tooltip title="Guía de ayuda: Administración de Usuarios">
            <IconButton color="primary" onClick={() => setOpenHelpGuide(true)} sx={{ bgcolor: "rgba(0,92,162,0.08)" }}>
              <HelpOutlineIcon fontSize="medium" />
            </IconButton>
          </Tooltip>
        </Stack>

        {can("seguridad_usuario_crear") && (

          <Button
            variant="contained"
            startIcon={<PersonAddIcon />}
            onClick={() => {
              setSelectedUser(null);
              setShowUserForm(true);
            }}
          >
            Nuevo Usuario
          </Button>
        )}
      </Stack>

      <Paper elevation={3} sx={{ p: 2, mb: 3, borderRadius: 3 }}>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={2} alignItems="center">
          <TextField
            fullWidth
            variant="outlined"
            size="small"
            placeholder="Buscar por nombre, email o Chat ID..."
            value={filtro}
            onChange={(e) => {
              setFiltro(e.target.value);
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

          <TextField
            select
            size="small"
            label="Ordenar por nombre"
            value={ordenNombre}
            onChange={(e) => {
              setOrdenNombre(e.target.value);
              setPage(0);
            }}
            sx={{ minWidth: { xs: "100%", sm: 210 } }}
          >
            <MenuItem value="asc">Nombre (A - Z)</MenuItem>
            <MenuItem value="desc">Nombre (Z - A)</MenuItem>
          </TextField>
        </Stack>
      </Paper>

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
        <Table>
          <TableHead sx={{ bgcolor: "rgba(0, 92, 162, 0.05)" }}>
            <TableRow>
              <TableCell width={40} />
              <TableCell>
                <strong>Nombre</strong>
              </TableCell>
              <TableCell>
                <strong>Email</strong>
              </TableCell>
              <TableCell>
                <strong>Telegram Chat ID</strong>
              </TableCell>
              <TableCell>
                <strong>Estado</strong>
              </TableCell>
              <TableCell align="right">
                <strong>Acciones</strong>
              </TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {usuariosFiltrados
              .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
              .map((u, index) => (
                <TableRow
                  key={u.id}
                  hover
                  sx={{
                    bgcolor:
                      index % 2 === 0
                        ? "rgba(0,0,0,0.02)"
                        : "transparent",
                    transition: "background-color 0.2s",
                  }}
                >

                  <TableCell>
                    <AccountCircleIcon color="primary" sx={{ opacity: 0.7 }} />
                  </TableCell>

                  <TableCell>
                    <Typography variant="body2" fontWeight={600}>
                      {u.nombre}
                    </Typography>
                  </TableCell>

                  <TableCell>{u.email}</TableCell>

                  <TableCell>
                    {u.telegram_chat_id ? (
                      <Chip
                        icon={<TelegramIcon fontSize="small" />}
                        label={u.telegram_chat_id}
                        size="small"
                        color="info"
                        variant="outlined"
                      />
                    ) : (

                      <Typography variant="caption" color="text.secondary" italic>
                        Sin configurar
                      </Typography>
                    )}
                  </TableCell>

                  <TableCell>
                    <Chip
                      label={u.activo ? "ACTIVO" : "INACTIVO"}
                      size="small"
                      color={u.activo ? "success" : "default"}
                      variant="outlined"
                    />
                  </TableCell>

                  <TableCell align="right">
                    <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                      {can("seguridad_usuario_editar") && (
                        <>
                          <Tooltip title="Editar Usuario">
                            <IconButton
                              size="small"
                              color="primary"
                              onClick={() => {
                                setSelectedUser(u);
                                setShowUserForm(true);
                              }}
                            >
                              <EditIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>

                          <Tooltip title="Gestionar Roles">
                            <IconButton
                              size="small"
                              color="primary"
                              onClick={() => {
                                setSelectedUser(u);
                                setShowRoleEditor(true);
                              }}
                            >
                              <AdminPanelSettingsIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </>
                      )}

                      {can("seguridad_usuario_eliminar") && (

                        <Tooltip title="Eliminar definitivamente">
                          <IconButton
                            size="small"
                            color="error"
                            onClick={async () => {
                              if (confirm("¿Eliminar usuario?")) {
                                await deleteUsuario(u.id);
                                loadUsuarios();
                              }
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

        <TablePagination
          component="div"
          count={usuariosFiltrados.length}
          page={page}
          onPageChange={(_, n) => setPage(n)}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={(e) =>
            setRowsPerPage(parseInt(e.target.value, 10))
          }
          labelRowsPerPage="Filas por página"
        />
      </Paper>

      {showUserForm && (
        <UserForm
          user={selectedUser}
          existingUsers={usuarios}
          onClose={() => setShowUserForm(false)}
          onSaved={() => {
            setShowUserForm(false);
            loadUsuarios();
          }}
        />
      )}

      {showRoleEditor && (
        <UsuarioRolEditor
          usuario={selectedUser}
          onClose={() => {
            setShowRoleEditor(false);
            loadUsuarios();
          }}
        />
      )}

      <HelpGuideModal
        open={openHelpGuide}
        onClose={() => setOpenHelpGuide(false)}
        title={AYUDA_USUARIOS.title}
        subtitle={AYUDA_USUARIOS.subtitle}
        icon={AYUDA_USUARIOS.icon}
        data={AYUDA_USUARIOS.data}
      />
    </Box>
  );
}

