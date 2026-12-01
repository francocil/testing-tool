// ============================================================
//  API CLIENT - PERMISOS (CORREGIDO TASK 43)
// ============================================================
import api from "./axiosClient"; 

export async function getPermisos() {
  const res = await api.get("/permisos");
  return res.data;
}