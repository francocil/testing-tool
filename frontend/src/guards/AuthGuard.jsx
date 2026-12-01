// ============================================================
//  AUTH GUARD - Protege rutas que requieren login
// ============================================================

import { Navigate } from "react-router-dom";
import useAuth from "/src/hooks/useAuth";

export default function AuthGuard({ children }) {
  const { isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
}
