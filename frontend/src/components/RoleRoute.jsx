// ============================================================
//  ROLE ROUTE - SOPORTE DINÁMICO MULTIRROL
// ============================================================

import { useSelector } from "react-redux";
import { Navigate } from "react-router-dom";
import { Box, CircularProgress, Typography } from "@mui/material";

export default function RoleRoute({ allowed, children }) {
  // Ahora extraemos 'roles' (array) en lugar del antiguo 'role' (string único)
  const { roles, status } = useSelector((state) => state.auth);

  // 1) Mientras el estado es 'idle' o 'loading', mostramos un spinner institucional
  // Esto evita redirecciones falsas a /unauthorized mientras se carga /auth/me
  if (status === "loading" || status === "idle") {
    return (
      <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", mt: 10 }}>
        <CircularProgress />
        <Typography sx={{ mt: 2, opacity: 0.7 }}>Verificando credenciales...</Typography>
      </Box>
    );
  }

  // 2) Si la carga falló (token inválido o error de red), redirigir
  if (status === "failed") {
    return <Navigate to="/login" replace />;
  }

  // 3) Verificación de Acceso:
  // 'allowed' es un array de strings (ej: ["admin", "tester"])
  // 'roles' es el nuevo array del authSlice (ej: ["tester", "visor"])
  
  // Comprobamos si el usuario tiene AL MENOS UNO de los roles requeridos
  const hasAccess = allowed.some(role => 
    roles.includes(role.toLowerCase())
  );

  if (!hasAccess) {
    return <Navigate to="/unauthorized" replace />;
  }

  // 4) Si tiene acceso, renderizamos el contenido protegido
  return children;
}