// ============================================================
//  MAIN.JSX - THEME + REDUX + ROUTER PRINCIPAL
// ============================================================

import React, { createContext, useMemo, useState, useEffect } from "react";
import ReactDOM from "react-dom/client";

import { ThemeProvider } from "@mui/material/styles";
import { CssBaseline, useMediaQuery } from "@mui/material";
import { getTheme, DEFAULT_VISUAL_CONFIG } from "./theme/theme.js";

import { Provider, useDispatch, useSelector } from "react-redux";
import { store } from "./store/store";

import AppRouter from "./router/AppRouter";
import GlobalSpellcheckAssistant from "./components/common/GlobalSpellcheckAssistant";
import { PermissionProvider } from "./context/PermissionContext";
import { fetchCurrentUser } from "./store/authSlice";

// ------------------------------------------------------------
// INITIALIZER - Carga /auth/me apenas hay token
// ------------------------------------------------------------
function Initializer() {
  const dispatch = useDispatch();
  const token = useSelector((state) => state.auth.token);

  useEffect(() => {
    if (token) {
      dispatch(fetchCurrentUser());
    }
  }, [token, dispatch]);

  return null;
}

// ------------------------------------------------------------
// THEME MODE CONTEXT
// ------------------------------------------------------------
export const ThemeModeContext = createContext({
  mode: "light",
  setMode: () => {},
  toggleMode: () => {},
  visualConfig: DEFAULT_VISUAL_CONFIG,
  updateVisualConfig: () => {},
  resetVisualConfig: () => {},
});

// ------------------------------------------------------------
// THEME PROVIDER
// ------------------------------------------------------------
function AppThemeProvider({ children }) {
  const systemPrefersDark = useMediaQuery("(prefers-color-scheme: dark)");
  const storedMode = localStorage.getItem("themeMode");

  const [mode, setMode] = useState(
    storedMode || (systemPrefersDark ? "dark" : "light")
  );

  const [visualConfig, setVisualConfig] = useState(() => {
    try {
      const saved = localStorage.getItem("visualConfig");
      return saved ? JSON.parse(saved) : DEFAULT_VISUAL_CONFIG;
    } catch {
      return DEFAULT_VISUAL_CONFIG;
    }
  });

  useEffect(() => {
    localStorage.setItem("themeMode", mode);
  }, [mode]);

  // Aplicar zoom / escala global de la aplicación al iniciar y al cambiar
  useEffect(() => {
    const rawZoom = Number(visualConfig?.zoomPercent);
    const safeZoom = Number.isFinite(rawZoom) ? Math.max(70, Math.min(130, rawZoom)) : 100;
    document.documentElement.style.zoom = safeZoom === 100 ? "" : `${safeZoom}%`;
  }, [visualConfig?.zoomPercent]);

  // Cargar dinámicamente fuente de Google Fonts si el usuario eligió una tipografía personalizada
  useEffect(() => {
    const fontName = visualConfig?.customGoogleFont;
    if (!fontName) return;
    const id = `qa-gfont-${fontName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
    if (!document.getElementById(id)) {
      const link = document.createElement("link");
      link.id = id;
      link.rel = "stylesheet";
      link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(fontName).replace(/%20/g, "+")}:wght@400;500;600;700;800&display=swap`;
      document.head.appendChild(link);
    }
  }, [visualConfig?.customGoogleFont]);

  const toggleMode = () => {
    setMode((prev) => (prev === "light" ? "dark" : "light"));
  };

  const updateVisualConfig = (newSettings) => {
    setVisualConfig((prev) => {
      const updated = { ...prev, ...newSettings };
      localStorage.setItem("visualConfig", JSON.stringify(updated));
      return updated;
    });
  };

  const resetVisualConfig = () => {
    setVisualConfig(DEFAULT_VISUAL_CONFIG);
    localStorage.removeItem("visualConfig");
  };

  const theme = useMemo(() => getTheme(mode, visualConfig), [mode, visualConfig]);

  return (
    <ThemeModeContext.Provider value={{ mode, setMode, toggleMode, visualConfig, updateVisualConfig, resetVisualConfig }}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        {children}
      </ThemeProvider>
    </ThemeModeContext.Provider>
  );
}

// ------------------------------------------------------------
// RENDER PRINCIPAL
// ------------------------------------------------------------
ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <Provider store={store}>
      <AppThemeProvider>

        {/* Carga /auth/me apenas hay token */}
        <Initializer />

        {/* PermissionProvider envuelve SOLO lo que necesita permisos */}
        <PermissionProvider>
          <AppRouter />
        </PermissionProvider>

        {/* Asistente Global de Corrección Ortográfica en Español */}
        <GlobalSpellcheckAssistant />

      </AppThemeProvider>
    </Provider>
  </React.StrictMode>
);
