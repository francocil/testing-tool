import api from "./axiosClient";

export const getAreas = async (params = {}) => {
    const res = await api.get("/areas/", { params });
    return res.data;
};

export const createArea = async (data) => {
    const res = await api.post("/areas/", data);
    return res.data;
};

export const updateArea = async (id, data) => {
    const res = await api.put(`/areas/${id}`, data);
    return res.data;
};

export const deleteArea = async (id) => {
    const res = await api.delete(`/areas/${id}`);
    return res.data;
};