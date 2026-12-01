// ============================================================
//  API CLIENT - USUARIOS
// ============================================================

import api from "./axiosClient";

// ------------------------------------------------------------
//  Listar usuarios
// ------------------------------------------------------------
export const getUsuarios = async () => {
  const res = await api.get("/usuario/");
  return res.data;
};

// ------------------------------------------------------------
//  Obtener usuario por ID
// ------------------------------------------------------------
export const getUsuario = async (usuarioId) => {
  const res = await api.get(`/usuario/${usuarioId}`);
  return res.data;
};

// ------------------------------------------------------------
//  Crear usuario
// ------------------------------------------------------------
export const createUsuario = async (payload) => {
  const res = await api.post("/usuario/", payload);
  return res.data;
};

// ------------------------------------------------------------
//  Actualizar usuario
// ------------------------------------------------------------
export const updateUsuario = async (usuarioId, payload) => {
  const res = await api.put(`/usuario/${usuarioId}`, payload);
  return res.data;
};

// ------------------------------------------------------------
//  Eliminar usuario
// ------------------------------------------------------------
export const deleteUsuario = async (usuarioId) => {
  await api.delete(`/usuario/${usuarioId}`);
};
