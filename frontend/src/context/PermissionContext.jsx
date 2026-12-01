// ============================================================
//  PERMISSION CONTEXT - SISTEMA DE PERMISOS INSTITUCIONAL
// ============================================================

import { createContext, useContext, useMemo } from "react";
import { useSelector } from "react-redux";

// ------------------------------------------------------------
// 1) Crear contexto
// ------------------------------------------------------------
const PermissionContext = createContext({
  user: null,
  roles: [],
  permisos: [],
  loading: false,
  can: () => false,
  hasRole: () => false,
});

// ------------------------------------------------------------
// 2) Provider principal
// ------------------------------------------------------------
export function PermissionProvider({ children }) {
  const { user, roles: authRoles, isAuthenticated } = useSelector((state) => state.auth);

  const roles = useMemo(() => {
    // 1) Desde authSlice (array de strings)
    const fromAuth = Array.isArray(authRoles) ? authRoles : [];

    // 2) Desde user.roles (pueden ser objetos { nombre: "..." } o strings)
    const fromUserRoles = Array.isArray(user?.roles)
      ? user.roles.map((r) => (typeof r === "string" ? r : r?.nombre)).filter(Boolean)
      : [];

    // 3) Desde user.rol único (compatibilidad)
    const fromUserRol = user?.rol
      ? [typeof user.rol === "string" ? user.rol : user.rol?.nombre]
      : [];

    const all = [...new Set([...fromAuth, ...fromUserRoles, ...fromUserRol])];
    return all.filter(Boolean);
  }, [user, authRoles]);

  const permisos = useMemo(
    () => user?.permisos || [],
    [user]
  );

  const can = (permiso) => permisos.includes(permiso);

  const hasRole = (rol) =>
    roles.some((r) => r?.toLowerCase() === rol?.toLowerCase());

  const value = useMemo(
    () => ({
      user,
      roles,
      permisos,
      loading: false,
      can,
      hasRole,
      isAuthenticated,
    }),
    [user, roles, permisos, isAuthenticated]
  );

  return (
    <PermissionContext.Provider value={value}>
      {children}
    </PermissionContext.Provider>
  );
}

// ------------------------------------------------------------
// 3) Hook para consultar permisos
// ------------------------------------------------------------
export function usePermissionContext() {
  return useContext(PermissionContext);
}
