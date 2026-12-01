import api from "./axiosClient";

export const getAsignacionesPorCaso = async (casoId) => {
  const res = await api.get(`/usuarios-casos/caso/${casoId}`);
  return res.data;
};

export const asignarUsuarioACaso = async (payload) => {
  const res = await api.post("/usuarios-casos/", payload);
  return res.data;
};

export const quitarUsuarioDeCaso = async (asignacionId) => {
  await api.delete(`/usuarios-casos/${asignacionId}`);
};

