import api from "./axiosClient";

export const getEntornos = async (proyectoId = null) => {
  const res = await api.get("/entornos/", {
    params: proyectoId ? { proyecto_id: proyectoId } : {},
  });
  return res.data;
};

export const createEntorno = async (data) => {
  const res = await api.post("/entornos/", data);
  return res.data;
};

export const updateEntorno = async (id, data) => {
  const res = await api.put(`/entornos/${id}`, data);
  return res.data;
};

export const deleteEntorno = async (id) => {
  await api.delete(`/entornos/${id}`);
};
