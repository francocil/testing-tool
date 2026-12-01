import axiosClient from "./axiosClient";

// Normalizador defensivo de parámetros para Axios (evita pasar números primitivos directamente a params)
const formatParams = (params) => {
  if (typeof params === "number" || typeof params === "string") {
    return { days: params, dias: params };
  }
  if (params && typeof params === "object") {
    return {
      ...params,
      days: params.days || params.dias || 30,
      dias: params.dias || params.days || 30
    };
  }
  return { days: 30, dias: 30 };
};

// 1. Resumen Dashboard General
export const getDashboardSummary = async (params) => {
  const p = formatParams(params);
  try {
    const res = await axiosClient.get("/reportes/dashboard/resumen", { params: p });
    return res.data;
  } catch (err) {
    try {
      const res = await axiosClient.get("/reportes/dashboard/", { params: p });
      return res.data;
    } catch (err2) {
      try {
        const res = await axiosClient.get("/reportes/dashboard", { params: p });
        return res.data;
      } catch (err3) {
        console.error("Error al consultar resumen dashboard:", err3);
        return {
          total_proyectos: 0,
          total_modulos: 0,
          total_casos: 0,
          total_ejecuciones: 0,
          ejecuciones_ok: 0,
          ejecuciones_fail: 0,
          ejecuciones_warning: 0,
          ejecuciones_pendientes: 0,
          porcentaje_aceptacion_global: 0.0
        };
      }
    }
  }
};
export const fetchDashboardSummary = getDashboardSummary;
export const getResumenDashboard = getDashboardSummary;

// 2. Resumen Admin (Requerido por AdminDashboard.jsx)
export const getAdminSummary = async (params) => {
  const p = formatParams(params);
  try {
    const res = await axiosClient.get("/reportes/dashboard/admin", { params: p });
    return res.data;
  } catch (err) {
    try {
      const res = await axiosClient.get("/reportes/dashboard/resumen", { params: p });
      return res.data;
    } catch (e) {
      console.error("Error al consultar resumen admin:", err);
      return {};
    }
  }
};
export const fetchAdminSummary = getAdminSummary;
export const getDashboardAdminSummary = getAdminSummary;
export const fetchDashboardAdminSummary = getAdminSummary;

// 3. Últimas Auditorías (Requerido por AdminDashboard.jsx)
export const getLastAudits = async (limit = 10) => {
  try {
    const params = typeof limit === "object" ? limit : { limit };
    const res = await axiosClient.get("/reportes/dashboard/ultimas-auditorias", { params });
    return res.data;
  } catch (err) {
    try {
      const params = typeof limit === "object" ? limit : { limit };
      const res = await axiosClient.get("/auditoria", { params });
      return res.data;
    } catch (e) {
      console.error("Error al consultar últimas auditorías:", err);
      return [];
    }
  }
};
export const fetchDashboardLastAudits = getLastAudits;
export const fetchLastAudits = getLastAudits;
export const getLastAuditsList = getLastAudits;
export const getUltimasAuditorias = getLastAudits;
export const getAuditoriaLogs = getLastAudits;
export const fetchAuditLogs = getLastAudits;

// 4. Tendencia de Calidad
export const getQualityTrend = async (params) => {
  const p = formatParams(params);
  try {
    const res = await axiosClient.get("/reportes/dashboard/tendencia-calidad", { params: p });
    return res.data;
  } catch (err) {
    try {
      const res = await axiosClient.get("/reportes/dashboard/tendencia-ejecuciones", { params: p });
      return res.data;
    } catch (e) {
      console.error("Error al consultar tendencia de calidad:", err);
      return [];
    }
  }
};
export const fetchDashboardQualityTrend = getQualityTrend;
export const fetchQualityTrend = getQualityTrend;

// 5. Ranking de Proyectos
export const getProjectRanking = async (limit = 5) => {
  try {
    const params = typeof limit === "object" ? limit : { limit };
    const res = await axiosClient.get("/reportes/dashboard/ranking-proyectos", { params });
    return res.data;
  } catch (err) {
    console.error("Error al consultar ranking de proyectos:", err);
    return [];
  }
};
export const fetchDashboardProjectRanking = getProjectRanking;
export const fetchProjectRanking = getProjectRanking;

// 6. Ranking de Módulos
export const getModuleRanking = async (limit = 5) => {
  try {
    const params = typeof limit === "object" ? limit : { limit };
    const res = await axiosClient.get("/reportes/dashboard/ranking-modulos", { params });
    return res.data;
  } catch (err) {
    console.error("Error al consultar ranking de módulos:", err);
    return [];
  }
};
export const fetchDashboardModuleRanking = getModuleRanking;
export const fetchModuleRanking = getModuleRanking;

// 7. Hotspots de Fallas / Tests Inestables
export const getFailureHotspots = async (params) => {
  const p = formatParams(params);
  try {
    const res = await axiosClient.get("/reportes/dashboard/fallos-recurrentes", { params: p });
    return res.data;
  } catch (err) {
    try {
      const res = await axiosClient.get("/reportes/dashboard/hotspots-fallas", { params: p });
      return res.data;
    } catch (e) {
      console.error("Error al consultar hotspots de fallas:", err);
      return [];
    }
  }
};
export const fetchDashboardFailureHotspots = getFailureHotspots;
export const fetchFailureHotspots = getFailureHotspots;
export const getHotspots = getFailureHotspots;

