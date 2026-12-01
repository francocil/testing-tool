import api from "./axiosClient";

/**
 * Cliente para la gestión de versiones de Casos de Prueba (Task 51).
 */
export const getVersionesPorCaso = async (casoId) => {
    const res = await api.get(`/casos-prueba-versiones/?caso_id=${casoId}`);
    return res.data;
};

export const rollbackCasoVersion = async (versionId) => {
    const res = await api.post(`/casos-prueba-versiones/rollback/${versionId}`);
    return res.data;
};
