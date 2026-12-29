import api from "./axiosClient";

export const crearEjecucion = async ({ caso_id, modo, usuario_id }) => {
  const res = await api.post("/ejecuciones/", {
    caso_id,
    modo,
    usuario_id,
  });
  return res.data;
};

export const getEjecucion = async (ejecucionId) => {
  const { data } = await api.get(`/ejecuciones/${ejecucionId}`);
  return data;
};

export const getEjecucionPasos = async (ejecucionId) => {
  const { data } = await api.get(
    `/ejecuciones-pasos/ejecucion/${ejecucionId}`
  );
  return data;
};

export const ejecutarEjecucion = async (ejecucionId) => {
  const { data } = await api.post(
    `/ejecuciones/${ejecucionId}/ejecutar`
  );
  return data;
};

export const ejecutarSiguientePaso = async (ejecucionId) => {
  const { data } = await api.post(
    `/ejecuciones/${ejecucionId}/siguiente-paso`
  );
  return data;
};

export const registrarPasoManual = async (
  ejecucionId,
  pasoId,
  estado,
  resultado
) => {
  const { data } = await api.post(
    `/ejecuciones/${ejecucionId}/pasos/${pasoId}/manual`,
    {
      estado: estado,
      resultado_texto: resultado,
    }
  );
  return data;
};

export const subirEvidenciaPaso = async (ejecucionPasoId, file) => {
  const formData = new FormData();
  formData.append("archivo", file);

  const { data } = await api.post(
    `/ejecuciones-pasos/${ejecucionPasoId}/evidencia`,
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    }
  );
  return data;
};

export const listarEvidenciasPaso = async (ejecucionPasoId) => {
  const { data } = await api.get(
    `/ejecuciones-pasos/${ejecucionPasoId}/evidencias`
  );
  return data;
};

export const eliminarEvidenciaPaso = async (ejecucionPasoId, evidenciaId) => {
  await api.delete(
    `/ejecuciones-pasos/${ejecucionPasoId}/evidencia/${evidenciaId}`
  );
};

export const resolverEjecucion = async (ejecucionId, { comentario, estado_resolucion = "resuelto_dev" }) => {
  const { data } = await api.post(`/ejecuciones/${ejecucionId}/resolver`, {
    comentario,
    estado_resolucion,
  });
  return data;
};

export const getTodasLasEjecuciones = async () => {
  const { data } = await api.get("/ejecuciones/");
  return data;
};

export const triggerWebhookCaso = async (casoId, payload = {}, apiKey = null) => {
  const headers = apiKey ? { "X-API-Key": apiKey } : {};
  const { data } = await api.post(`/ejecuciones/trigger/${casoId}`, payload, { headers });
  return data;
};

export const triggerWebhookModulo = async (moduloId, payload = {}, apiKey = null) => {
  const headers = apiKey ? { "X-API-Key": apiKey } : {};
  const { data } = await api.post(`/ejecuciones/trigger/modulo/${moduloId}`, payload, { headers });
  return data;
};

export const getComparadorRendimientoCaso = async (casoId, limit = 20) => {
  const { data } = await api.get(`/ejecuciones/caso/${casoId}/comparador-rendimiento`, {
    params: { limit },
  });
  return data;
};

export const getEnjambrePresets = async () => {
  const { data } = await api.get("/ejecuciones/enjambre/presets");
  return data;
};

export const ejecutarEnjambreBots = async (casoId, payload) => {
  const { data } = await api.post(`/ejecuciones/caso/${casoId}/enjambre`, payload, {
    timeout: 300000,
  });
  return data;
};

export const listarPerfilesBot = async (tipo = null) => {
  const { data } = await api.get("/ejecuciones/enjambre/perfiles", {
    params: tipo ? { tipo } : {},
  });
  return data;
};

export const crearPerfilBot = async (payload) => {
  const { data } = await api.post("/ejecuciones/enjambre/perfiles", payload);
  return data;
};

export const actualizarPerfilBot = async (perfilId, payload) => {
  const { data } = await api.put(`/ejecuciones/enjambre/perfiles/${perfilId}`, payload);
  return data;
};

export const eliminarPerfilBot = async (perfilId) => {
  const { data } = await api.delete(`/ejecuciones/enjambre/perfiles/${perfilId}`);
  return data;
};

export const actualizarLimitesBot = async (payload) => {
  const { data } = await api.put("/ejecuciones/enjambre/limites", payload);
  return data;
};

export const listarEscenariosBot = async (casoId) => {
  const { data } = await api.get(`/ejecuciones/caso/${casoId}/enjambre/escenarios`);
  return data;
};

export const guardarEscenarioBot = async (casoId, payload) => {
  const { data } = await api.post(`/ejecuciones/caso/${casoId}/enjambre/escenarios`, payload);
  return data;
};

export const eliminarEscenarioBot = async (escenarioId) => {
  const { data } = await api.delete(`/ejecuciones/enjambre/escenarios/${escenarioId}`);
  return data;
};
