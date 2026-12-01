import { Navigate } from "react-router-dom";
import usePermission from "/src/hooks/usePermission";
import { useSelector } from "react-redux";
import { CircularProgress, Box } from "@mui/material";

export default function PermissionGuard({ permiso, roles, children }) {
  const { can, hasRole, isAuthenticated } = usePermission();
  const { status } = useSelector((state) => state.auth);

  // 1) Si está cargando o en estado inicial, no redirigir, mostrar loader
  if (status === "loading" || status === "idle") {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", mt: 10 }}>
        <CircularProgress />
      </Box>
    );
  }

  // 2) Si no está autenticado, al login
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // 3) Verificar roles si se especificaron
  if (roles && roles.length > 0) {
    const hasAnyRole = roles.some((r) => hasRole(r));
    if (!hasAnyRole) {
      return <Navigate to="/unauthorized" replace />;
    }
  }

  // 4) Verificar permiso si se especificó
  if (permiso && !can(permiso)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return children;
}