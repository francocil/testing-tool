import axiosClient from "./axiosClient";

export const auditoriaApi = {
  listar: (params) =>
    axiosClient.get("/auditoria", { params }),
  obtenerCatalogoAcciones: () =>
    axiosClient.get("/auditoria/catalogo-acciones"),
  guardarConfiguracionAcciones: (payload) =>
    axiosClient.put("/auditoria/catalogo-acciones", payload),
};
