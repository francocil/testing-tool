import api from "./axiosClient";

export const getReparticiones = async () => {
    const res = await api.get("/reparticiones/");
    return res.data;
};

export const createReparticion = async (data) => {
    const res = await api.post("/reparticiones/", data);
    return res.data;
};

export const updateReparticion = async (id, data) => {
    const res = await api.put(`/reparticiones/${id}`, data);
    return res.data;
};

export const deleteReparticion = async (id) => {
    const res = await api.delete(`/reparticiones/${id}`);
    return res.data;
};