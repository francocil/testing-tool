// ============================================================
//  HEADER INSTITUCIONAL - GOBIERNO DE TUCUMÁN (BLUR GLASS)
// ============================================================

import { useContext, useState } from "react";
import {
  AppBar,
  Toolbar,
  Typography,
  IconButton,
  Avatar,
  Menu,
  MenuItem,
  Box,
  Tooltip,
  useTheme,
  Divider,
  Chip,
  Stack,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  Alert,
  CircularProgress,
  InputAdornment,
} from "@mui/material";

import MenuIcon from "@mui/icons-material/Menu";
import LightModeIcon from "@mui/icons-material/LightMode";
import DarkModeIcon from "@mui/icons-material/DarkMode";
import BadgeIcon from "@mui/icons-material/Badge";
import LogoutIcon from "@mui/icons-material/Logout";
import LockResetIcon from "@mui/icons-material/LockReset";
import VisibilityIcon from "@mui/icons-material/Visibility";
import VisibilityOffIcon from "@mui/icons-material/VisibilityOff";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";

import { ThemeModeContext } from "../../main";
import useLogout from "../../hooks/useLogout";
import { useSelector } from "react-redux";
import { changePasswordRequest } from "../../api/auth";
import HelpGuideModal from "../HelpGuideModal";

const AYUDA_PASSWORD_SEGURA = {
  title: "Política y Guía de Contraseña Segura",
  subtitle: "Requisitos obligatorios, caracteres permitidos y buenas prácticas de seguridad",
  icon: <LockResetIcon color="primary" fontSize="large" />,
  data: {
    significado:
      "Una contraseña segura protege tu cuenta institucional y la trazabilidad de tus ejecuciones y auditorías en HIT - DGiDD. Se recomienda combinar letras mayúsculas, minúsculas, números y símbolos especiales para evitar accesos no autorizados.",
    uso: [
      "LO QUE ESTÁ PERMITIDO: Mínimo 8 caracteres (recomendado 10 a 16). Podés usar letras mayúsculas (A-Z), minúsculas (a-z), números (0-9) y símbolos especiales como @ # $ % & * ! . _ - +.",
      "LO QUE NO ESTÁ PERMITIDO: Contraseñas de menos de 8 caracteres, dejar campos vacíos, o reutilizar exactamente la misma contraseña actual.",
      "LO QUE CONVIENE EVITAR: No uses tu correo electrónico, tu DNI, tu nombre/apellido ni secuencias obvias (como 12345678, password123 o qwerty123), ni espacios accidentales al inicio o al final.",
      "CONFIRMACIÓN: Escribí la misma nueva contraseña en ambos campos ('Nueva contraseña' y 'Confirmar nueva contraseña') y usá el ícono del ojito si querés verificar que no haya errores de tipeo."
    ],
    donde: [
      "En tu acceso diario al sistema Quality Assurance Tool (HIT - DGiDD).",
      "El cambio se aplica de forma inmediata y queda registrado en Auditoría (sin guardar nunca el texto plano de tu clave)."
    ],
    ejemplos: [
      {
        titulo: "✅ Ejemplos de Contraseñas Seguras (Recomendadas)",
        categoria: "PERMITIDO",
        desc: "Combinan longitud, mayúsculas, minúsculas, números y símbolos",
        valor: "Tucuman#2026QA!\nQa_Testing$4892\nDgiDD.Clave*73"
      },
      {
        titulo: "❌ Ejemplos de Contraseñas Débiles o Rechazadas",
        categoria: "NO PERMITIDO / EVITAR",
        desc: "Muy cortas, repetidas o fáciles de adivinar",
        valor: "123456        (rechazada: menos de 8 caracteres)\nusuario@dgidd (evitar: igual al correo electrónico)\npassword123   (evitar: patrón común y predecible)"
      }
    ]
  }
};

