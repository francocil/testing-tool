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

// Categorías dinámicas de Snippets QA
export const getSnippetCategorias = async (soloActivas = true) => {
  const res = await api.get("/snippets/categorias", {
    params: { solo_activas: soloActivas },
  });
  return res.data;
};

export const createSnippetCategoria = async (data) => {
  const res = await api.post("/snippets/categorias", data);
  return res.data;
};

export const updateSnippetCategoria = async (id, data) => {
  const res = await api.put(`/snippets/categorias/${id}`, data);
  return res.data;
};

export const deleteSnippetCategoria = async (id) => {
  await api.delete(`/snippets/categorias/${id}`);
};
