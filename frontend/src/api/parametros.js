import api from "./axiosClient";

/**
 * Cliente de API para la gestión de parámetros globales (Task 54).
 */
export const getParametros = async () => {
    const res = await api.get("/parametros/");
    return res.data;
};

export const createParametro = async (data) => {
    const res = await api.post("/parametros/", data);
    return res.data;
};

export const updateParametro = async (id, data) => {
    const res = await api.put(`/parametros/${id}`, data);
    return res.data;
};

export const deleteParametro = async (id) => {
    const res = await api.delete(`/parametros/${id}`);
    return res.data;
};