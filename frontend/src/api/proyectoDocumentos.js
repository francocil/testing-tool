// ============================================================
// API - DOCUMENTOS DE PROYECTO (VERSIÓN FINAL DEFINITIVA)
// ============================================================

import api from "./axiosClient";

// -----------------------------
// Listar documentos
// -----------------------------
export const getProyectoDocumentos = async () => {
  const { data } = await api.get("/proyecto-documentos/");
  return data;
};

// -----------------------------
// Subir documento (CORRECTO)
// -----------------------------
export const uploadProyectoDocumento = async (proyectoId, file, descripcion = "") => {
  const formData = new FormData();
  formData.append("proyecto_id", proyectoId);
  formData.append("archivo", file);          // 🔥 NOMBRE EXACTO
  formData.append("descripcion", descripcion);

  const { data } = await api.post("/proyecto-documentos/", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

  return data;
};

// -----------------------------
// Eliminar documento
// -----------------------------
export const deleteProyectoDocumento = async (id) => {
  await api.delete(`/proyecto-documentos/${id}`);
};

// -----------------------------
// Descargar documento
// -----------------------------
export const downloadProyectoDocumento = async (id) => {
  const response = await api.get(`/proyecto-documentos/${id}`, {
    responseType: "blob",
  });

  const blob = response.data;
  const fileURL = URL.createObjectURL(blob);

  let filename = "archivo";

  const disposition = response.headers["content-disposition"];
  if (disposition) {
    const match = disposition.match(/filename="?([^"]+)"?/);
    if (match && match[1]) filename = match[1];
  }

  const mime = blob.type;

  if (mime.includes("pdf") || mime.includes("image/")) {
    window.open(fileURL, "_blank");
    return;
  }

  const link = document.createElement("a");
  link.href = fileURL;
  link.download = filename;
  link.click();
};
