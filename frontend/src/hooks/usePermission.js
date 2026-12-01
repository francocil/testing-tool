// ============================================================
// Hook institucional para consultar permisos del usuario
// ============================================================

import { usePermissionContext } from "../context/PermissionContext";

export default function usePermission() {
  const {
    user,
    roles,
    permisos,
    loading,
    can,
    hasRole,
    isAuthenticated,
  } = usePermissionContext();

  return {
    user,
    roles,
    permisos,
    loading,
    can,
    hasRole,
    isAuthenticated,
  };
}
