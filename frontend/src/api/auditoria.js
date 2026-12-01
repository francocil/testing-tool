import axiosClient from "./axiosClient";

export const auditoriaApi = {
  listar: (params) =>
    axiosClient.get("/auditoria", { params }),
};
