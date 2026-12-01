// cod: frontend\src\theme\theme.js
// ============================================================
//  THEME INSTITUCIONAL - GOBIERNO DE TUCUMÁN (ADAPTATIVO)
// ============================================================

import { createTheme } from "@mui/material/styles";

export const systemMode =
  typeof window !== "undefined" &&
  window.matchMedia &&
  window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";

export const colors = {
  azul: "#005CA2",     // Azul institucional (Modo Claro)
  celeste: "#84CFED",  // Celeste institucional (Modo Oscuro / Alto contraste)
  blanco: "#FFFFFF",   // Blanco
  amarillo: "#FEC800", // Amarillo institucional (Destacados)
};

export const DEFAULT_VISUAL_CONFIG = {
  primaryColorLight: "#005CA2",
  primaryColorDark: "#84CFED",
  secondaryColor: "#FEC800",
  darkBackground: "#0A0A0A",
  darkPaper: "#121212",
  fontFamily: "Roboto, sans-serif",
  borderRadius: 8,
};

export const getTheme = (mode = systemMode, customConfig = {}) => {
  const cfg = { ...DEFAULT_VISUAL_CONFIG, ...customConfig };
  const primaryMain = mode === "dark" ? (cfg.primaryColorDark || colors.celeste) : (cfg.primaryColorLight || colors.azul);
  const secondaryMain = cfg.secondaryColor || colors.amarillo;
  const bgDefault = mode === "light" ? "#FFFFFF" : (cfg.darkBackground || "#0A0A0A");
  const bgPaper = mode === "light" ? "#FFFFFF" : (cfg.darkPaper || "#121212");
  const bRadius = Number(cfg.borderRadius) || 8;
  const fontFam = cfg.fontFamily || "Roboto, sans-serif";

  return createTheme({
    palette: {
      mode,
      primary: {
        main: primaryMain,
        light: cfg.primaryColorDark || colors.celeste,
        dark: cfg.primaryColorLight || colors.azul,
        contrastText: mode === "dark" ? "#000000" : colors.blanco,
      },
      secondary: {
        main: secondaryMain,
        contrastText: "#000000",
      },
      background: {
        default: bgDefault,
        paper: bgPaper,
      },
      text: {
        primary: mode === "light" ? "#1A1A1A" : "#FFFFFF",
        secondary: mode === "light" ? "#4A4A4A" : "#D0E8F2",
      },
      success: { main: "#2E7D32" },
      error: { main: "#D32F2F" },
      warning: { main: "#ED6C02" },
      info: { main: primaryMain },
    },
    typography: {
      fontFamily: fontFam,
      h1: { fontWeight: 700 },
      h2: { fontWeight: 700 },
      h3: { fontWeight: 700 },
      h4: { fontWeight: 600 },
      h5: { fontWeight: 600 },
      h6: { fontWeight: 500 },
      body1: { fontSize: "1rem" },
      body2: { fontSize: "0.9rem" },
    },
    components: {
      MuiButton: {
        styleOverrides: {
          root: {
            borderRadius: Math.max(4, bRadius - 2),
            textTransform: "none",
            fontWeight: 600,
            paddingLeft: 16,
            paddingRight: 16,
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: {
            borderRadius: bRadius,
            transition: "background-color 0.3s ease, border-color 0.3s ease",
          },
        },
      },
      MuiAppBar: {
        styleOverrides: {
          root: {
            backgroundColor: mode === "light" ? "#FFFFFF" : "#0F0F0F",
            color: mode === "light" ? primaryMain : cfg.primaryColorDark,
            borderBottom: "1px solid rgba(0,0,0,0.1)",
          },
        },
      },
      MuiInputLabel: {
        styleOverrides: {
          root: {
            color: mode === "dark" ? "rgba(255, 255, 255, 0.7)" : "rgba(0, 0, 0, 0.6)",
            "&.Mui-focused": {
              color: primaryMain,
            },
          },
        },
      },
      MuiFormLabel: {
        styleOverrides: {
          root: {
            color: mode === "dark" ? "rgba(255, 255, 255, 0.7)" : "rgba(0, 0, 0, 0.6)",
            "&.Mui-focused": {
              color: primaryMain,
            },
          },
        },
      },
      MuiInputBase: {
        defaultProps: {
          inputProps: {
            spellCheck: true,
            lang: "es",
          },
        },
      },
      MuiTextField: {
        defaultProps: {
          inputProps: {
            spellCheck: true,
            lang: "es",
          },
        },
      },
      MuiInput: {
        defaultProps: {
          inputProps: {
            spellCheck: true,
            lang: "es",
          },
        },
      },
      MuiFilledInput: {
        defaultProps: {
          inputProps: {
            spellCheck: true,
            lang: "es",
          },
        },
      },
      MuiOutlinedInput: {
        defaultProps: {
          inputProps: {
            spellCheck: true,
            lang: "es",
          },
        },
        styleOverrides: {
          root: {
            borderRadius: bRadius,
            "& .MuiOutlinedInput-notchedOutline": {
              borderColor: mode === "dark" ? "rgba(255, 255, 255, 0.23)" : "rgba(0, 0, 0, 0.23)",
            },
            "&:hover .MuiOutlinedInput-notchedOutline": {
              borderColor: primaryMain,
            },
            "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
              borderColor: primaryMain,
            },
          },
        },
      },
    },
  });
};
