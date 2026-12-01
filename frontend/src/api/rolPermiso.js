// ============================================================
//  API CLIENT - ROL PERMISO (FIX Task 47: Path Pluralizado)
// ============================================================
import api from "./axiosClient";

export async function getPermisosPorRol(rolId) {
  // 🔥 FIX: Se cambió de /rol-permiso a /roles-permisos para coincidir con el backend
  const res = await api.get(`/roles-permisos/rol/${rolId}`);
  return res.data;
}

export async function asignarPermisoARol(rolId, permisoId) {
  const res = await api.post("/roles-permisos", {
    rol_id: rolId,
    permiso_id: permisoId
  });
  return res.data;
}

export async function quitarPermisoDeRol(rolPermisoId) {
  await api.delete(`/roles-permisos/${rolPermisoId}`);
}