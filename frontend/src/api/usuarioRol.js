// ============================================================
//  API CLIENT - USUARIO ROL (FIX Task 48: Path Pluralizado)
// ============================================================
import api from "./axiosClient";

export async function getRolesPorUsuario(usuarioId) {
  // 🔥 FIX: Se cambió de /usuario-rol a /usuarios-roles para coincidir con el backend
  const res = await api.get(`/usuarios-roles/usuario/${usuarioId}`);
  return res.data;
}

export async function asignarRolAUsuario(usuarioId, rolId) {
  const res = await api.post("/usuarios-roles", {
    usuario_id: usuarioId,
    rol_id: rolId
  });
  return res.data;
}

export async function quitarRolDeUsuario(usuarioRolId) {
  await api.delete(`/usuarios-roles/${usuarioRolId}`);
}