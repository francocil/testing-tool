import api from "./axiosClient";

export const getAsignacionesPorModulo = async (moduloId) => {
  const res = await api.get(`/usuarios-modulos/modulo/${moduloId}`);
  return res.data;
};

export const asignarUsuarioAModulo = async (payload) => {
  const res = await api.post("/usuarios-modulos/", payload);
  return res.data;
};

export const quitarUsuarioDeModulo = async (asignacionId) => {
  await api.delete(`/usuarios-modulos/${asignacionId}`);
};
