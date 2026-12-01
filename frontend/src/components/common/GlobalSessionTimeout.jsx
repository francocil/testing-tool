// ============================================================
// GLOBAL SESSION TIMEOUT - GESTIÓN DINÁMICA DE INACTIVIDAD
// ============================================================
// Utiliza el parámetro de sistema TIME_SESSION configurado
// en la administración para cerrar la sesión por inactividad.
// Sincroniza la última actividad entre pestañas vía localStorage.
// ============================================================

import React, { useEffect, useState, useRef, useCallback } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Typography,
  Button,
  Box,
  LinearProgress,
  Stack,
  Chip,
} from "@mui/material";
import AccessTimeFilledIcon from "@mui/icons-material/AccessTimeFilled";
import SecurityIcon from "@mui/icons-material/Security";

import { logout } from "../../store/authSlice";
import axios from "../../api/axiosClient";

const ACTIVITY_EVENTS = ["mousedown", "keydown", "scroll", "touchstart", "click"];
const THROTTLE_INTERVAL_MS = 5000; // Máximo actualizar cada 5 segundos para evitar overhead
const WARNING_THRESHOLD_MS = 60000; // Mostrar advertencia 60 segundos antes de cerrar

export default function GlobalSessionTimeout() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { token, user, isAuthenticated } = useSelector((state) => state.auth);

  // Minutos configurados por el sistema (TIME_SESSION)
  const timeoutMinutes = user?.session_timeout_minutes || 30;
  const timeoutMs = timeoutMinutes * 60 * 1000;

  const [warningOpen, setWarningOpen] = useState(false);
  const [secondsRemaining, setSecondsRemaining] = useState(60);
  const lastThrottleRef = useRef(0);

  // Actualizar marca de actividad
  const recordActivity = useCallback(() => {
    const now = Date.now();
    if (now - lastThrottleRef.current > THROTTLE_INTERVAL_MS) {
      lastThrottleRef.current = now;
      localStorage.setItem("last_activity_time", now.toString());
      if (warningOpen) {
        setWarningOpen(false);
      }
    }
  }, [warningOpen]);

  // Cierre de sesión por inactividad
  const handleLogoutInactivity = useCallback(() => {
    setWarningOpen(false);
    localStorage.removeItem("last_activity_time");
    localStorage.removeItem("token");
    localStorage.removeItem("refresh_token");
    dispatch(logout());
    navigate("/login?reason=inactivity");
  }, [dispatch, navigate]);

  // Prolongar la sesión activa
  const handleKeepAlive = async () => {
    const now = Date.now();
    localStorage.setItem("last_activity_time", now.toString());
    lastThrottleRef.current = now;
    setWarningOpen(false);

    // Ping al servidor para refrescar actividad
    try {
      await axios.get("/auth/session-config");
    } catch {
      // Ignorar error si el ping falla silenciosamente
    }
  };

  // Escuchar eventos del usuario para registrar actividad
  useEffect(() => {
    if (!isAuthenticated || !token) {
      setWarningOpen(false);
      return;
    }

    // Inicializar marca de actividad al montar o cambiar autenticación
    if (!localStorage.getItem("last_activity_time")) {
      localStorage.setItem("last_activity_time", Date.now().toString());
    }

    const onUserActivity = () => recordActivity();

    ACTIVITY_EVENTS.forEach((evt) => {
      window.addEventListener(evt, onUserActivity, { passive: true });
    });

    return () => {
      ACTIVITY_EVENTS.forEach((evt) => {
        window.removeEventListener(evt, onUserActivity);
      });
    };
  }, [isAuthenticated, token, recordActivity]);

  // Intervalo de verificación continua del tiempo restante
  useEffect(() => {
    if (!isAuthenticated || !token) {
      return;
    }

    const checkInterval = setInterval(() => {
      const now = Date.now();
      const last = Number(localStorage.getItem("last_activity_time") || now);
      const elapsed = now - last;
      const remaining = timeoutMs - elapsed;

      if (remaining <= 0) {
        // Expiró el tiempo de sesión
        clearInterval(checkInterval);
        handleLogoutInactivity();
      } else if (remaining <= WARNING_THRESHOLD_MS) {
        // En período de advertencia (último minuto)
        setSecondsRemaining(Math.max(1, Math.ceil(remaining / 1000)));
        setWarningOpen(true);
      } else {
        if (warningOpen) {
          setWarningOpen(false);
        }
      }
    }, 1000);

    return () => clearInterval(checkInterval);
  }, [isAuthenticated, token, timeoutMs, handleLogoutInactivity, warningOpen]);

  if (!isAuthenticated || !token) {
    return null;
  }

  return (
    <Dialog
      open={warningOpen}
      onClose={handleKeepAlive}
      disableEscapeKeyDown
      maxWidth="xs"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 3,
          p: 1,
          boxShadow: "0 20px 40px rgba(0,0,0,0.5)",
          border: "1px solid rgba(255, 152, 0, 0.4)",
        },
      }}
    >
      <DialogTitle sx={{ pb: 1 }}>
        <Stack direction="row" spacing={1.5} alignItems="center">
          <AccessTimeFilledIcon color="warning" sx={{ fontSize: 28 }} />
          <Box>
            <Typography variant="subtitle1" fontWeight={700}>
              Aviso de Inactividad
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Parámetro del sistema: TIME_SESSION ({timeoutMinutes} min)
            </Typography>
          </Box>
        </Stack>
      </DialogTitle>

      <DialogContent sx={{ py: 1.5 }}>
        <Typography variant="body2" color="text.primary" mb={2}>
          Por motivos de seguridad institucional, su sesión se cerrará automáticamente en:
        </Typography>

        <Box sx={{ textAlign: "center", my: 2 }}>
          <Chip
            icon={<SecurityIcon />}
            label={`${secondsRemaining} segundos`}
            color="warning"
            sx={{
              fontWeight: 800,
              fontSize: "1.1rem",
              py: 2.5,
              px: 2,
              borderRadius: 3,
            }}
          />
        </Box>

        <LinearProgress
          variant="determinate"
          value={(secondsRemaining / 60) * 100}
          color="warning"
          sx={{ height: 8, borderRadius: 4, mb: 1 }}
        />
        <Typography variant="caption" color="text.secondary" display="block" textAlign="center">
          Si desea continuar trabajando, presione "Continuar Sesión".
        </Typography>
      </DialogContent>

      <DialogActions sx={{ p: 2, pt: 1, gap: 1 }}>
        <Button
          onClick={handleLogoutInactivity}
          color="inherit"
          variant="outlined"
          sx={{ textTransform: "none", borderRadius: 2 }}
        >
          Cerrar Sesión Ahora
        </Button>
        <Button
          onClick={handleKeepAlive}
          color="primary"
          variant="contained"
          autoFocus
          sx={{ textTransform: "none", borderRadius: 2, fontWeight: 700 }}
        >
          Continuar Sesión
        </Button>
      </DialogActions>
    </Dialog>
  );
}

