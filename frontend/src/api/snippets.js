import api from "./axiosClient";

export const getSnippets = async (categoria = "") => {
  const params = categoria ? { categoria } : {};
  const res = await api.get("/snippets/", { params });
  return res.data;
};

export const createSnippet = async (data) => {
  const res = await api.post("/snippets/", data);
  return res.data;
};

export const updateSnippet = async (id, data) => {
  const res = await api.put(`/snippets/${id}`, data);
  return res.data;
};

export const deleteSnippet = async (id) => {
  await api.delete(`/snippets/${id}`);
};
