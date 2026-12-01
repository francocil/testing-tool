// ============================================================
//  API CLIENT - USUARIO ↔ PROYECTO (ASIGNACIONES)
// ============================================================

import api from "./axiosClient";

// ------------------------------------------------------------
//  Obtener todas las asignaciones usuario-proyecto
// ------------------------------------------------------------
export const getAsignaciones = async () => {
  const res = await api.get("/usuarios-proyectos/");
  return res.data;
};

// ------------------------------------------------------------
//  Obtener asignaciones de un proyecto específico
// ------------------------------------------------------------
export const getAsignacionesPorProyecto = async (proyectoId) => {
  const res = await api.get(`/usuarios-proyectos/proyecto/${proyectoId}`);
  return res.data;
};

// ------------------------------------------------------------
//  Crear asignación usuario-proyecto
// ------------------------------------------------------------
export const asignarUsuarioAProyecto = async (payload) => {
  const res = await api.post("/usuarios-proyectos/", payload);
  return res.data;
};

// ------------------------------------------------------------
//  Quitar asignación usuario-proyecto
// ------------------------------------------------------------
export const quitarUsuarioDeProyecto = async (asignacionId) => {
  await api.delete(`/usuarios-proyectos/${asignacionId}`);
};
