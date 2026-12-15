// Obtener el usuario autenticado.
// Usa el token automáticamente porque axiosClient ya lo agrega en headers.
import axiosClient from "./axiosClient";

export const loginRequest = async (email, password) => {
  const response = await axiosClient.post("/auth/login", {
    email,
    password,
  });

  return response.data;
};

export const getCurrentUser = async () => {
  const response = await axiosClient.get("/auth/me");
  return response.data;
};

// ============================================================
// RECUPERACIÓN DE CONTRASEÑA
// ============================================================

// 1) Solicitar recuperación
export const forgotPasswordRequest = async (email) => {
  const response = await axiosClient.post("/auth/forgot-password", {
    email,
  });

  return response.data;
};

// 2) Restablecer contraseña
export const resetPasswordRequest = async (token, password) => {
  const response = await axiosClient.post("/auth/reset-password", {
    token,
    password,
  });

  return response.data;
};

// 3) Cambiar contraseña estando autenticado (desde tarjeta de perfil)
export const changePasswordRequest = async (current_password, new_password) => {
  const response = await axiosClient.post("/auth/change-password", {
    current_password,
    new_password,
  });

  return response.data;
};
