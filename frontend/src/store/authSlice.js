// ============================================================
//  AUTH SLICE - SISTEMA DINÁMICO DE ROLES Y PERMISOS
// ============================================================

import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { getCurrentUser } from "../api/auth";

/**
 * Thunk: carga el usuario autenticado desde /auth/me
 * El backend devuelve el objeto usuario con sus roles y permisos efectivos.
 */
export const fetchCurrentUser = createAsyncThunk(
  "auth/fetchCurrentUser",
  async (_, { rejectWithValue }) => {
    try {
      const data = await getCurrentUser();
      return data; 
    } catch (error) {
      return rejectWithValue(error.response?.data || "Error al obtener usuario");
    }
  }
);

const initialState = {
  user: null,           // Objeto usuario completo (incluye .permisos y .roles)
  roles: [],            // Lista de nombres de roles en bruto (ej: ["TESTER"])
  token: localStorage.getItem("token") || null,
  refresh_token: localStorage.getItem("refresh_token") || null,
  isAuthenticated: !!localStorage.getItem("token"),
  status: "idle",       // idle | loading | succeeded | failed
  error: null,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    // --------------------------------------------------------
    // LOGIN EXITOSO
    // --------------------------------------------------------
    loginSuccess: (state, action) => {
      const { access_token, refresh_token, usuario } = action.payload || {};

      state.token = access_token || null;
      state.refresh_token = refresh_token || null;
      state.user = usuario || null;
      
      // Extraemos todos los nombres de roles dinámicamente
      state.roles = usuario?.roles?.map(r => r.nombre.toLowerCase()) || [];
      
      state.isAuthenticated = !!access_token;
      state.status = "succeeded";

      localStorage.setItem("token", access_token || "");
      if (refresh_token) {
        localStorage.setItem("refresh_token", refresh_token);
      }
    },

    // --------------------------------------------------------
    // LOGOUT
    // --------------------------------------------------------
    logout: (state) => {
      state.token = null;
      state.refresh_token = null;
      state.user = null;
      state.roles = [];
      state.isAuthenticated = false;
      state.status = "idle";
      state.error = null;

      localStorage.removeItem("token");
      localStorage.removeItem("refresh_token");
    },
  },

  extraReducers: (builder) => {
    builder
      .addCase(fetchCurrentUser.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })

      .addCase(fetchCurrentUser.fulfilled, (state, action) => {
        const usuario = action.payload || null;
        state.user = usuario;
        
        // Normalización dinámica: pasamos a minúsculas para consistencia en el front
        state.roles = usuario?.roles?.map(r => r.nombre.toLowerCase()) || [];
        
        state.status = "succeeded"; // 🔥 Cambiado de "idle" a "succeeded" para flujo correcto
        state.isAuthenticated = true;
        state.error = null;
      })

      .addCase(fetchCurrentUser.rejected, (state, action) => {
        state.status = "failed";
        state.user = null;
        state.roles = [];
        state.isAuthenticated = false;
        state.token = null;
        state.refresh_token = null;
        state.error = action.payload;

        localStorage.removeItem("token");
        localStorage.removeItem("refresh_token");
      });
  },
});

export const { loginSuccess, logout } = authSlice.actions;
export default authSlice.reducer;