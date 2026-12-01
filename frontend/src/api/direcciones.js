import api from "./axiosClient";

export const getDirecciones = async (params = {}) => {
    const res = await api.get("/direcciones/", { params });
    return res.data;
};

export const createDireccion = async (data) => {
    const res = await api.post("/direcciones/", data);
    return res.data;
};

export const updateDireccion = async (id, data) => {
    const res = await api.put(`/direcciones/${id}`, data);
    return res.data;
};

export const deleteDireccion = async (id) => {
    const res = await api.delete(`/direcciones/${id}`);
    return res.data;
};