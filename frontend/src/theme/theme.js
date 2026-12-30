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

// ============================================================
// UTILIDADES DE CONTRASTE WCAG 2.1 (MODO CLARO Y MODO OSCURO)
// ============================================================
const parseHexRgb = (hex) => {
  if (typeof hex !== "string") return null;
  let clean = hex.trim().replace(/^#/, "");
  if (clean.length === 3) {
    clean = clean.split("").map((c) => c + c).join("");
  }
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
};

const rgbToHex = ({ r, g, b }) => {
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    "#" +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, "0"))
      .join("")
      .toUpperCase()
  );
};

export const getRelativeLuminance = (hex) => {
  const rgb = parseHexRgb(hex);
  if (!rgb) return 0;
  const toLinear = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(rgb.r) + 0.7152 * toLinear(rgb.g) + 0.0722 * toLinear(rgb.b);
};

export const getContrastRatio = (hex1, hex2) => {
  const l1 = getRelativeLuminance(hex1);
  const l2 = getRelativeLuminance(hex2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
};

export const isLightHex = (hex) => getRelativeLuminance(hex) > 0.42;

export const getBestTextColor = (bgHex, lightFallback = "#FFFFFF", darkFallback = "#111827") => {
  const cLight = getContrastRatio(lightFallback, bgHex);
  const cDark = getContrastRatio(darkFallback, bgHex);
  return cLight >= cDark ? lightFallback : darkFallback;
};

/**
 * Ajusta progresivamente un color (aclarándolo sobre fondo oscuro u oscureciéndolo sobre fondo claro)
 * hasta alcanzar el ratio mínimo WCAG solicitado (por defecto 4.5:1 AA).
 */
export const ensureWcagContrast = (fgHex, bgHex, minRatio = 4.5) => {
  const fg = parseHexRgb(fgHex);
  const bg = parseHexRgb(bgHex);
  if (!fg || !bg) return fgHex;
  if (getContrastRatio(fgHex, bgHex) >= minRatio) return fgHex;

  const bgIsDark = getRelativeLuminance(bgHex) < 0.42;
  const target = bgIsDark ? { r: 255, g: 255, b: 255 } : { r: 10, g: 10, b: 10 };

  for (let step = 1; step <= 20; step++) {
    const t = step / 20;
    const candidate = rgbToHex({
      r: fg.r + (target.r - fg.r) * t,
      g: fg.g + (target.g - fg.g) * t,
      b: fg.b + (target.b - fg.b) * t,
    });
    if (getContrastRatio(candidate, bgHex) >= minRatio) {
      return candidate;
    }
  }
  return bgIsDark ? "#FFFFFF" : "#111827";
};

export const DEFAULT_VISUAL_CONFIG = {
  primaryColorLight: "#005CA2",
  secondaryColorLight: "#FEC800",
  lightBackground: "#F5F7FA",
  lightPaper: "#FFFFFF",
  lightSidebar: "#FFFFFF",
  primaryColorDark: "#84CFED",
  secondaryColorDark: "#FEC800",
  secondaryColor: "#FEC800",
  darkBackground: "#0A0A0A",
  darkPaper: "#121212",
  darkSidebar: "#0A0A0A",
  fontFamily: "Roboto, sans-serif",
  borderRadius: 8,
  zoomPercent: 100,
};

export const getTheme = (mode = systemMode, customConfig = {}) => {
  const cfg = { ...DEFAULT_VISUAL_CONFIG, ...customConfig };
  const primaryMain =
    mode === "dark"
      ? cfg.primaryColorDark || colors.celeste
      : cfg.primaryColorLight || colors.azul;
  const secondaryMain =
    mode === "dark"
      ? cfg.secondaryColorDark || cfg.secondaryColor || colors.amarillo
      : cfg.secondaryColorLight || cfg.secondaryColor || colors.amarillo;
  const bgDefault =
    mode === "light"
      ? cfg.lightBackground || "#F5F7FA"
      : cfg.darkBackground || "#0A0A0A";
  const bgPaper =
    mode === "light"
      ? cfg.lightPaper || "#FFFFFF"
      : cfg.darkPaper || "#121212";
  const sidebarBg = mode === "light" ? "#FFFFFF" : "#0A0A0A";
  const bRadius = Number(cfg.borderRadius) || 8;
  const fontFam = cfg.fontFamily || "Roboto, sans-serif";

  // Contraste automático WCAG para Modo Claro y Modo Oscuro
  const bgIsDark = !isLightHex(bgDefault);
  const paperIsDark = !isLightHex(bgPaper);
  const primaryContrastText = getBestTextColor(primaryMain, "#FFFFFF", "#0A0A0A");
  const secondaryContrastText = getBestTextColor(secondaryMain, "#FFFFFF", "#0A0A0A");
  const textPrimary = bgIsDark ? "#FFFFFF" : "#1A1A1A";
  const textSecondary = bgIsDark ? "#D0E8F2" : "#4A4A4A";
  const accessiblePrimary = ensureWcagContrast(primaryMain, bgDefault, 4.5);
  const accessibleSecondary = ensureWcagContrast(secondaryMain, bgDefault, 4.5);
  const sidebarText = ensureWcagContrast(primaryMain, sidebarBg, 4.5);
  const sidebarActiveText = sidebarText;

  return createTheme({
    palette: {
      mode,
      primary: {
        main: primaryMain,
        light: cfg.primaryColorDark || colors.celeste,
        dark: cfg.primaryColorLight || colors.azul,
        contrastText: primaryContrastText,
      },
      secondary: {
        main: secondaryMain,
        contrastText: secondaryContrastText,
      },
      background: {
        default: bgDefault,
        paper: bgPaper,
      },
      text: {
        primary: textPrimary,
        secondary: textSecondary,
      },
      success: { main: "#2E7D32" },
      error: { main: "#D32F2F" },
      warning: { main: "#ED6C02" },
      info: { main: accessiblePrimary },
      custom: {
        sidebarBg,
        sidebarText,
        sidebarActiveText,
        accessiblePrimary,
        accessibleSecondary,
      },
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
            color: sidebarText,
            borderBottom: mode === "dark" ? "1px solid rgba(255,255,255,0.08)" : "1px solid rgba(0,0,0,0.08)",
          },
        },
      },
      MuiInputLabel: {
        styleOverrides: {
          root: {
            color: paperIsDark ? "rgba(255, 255, 255, 0.72)" : "rgba(0, 0, 0, 0.62)",
            "&.Mui-focused": {
              color: accessiblePrimary,
            },
          },
        },
      },
      MuiFormLabel: {
        styleOverrides: {
          root: {
            color: paperIsDark ? "rgba(255, 255, 255, 0.72)" : "rgba(0, 0, 0, 0.62)",
            "&.Mui-focused": {
              color: accessiblePrimary,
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
              borderColor: paperIsDark ? "rgba(255, 255, 255, 0.24)" : "rgba(0, 0, 0, 0.23)",
            },
            "&:hover .MuiOutlinedInput-notchedOutline": {
              borderColor: accessiblePrimary,
            },
            "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
              borderColor: accessiblePrimary,
            },
          },
        },
      },
    },
  });
};