export default function Header({ onToggleSidebar, sidebarOpen }) {
  const theme = useTheme();
  const { mode, toggleMode } = useContext(ThemeModeContext);

  const logout = useLogout();

  const { user, role, roles } = useSelector((state) => state.auth);

  const formatUltimoLogin = (isoString) => {
    if (!isoString) return "Primer inicio de sesión";
    try {
      const d = new Date(isoString);
      if (isNaN(d.getTime())) return isoString;
      return d.toLocaleString("es-AR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return isoString;
    }
  };

  const userRolesText =
    user?.roles?.map((r) => (typeof r === "string" ? r : r.nombre)).join(", ") ||
    (Array.isArray(roles) && roles.length > 0
      ? roles.join(", ")
      : role || "");

  const [anchorEl, setAnchorEl] = useState(null);
  const open = Boolean(anchorEl);

  const handleMenuOpen = (event) => setAnchorEl(event.currentTarget);
  const handleMenuClose = () => setAnchorEl(null);

  // Estado del popup de cambio de contraseña
  const [openChangePwd, setOpenChangePwd] = useState(false);
  const [openPwdHelp, setOpenPwdHelp] = useState(false);
  const [pwdForm, setPwdForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [showPwd, setShowPwd] = useState({
    current: false,
    next: false,
    confirm: false,
  });
  const [pwdLoading, setPwdLoading] = useState(false);
  const [pwdError, setPwdError] = useState("");
  const [pwdSuccess, setPwdSuccess] = useState("");

  const handleOpenChangePwd = () => {
    handleMenuClose();
    setPwdForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
    setShowPwd({ current: false, next: false, confirm: false });
    setPwdError("");
    setPwdSuccess("");
    setOpenChangePwd(true);
  };

  const handleCloseChangePwd = () => {
    if (pwdLoading) return;
    setOpenChangePwd(false);
  };

  const handleSubmitChangePwd = async (e) => {
    e.preventDefault();
    setPwdError("");
    setPwdSuccess("");

    if (!pwdForm.currentPassword || !pwdForm.newPassword || !pwdForm.confirmPassword) {
      setPwdError("Completá todos los campos para cambiar tu contraseña.");
      return;
    }
    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      setPwdError("La nueva contraseña y su confirmación no coinciden.");
      return;
    }

    setPwdLoading(true);
    try {
      const res = await changePasswordRequest(pwdForm.currentPassword, pwdForm.newPassword);
      setPwdSuccess(res?.msg || "Contraseña actualizada correctamente.");
      setPwdForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      setTimeout(() => {
        setOpenChangePwd(false);
        setPwdSuccess("");
      }, 1600);
    } catch (err) {
      setPwdError(
        err.response?.data?.detail || "No se pudo cambiar la contraseña. Verificá tus datos."
      );
    } finally {
      setPwdLoading(false);
    }
  };

  const glassBackground =
    theme.palette.mode === "light"
      ? "rgba(255, 255, 255, 0.55)"
      : "rgba(0, 0, 0, 0.35)";

  // Iniciales del usuario
  const initials = user
    ? `${user.nombre?.[0] || ""}${user.apellido?.[0] || ""}`.toUpperCase()
    : "";

  return (
    <AppBar
      position="fixed"
      elevation={0}
      sx={{
        zIndex: (theme) => theme.zIndex.drawer + 2,
        background: glassBackground,
        backdropFilter: "blur(12px)",
        WebkitBackdropFilter: "blur(12px)",
        borderBottom: `1px solid ${theme.palette.divider}`,
        color: theme.palette.text.primary,
      }}
    >
      <Toolbar sx={{ display: "flex", justifyContent: "space-between" }}>
        
        {/* BOTÓN + LOGO + TÍTULO */}
        <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
          <IconButton
            onClick={onToggleSidebar}
            color="inherit"
            sx={{
              transition: "transform 0.3s ease, opacity 0.2s ease",
              transform: sidebarOpen ? "rotate(0deg)" : "rotate(-90deg)",
              "&:hover": {
                opacity: 0.8,
                transform: sidebarOpen
                  ? "scale(1.05)"
                  : "rotate(-90deg) scale(1.05)",
              },
            }}
          >
            <MenuIcon />
          </IconButton>

          <img
            src="/logo-gobierno-azul.png"
            alt="Gobierno de Tucumán"
            draggable="false"
            style={{
              height: 60,
              opacity: 0.9,
              userSelect: "none",
              pointerEvents: "none",
            }}
          />

          <Typography
            variant="h6"
            sx={{
              fontWeight: 800,
              color: "#84CFED",
            }}
          >
            Quality Assurance Tool
          </Typography>
        </Box>

        {/* ACCIONES */}
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>

          {/* Nombre y Rol de usuario discretos */}
          {user && (
            <Box
              onClick={handleMenuOpen}
              sx={{
                display: "flex",
                flexDirection: "column",
                alignItems: "flex-end",
                cursor: "pointer",
                userSelect: "none",
                lineHeight: 1.2,
                transition: "opacity 0.2s ease",
                "&:hover": {
                  opacity: 0.8,
                },
              }}
            >
              <Typography
                sx={{
                  fontSize: "0.65rem",
                  fontWeight: 400,
                  color: "text.primary",
                  lineHeight: 1.2,
                  whiteSpace: "nowrap",
                }}
              >
                {[user.nombre, user.apellido].filter(Boolean).join(" ") || user.email}
              </Typography>
              {userRolesText && (
                <Typography
                  sx={{
                    fontSize: "0.55rem",
                    fontWeight: 400,
                    color: "text.secondary",
                    lineHeight: 1.2,
                    textTransform: "uppercase",
                    whiteSpace: "nowrap",
                    letterSpacing: "0.5px",
                    mt: "2px",
                  }}
                >
                  {userRolesText}
                </Typography>
              )}
            </Box>
          )}

          {/* Avatar */}
          <Tooltip title="Cuenta">
            <IconButton onClick={handleMenuOpen} color="inherit">
              <Avatar sx={{ bgcolor: "#005CA2", fontWeight: 700 }}>
                {initials || "?"}
              </Avatar>
            </IconButton>
          </Tooltip>

          {/* Toggle modo claro/oscuro */}
          <Tooltip title="Cambiar modo">
            <IconButton onClick={toggleMode} color="inherit">
              {mode === "light" ? <DarkModeIcon /> : <LightModeIcon />}
            </IconButton>
          </Tooltip>

          {/* Menú con información completa del Usuario y Agente */}
          <Menu
            anchorEl={anchorEl}
            open={open}
            onClose={handleMenuClose}
            anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
            transformOrigin={{ vertical: "top", horizontal: "right" }}
            PaperProps={{
              sx: {
                mt: 1.5,
                borderRadius: 3,
                width: 340,
                maxWidth: "92vw",
                p: 0,
                boxShadow: (theme) =>
                  theme.palette.mode === "dark"
                    ? "0 10px 30px rgba(0,0,0,0.7)"
                    : "0 10px 30px rgba(0,0,0,0.15)",
                overflow: "hidden",
              },
            }}
          >
            {user && (
              <Box sx={{ p: 2 }}>
                {/* Cabecera: Avatar + Nombre + Estado */}
                <Stack direction="row" spacing={1.5} alignItems="center" mb={1.5}>
                  <Avatar sx={{ bgcolor: "#005CA2", fontWeight: 700, width: 44, height: 44, fontSize: "1rem" }}>
                    {initials || "?"}
                  </Avatar>
                  <Box sx={{ minWidth: 0, flex: 1 }}>
                    <Stack direction="row" alignItems="center" spacing={1} justifyContent="space-between">
                      <Typography variant="subtitle1" fontWeight={700} noWrap sx={{ lineHeight: 1.2 }}>
                        {user.nombre}
                      </Typography>
                      <Chip
                        label={user.activo ? "Activo" : "Inactivo"}
                        size="small"
                        color={user.activo ? "success" : "error"}
                        sx={{ height: 20, fontSize: "0.65rem", fontWeight: 700 }}
                      />
                    </Stack>
                    <Typography variant="body2" color="text.secondary" noWrap sx={{ fontSize: "0.8rem", mt: "2px" }}>
                      {user.email}
                    </Typography>
                  </Box>
                </Stack>

                {/* Roles del Usuario */}
                <Box sx={{ mb: 1.5 }}>
                  <Typography variant="caption" color="text.secondary" fontWeight={700} display="block" sx={{ mb: 0.5 }}>
                    Rol / Perfil:
                  </Typography>
                  <Stack direction="row" spacing={0.6} flexWrap="wrap" gap={0.6}>
                    {user.roles && user.roles.length > 0 ? (
                      user.roles.map((r, idx) => (
                        <Chip
                          key={idx}
                          label={typeof r === "string" ? r : r.nombre}
                          size="small"
                          color="primary"
                          sx={{ fontSize: "0.7rem", height: 22, fontWeight: 700 }}
                        />
                      ))
                    ) : (
                      <Chip
                        label={userRolesText || "Sin rol"}
                        size="small"
                        color="primary"
                        sx={{ fontSize: "0.7rem", height: 22, fontWeight: 700 }}
                      />
                    )}
                  </Stack>
                </Box>

                {/* Metadatos del Usuario */}
                <Stack
                  spacing={0.6}
                  sx={{
                    p: 1.2,
                    borderRadius: 2,
                    bgcolor: (theme) =>
                      theme.palette.mode === "dark" ? "rgba(255,255,255,0.04)" : "grey.50",
                    border: "1px solid",
                    borderColor: "divider",
                    mb: 1.5,
                  }}
                >
                  <Stack direction="row" justifyContent="space-between" alignItems="center">
                    <Typography variant="caption" color="text.secondary">ID Usuario:</Typography>
                    <Typography variant="caption" fontWeight={600}>#{user.id}</Typography>
                  </Stack>
                  <Stack direction="row" justifyContent="space-between" alignItems="center">
                    <Typography variant="caption" color="text.secondary">Último Acceso:</Typography>
                    <Typography variant="caption" fontWeight={600}>
                      {formatUltimoLogin(user.ultimo_login)}
                    </Typography>
                  </Stack>
                  {user.telegram_chat_id && (
                    <Stack direction="row" justifyContent="space-between" alignItems="center">
                      <Typography variant="caption" color="text.secondary">Telegram ID:</Typography>
                      <Typography variant="caption" fontWeight={600}>{user.telegram_chat_id}</Typography>
                    </Stack>
                  )}
                </Stack>

                {/* Sección Agente Estatal Asociado */}
                {user.agente ? (
                  <Box
                    sx={{
                      p: 1.5,
                      borderRadius: 2,
                      bgcolor: (theme) =>
                        theme.palette.mode === "dark"
                          ? "rgba(132, 207, 237, 0.06)"
                          : "rgba(0, 92, 162, 0.05)",
                      border: "1px solid",
                      borderColor: (theme) =>
                        theme.palette.mode === "dark"
                          ? "rgba(132, 207, 237, 0.2)"
                          : "rgba(0, 92, 162, 0.2)",
                    }}
                  >
                    <Stack direction="row" alignItems="center" justifyContent="space-between" mb={1}>
                      <Stack direction="row" spacing={0.8} alignItems="center">
                        <BadgeIcon fontSize="small" sx={{ color: "#84CFED" }} />
                        <Typography variant="subtitle2" fontWeight={700}>
                          Agente Vinculado
                        </Typography>
                      </Stack>
                      <Chip
                        label={user.agente.activo ? "Activo" : "Inactivo"}
                        size="small"
                        color={user.agente.activo ? "success" : "default"}
                        variant="outlined"
                        sx={{ height: 20, fontSize: "0.65rem", fontWeight: 700 }}
                      />
                    </Stack>

                    <Typography variant="body2" fontWeight={700} color="text.primary">
                      {user.agente.apellido_nombre}
                    </Typography>

                    <Typography
                      variant="caption"
                      sx={{ color: "#84CFED", fontWeight: 700, display: "block", mb: 1 }}
                    >
                      {user.agente.cargo || "Sin cargo registrado"}
                    </Typography>

                    <Stack spacing={0.6}>
                      <Stack direction="row" justifyContent="space-between" alignItems="center">
                        <Typography variant="caption" color="text.secondary">DNI / CUIL:</Typography>
                        <Typography variant="caption" fontWeight={600}>
                          {user.agente.dni || "-"} / {user.agente.cuil || "-"}
                        </Typography>
                      </Stack>

                      {user.agente.email && (
                        <Stack direction="row" justifyContent="space-between" alignItems="center">
                          <Typography variant="caption" color="text.secondary">Email Agente:</Typography>
                          <Typography variant="caption" fontWeight={600} sx={{ wordBreak: "break-all" }}>
                            {user.agente.email}
                          </Typography>
                        </Stack>
                      )}

                      {user.agente.reparticion_nombre && (
                        <Stack direction="row" justifyContent="space-between" alignItems="center">
                          <Typography variant="caption" color="text.secondary">Repartición:</Typography>
                          <Typography variant="caption" fontWeight={600}>
                            {user.agente.reparticion_nombre}
                          </Typography>
                        </Stack>
                      )}

                      {user.agente.direccion_nombre && (
                        <Stack direction="row" justifyContent="space-between" alignItems="center">
                          <Typography variant="caption" color="text.secondary">Dirección:</Typography>
                          <Typography variant="caption" fontWeight={600}>
                            {user.agente.direccion_nombre}
                          </Typography>
                        </Stack>
                      )}

                      {user.agente.area_nombre && (
                        <Stack direction="row" justifyContent="space-between" alignItems="center">
                          <Typography variant="caption" color="text.secondary">Área:</Typography>
                          <Typography variant="caption" fontWeight={600}>
                            {user.agente.area_nombre}
                          </Typography>
                        </Stack>
                      )}
                    </Stack>
                  </Box>
                ) : (
                  <Box
                    sx={{
                      p: 1.2,
                      borderRadius: 2,
                      bgcolor: (theme) =>
                        theme.palette.mode === "dark" ? "rgba(255, 255, 255, 0.02)" : "rgba(0, 0, 0, 0.02)",
                      border: "1px dashed",
                      borderColor: "divider",
                      display: "flex",
                      alignItems: "center",
                      gap: 1,
                    }}
                  >
                    <BadgeIcon fontSize="small" sx={{ opacity: 0.5 }} />
                    <Typography variant="caption" color="text.secondary">
                      Sin agente estatal vinculado a esta cuenta
                    </Typography>
                  </Box>
                )}
              </Box>
            )}

            <Divider sx={{ my: 0 }} />

            <Box sx={{ p: 1 }}>
              <MenuItem
                onClick={handleOpenChangePwd}
                sx={{
                  borderRadius: 2,
                  color: "primary.main",
                  fontWeight: 600,
                  gap: 1.5,
                  py: 1,
                  mb: 0.5,
                  "&:hover": {
                    bgcolor: (theme) =>
                      theme.palette.mode === "dark"
                        ? "rgba(132, 207, 237, 0.12)"
                        : "rgba(0, 92, 162, 0.08)",
                  },
                }}
              >
                <LockResetIcon fontSize="small" />
                Cambiar contraseña
              </MenuItem>

              <MenuItem
                onClick={() => {
                  handleMenuClose();
                  logout();
                }}
                sx={{
                  borderRadius: 2,
                  color: "error.main",
                  fontWeight: 600,
                  gap: 1.5,
                  py: 1,
                  "&:hover": {
                    bgcolor: (theme) =>
                      theme.palette.mode === "dark" ? "rgba(244,67,54,0.12)" : "rgba(244,67,54,0.08)",
                  },
                }}
              >
                <LogoutIcon fontSize="small" />
                Cerrar sesión
              </MenuItem>
            </Box>
          </Menu>
        </Box>
      </Toolbar>

      {/* POPUP DE CAMBIO DE CONTRASEÑA */}
      <Dialog
        open={openChangePwd}
        onClose={handleCloseChangePwd}
        fullWidth
        maxWidth="xs"
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", pr: 2 }}>
          <Stack direction="row" spacing={1} alignItems="center">
            <LockResetIcon color="primary" />
            <Typography variant="h6" fontWeight={700}>
              Cambiar Contraseña
            </Typography>
          </Stack>
          <Tooltip title="Ayuda: ¿Cómo crear una contraseña segura?">
            <IconButton
              size="small"
              color="primary"
              onClick={() => setOpenPwdHelp(true)}
              sx={{ bgcolor: "rgba(0,92,162,0.08)" }}
            >
              <HelpOutlineIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </DialogTitle>
        <form onSubmit={handleSubmitChangePwd}>
          <DialogContent dividers>
            <Stack spacing={2}>
              <Typography variant="body2" color="text.secondary">
                Actualizá tu contraseña de acceso para <strong>{user?.email}</strong>.
              </Typography>

              {pwdError && (
                <Alert severity="error" onClose={() => setPwdError("")}>
                  {pwdError}
                </Alert>
              )}
              {pwdSuccess && <Alert severity="success">{pwdSuccess}</Alert>}

              <TextField
                label="Contraseña actual"
                type={showPwd.current ? "text" : "password"}
                size="small"
                fullWidth
                required
                autoFocus
                autoComplete="current-password"
                value={pwdForm.currentPassword}
                onChange={(e) => setPwdForm({ ...pwdForm, currentPassword: e.target.value })}
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        size="small"
                        onClick={() => setShowPwd((p) => ({ ...p, current: !p.current }))}
                        edge="end"
                      >
                        {showPwd.current ? <VisibilityOffIcon fontSize="small" /> : <VisibilityIcon fontSize="small" />}
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
              />

              <TextField
                label="Nueva contraseña"
                type={showPwd.next ? "text" : "password"}
                size="small"
                fullWidth
                required
                autoComplete="new-password"
                value={pwdForm.newPassword}
                onChange={(e) => setPwdForm({ ...pwdForm, newPassword: e.target.value })}
                helperText="Mínimo 8 caracteres (según política de seguridad)."
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        size="small"
                        onClick={() => setShowPwd((p) => ({ ...p, next: !p.next }))}
                        edge="end"
                      >
                        {showPwd.next ? <VisibilityOffIcon fontSize="small" /> : <VisibilityIcon fontSize="small" />}
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
              />

              <TextField
                label="Confirmar nueva contraseña"
                type={showPwd.confirm ? "text" : "password"}
                size="small"
                fullWidth
                required
                autoComplete="new-password"
                value={pwdForm.confirmPassword}
                onChange={(e) => setPwdForm({ ...pwdForm, confirmPassword: e.target.value })}
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        size="small"
                        onClick={() => setShowPwd((p) => ({ ...p, confirm: !p.confirm }))}
                        edge="end"
                      >
                        {showPwd.confirm ? <VisibilityOffIcon fontSize="small" /> : <VisibilityIcon fontSize="small" />}
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
              />
            </Stack>
          </DialogContent>
          <DialogActions sx={{ p: 2 }}>
            <Button onClick={handleCloseChangePwd} disabled={pwdLoading}>
              Cancelar
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={pwdLoading}
              startIcon={pwdLoading ? <CircularProgress size={16} color="inherit" /> : <LockResetIcon />}
            >
              {pwdLoading ? "Guardando..." : "Guardar contraseña"}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* MODAL DE AYUDA: POLÍTICA DE CONTRASEÑA SEGURA */}
      <HelpGuideModal
        open={openPwdHelp}
        onClose={() => setOpenPwdHelp(false)}
        title={AYUDA_PASSWORD_SEGURA.title}
        subtitle={AYUDA_PASSWORD_SEGURA.subtitle}
        icon={AYUDA_PASSWORD_SEGURA.icon}
        data={AYUDA_PASSWORD_SEGURA.data}
      />
    </AppBar>
  );
}
