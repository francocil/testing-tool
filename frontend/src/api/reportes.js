// cod: frontend\src\api\reportes.js
import api from "./axiosClient";

export const reportesApi = {
    /**
     * Obtiene el reporte de calidad técnica e índice de salud de un proyecto específico.
     * Endpoint: GET /reportes/proyecto/{proyectoId}
     */
    calidadProyecto: async (proyectoId) => {
        return await api.get(`/reportes/proyecto/${proyectoId}`);
    }
};