// 8. Tendencia de Ejecución
export const getExecutionTrend = async (params) => {
  const p = formatParams(params);
  try {
    const res = await axiosClient.get("/reportes/dashboard/tendencia-ejecuciones", { params: p });
    return res.data;
  } catch (err) {
    try {
      const res = await axiosClient.get("/reportes/dashboard/tendencia-ejecucion", { params: p });
      return res.data;
    } catch (e) {
      console.error("Error al consultar tendencia de ejecución:", err);
      return [];
    }
  }
};
export const fetchExecutionTrend = getExecutionTrend;
export const fetchDashboardExecutionTrend = getExecutionTrend;

// 9. Flaky Tests
export const getFlakyTests = async (params) => {
  const p = formatParams(params);
  try {
    const res = await axiosClient.get("/reportes/dashboard/flaky-tests", { params: p });
    return res.data;
  } catch (err) {
    console.error("Error al consultar flaky tests:", err);
    return [];
  }
};
export const fetchFlakyTests = getFlakyTests;
export const fetchDashboardFlakyTests = getFlakyTests;

// 10. Últimas Ejecuciones
export const getLastExecutions = async (limit = 10) => {
  try {
    const params = typeof limit === "object" ? limit : { limit };
    const res = await axiosClient.get("/reportes/dashboard/ultimas-ejecuciones", { params });
    return res.data;
  } catch (err) {
    try {
      const params = typeof limit === "object" ? limit : { limit };
      const res = await axiosClient.get("/ejecuciones", { params });
      return res.data;
    } catch (e) {
      console.error("Error al consultar últimas ejecuciones:", err);
      return [];
    }
  }
};
export const fetchLastExecutions = getLastExecutions;
export const fetchDashboardLastExecutions = getLastExecutions;
export const getUltimasEjecuciones = getLastExecutions;

// 11. Métricas del Sistema & Stats
export const getSystemMetrics = async () => {
  try {
    const res = await axiosClient.get("/reportes/dashboard/sistema");
    return res.data;
  } catch (err) {
    return {};
  }
};
export const fetchSystemMetrics = getSystemMetrics;
export const fetchDashboardMetrics = getSystemMetrics;

// 12. Matriz de Calidad Institucional
export const getMatrizCalidad = async (params) => {
  const p = formatParams(params);
  try {
    const res = await axiosClient.get("/reportes/dashboard/matriz-calidad", { params: p });
    return res.data;
  } catch (err) {
    console.error("Error al consultar matriz de calidad:", err);
    return { kpis: {}, proyectos: [] };
  }
};
export const fetchMatrizCalidad = getMatrizCalidad;

// 13. Descargar Reporte PDF de Calidad Global
export const descargarReporteCalidadPdf = async (params) => {
  const p = formatParams(params);
  const res = await axiosClient.get("/reportes/dashboard/calidad-global-pdf", {
    params: p,
    responseType: "blob",
    headers: {
      Accept: "application/pdf"
    }
  });
  return res;
};

// 14. Actividad e interacción de usuarios en Administración
export const getUserActivityAnalytics = async (params) => {
  const p = formatParams(params);
  try {
    const res = await axiosClient.get("/reportes/dashboard/admin/actividad-usuarios", { params: p });
    return res.data;
  } catch (err) {
    console.error("Error al consultar analítica de actividad de usuarios:", err);
    return {
      kpis: {},
      tendencia_temporal: [],
      interaccion_entidades: [],
      distribucion_operaciones: [],
      ranking_usuarios: [],
      horas_distribucion: [],
      eventos_recientes: []
    };
  }
};
export const fetchUserActivityAnalytics = getUserActivityAnalytics;
export const getActividadUsuarios = getUserActivityAnalytics;

const reportesDashboardService = {
  getMatrizCalidad,
  fetchMatrizCalidad,
  descargarReporteCalidadPdf,
  getDashboardSummary,
  fetchDashboardSummary,
  getResumenDashboard,
  getAdminSummary,
  fetchAdminSummary,
  getDashboardAdminSummary,
  fetchDashboardAdminSummary,
  getLastAudits,
  fetchDashboardLastAudits,
  fetchLastAudits,
  getLastAuditsList,
  getUltimasAuditorias,
  getAuditoriaLogs,
  fetchAuditLogs,
  getQualityTrend,
  fetchDashboardQualityTrend,
  fetchQualityTrend,
  getProjectRanking,
  fetchDashboardProjectRanking,
  fetchProjectRanking,
  getModuleRanking,
  fetchDashboardModuleRanking,
  fetchModuleRanking,
  getFailureHotspots,
  fetchDashboardFailureHotspots,
  fetchFailureHotspots,
  getHotspots,
  getExecutionTrend,
  fetchExecutionTrend,
  fetchDashboardExecutionTrend,
  getFlakyTests,
  fetchFlakyTests,
  fetchDashboardFlakyTests,
  getLastExecutions,
  fetchLastExecutions,
  fetchDashboardLastExecutions,
  getUltimasEjecuciones,
  getSystemMetrics,
  fetchSystemMetrics,
  fetchDashboardMetrics,
  getUserActivityAnalytics,
  fetchUserActivityAnalytics,
  getActividadUsuarios
};

export default reportesDashboardService;
