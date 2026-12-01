import api from "./axiosClient";

export const getEntornos = async () => {
  const res = await api.get("/entornos/");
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
