import api from "./axiosClient";

export const getComentariosByEntidad = async (tipo, id) => {
  const res = await api.get(`/comentarios/entidad/${tipo}/${id}`);
  return res.data;
};

export const postComentario = async (payload) => {
  const res = await api.post("/comentarios/", payload);
  return res.data;
};

export const deleteComentario = async (id) => {
  await api.delete(`/comentarios/${id}`);
};