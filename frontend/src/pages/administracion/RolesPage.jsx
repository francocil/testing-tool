// ============================================================
//  ROLES PAGE - ESTÁNDAR PRO ULTRA (Task 156)
//  ✔ Zebra Rows ✔ Glassmorphism Unificado ✔ Micro-acciones
//  ✔ Ayuda Contextual Integrada (HelpGuideModal)
// ============================================================

import { useEffect, useState } from "react";
import {
  Box, Typography, Paper, Table, TableBody, TableCell, TableHead, TableRow,
  Button, Stack, Chip, CircularProgress, IconButton, Tooltip
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import ShieldIcon from "@mui/icons-material/Shield";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";
import SecurityIcon from "@mui/icons-material/Security";

import { getRoles, deleteRol } from "../../api/roles";
import RoleForm from "./RoleForm";
import RolePermissionEditor from "./RolePermissionEditor";
import usePermission from "/src/hooks/usePermission";

// Importar Componente de Ayuda Contextual (Task 156)
import HelpGuideModal from "../../components/HelpGuideModal";

// 📚 DATOS DE AYUDA CONTEXTUAL PARA ROLES (LOS 4 PILARES)
const AYUDA_ROLES = {
  title: "Gestión de Roles y Matriz de Permisos",
  subtitle: "Control de perfiles institucionales y autorización granular de seguridad",
  icon: <SecurityIcon color="primary" fontSize="large" />,
  data: {
    significado: "Un Rol es un perfil de seguridad que agrupa un conjunto de Permisos institucionales. Los usuarios heredan las capacidades asignadas a sus roles, controlando qué pantallas pueden ver y qué acciones (crear, editar, eliminar, ejecutar) pueden realizar.",
    uso: [
      "Presiona 'Nuevo Rol' para crear un perfil institucional con nombre en mayúsculas (ej: SUPERVISOR_QA).",
      "Haz clic en el icono de 'Matriz de Permisos' (Escudo) para desplegar el editor de permisos organizados por categoría.",
      "Marca o desmarca los permisos específicos (Proyectos, Módulos, Casos, Pasos, APIs, Auditoría, etc.).",
      "Los cambios en la matriz de permisos aplican inmediatamente en el backend para todos los usuarios asignados al rol."
    ],
    donde: [
      "Sistema de Permisos Granulares y Guards del Frontend (PermissionGuard / Sidebar).",
      "Validación de Autorización en Endpoints FastAPI (require_permission).",
      "Modelos de Seguridad (Rol, Permiso, RolPermiso, UsuarioRol)."
    ],
    ejemplos: [
      { titulo: "Rol ADMINISTRADOR", categoria: "Matriz Completa", valor: "Acceso total a todos los módulos, parámetros, auditoría y seguridad.", desc: "Posee la matriz completa de permisos del sistema." },
      { titulo: "Rol TESTER", categoria: "Operativo QA", valor: "Permisos: proyecto_ver_todos, caso_crear, paso_crear, ejecucion_ejecutar", desc: "Diseño y ejecución de pruebas dentro de proyectos asignados." },
      { titulo: "Rol DESARROLLADOR", categoria: "Técnico", valor: "Permisos: api_crear, api_editar, ejecucion_ver_todos, ver_documentos", desc: "Gestión técnica de APIs e inspección de logs de error." }
    ]
  }
};

export default function RolesPage() {
  const { can } = usePermission();
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingRole, setEditingRole] = useState(null);
  const [showPermissionEditor, setShowPermissionEditor] = useState(false);
  const [selectedRole, setSelectedRole] = useState(null);

  // Task 156: Ayuda Contextual
  const [openHelpGuide, setOpenHelpGuide] = useState(false);

  const loadRoles = async () => {
    setLoading(true);
    try {
      const data = await getRoles();
      setRoles(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (can("seguridad_rol_ver")) loadRoles();
  }, []);

  if (!can("seguridad_rol_ver"))
    return (
      <Box p={3}>
        <Typography color="error">Acceso denegado.</Typography>
      </Box>
    );

  return (
    <Box p={3}>
      {/* ENCABEZADO PRO ULTRA + BOTÓN DE AYUDA CONTEXTUAL (Task 156) */}
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="center"
        mb={4}
      >
        <Stack direction="row" alignItems="center" spacing={1.5}>
          <Typography variant="h5" fontWeight={600}>
            Roles del Sistema
          </Typography>
          <Tooltip title="Guía de ayuda: Gestión de Roles y Permisos">
            <IconButton color="primary" onClick={() => setOpenHelpGuide(true)} sx={{ bgcolor: "rgba(0,92,162,0.08)" }}>
              <HelpOutlineIcon fontSize="medium" />
            </IconButton>
          </Tooltip>
        </Stack>

        {can("seguridad_rol_crear") && (
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => {
              setEditingRole(null);
              setShowForm(true);
            }}
          >
            Nuevo Rol
          </Button>
        )}
      </Stack>

      {/* GRILLA CON GLASSMORPHISM UNIFICADO */}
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
        {loading ? (
          <Box p={4} textAlign="center">
            <CircularProgress />
          </Box>
        ) : (
          <Table>
            <TableHead sx={{ bgcolor: "rgba(0, 92, 162, 0.05)" }}>
              <TableRow>
                <TableCell>
                  <strong>ID</strong>
                </TableCell>
                <TableCell>
                  <strong>Nombre del Rol</strong>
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
              {roles.map((role, index) => (
                <TableRow
                  key={role.id}
                  hover
                  sx={{
                    bgcolor:
                      index % 2 === 0
                        ? "rgba(0,0,0,0.02)"
                        : "transparent",
                    transition: "background-color 0.2s",
                  }}
                >
                  <TableCell>#{role.id}</TableCell>
                  <TableCell>
                    <Typography variant="body2" fontWeight={600}>
                      {role.nombre}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={role.activo ? "ACTIVO" : "INACTIVO"}
                      color={role.activo ? "success" : "default"}
                      size="small"
                      variant="outlined"
                    />
                  </TableCell>
                  <TableCell align="right">
                    <Stack
                      direction="row"
                      spacing={0.5}
                      justifyContent="flex-end"
                    >
                      {can("seguridad_rol_editar") && (
                        <>
                          <Tooltip title="Matriz de Permisos">
                            <IconButton
                              size="small"
                              color="primary"
                              onClick={() => {
                                setSelectedRole(role);
                                setShowPermissionEditor(true);
                              }}
                            >
                              <ShieldIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>

                          <Tooltip title="Editar nombre">
                            <IconButton
                              size="small"
                              color="primary"
                              onClick={() => {
                                setEditingRole(role);
                                setShowForm(true);
                              }}
                            >
                              <EditIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </>
                      )}

                      {can("seguridad_rol_eliminar") && (
                        <Tooltip title="Eliminar rol">
                          <IconButton
                            size="small"
                            color="error"
                            onClick={async () => {
                              if (confirm("¿Eliminar rol?")) {
                                await deleteRol(role.id);
                                loadRoles();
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
        )}
      </Paper>

      {showForm && (
        <RoleForm
          role={editingRole}
          onClose={() => setShowForm(false)}
          onSaved={() => {
            setShowForm(false);
            loadRoles();
          }}
        />
      )}

      {showPermissionEditor && (
        <RolePermissionEditor
          role={selectedRole}
          onClose={() => setShowPermissionEditor(false)}
        />
      )}

      {/* MODAL DE AYUDA CONTEXTUAL INTERACTIVO (TASK 156) */}
      <HelpGuideModal
        open={openHelpGuide}
        onClose={() => setOpenHelpGuide(false)}
        title={AYUDA_ROLES.title}
        subtitle={AYUDA_ROLES.subtitle}
        icon={AYUDA_ROLES.icon}
        data={AYUDA_ROLES.data}
      />
    </Box>
  );
}
