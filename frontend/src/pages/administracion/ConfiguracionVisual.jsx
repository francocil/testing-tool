// ============================================================
//  CONFIGURACIÓN VISUAL Y SISTEMA DE DISEÑO (PRO ULTRA)
//  ✔ Personalización dinámica de colores, tipografías y bordes
//  ✔ Sincronización en tiempo real con ThemeProvider de MUI
//  ✔ Visualizador interactivo de la Regla 60-30-10
//  ✔ Banco de pruebas en vivo de componentes (Buttons, Chips, Inputs)
//  ✔ Modal de Ayuda Contextual con gráficos y composición de diseño
// ============================================================

import React, { useContext, useEffect, useState } from "react";
import {
  Box,
  Typography,
  Paper,
  Stack,
  Button,
  IconButton,
  Grid,
  Tabs,
  Tab,
  TextField,
  Chip,
  Divider,
  Alert,
  Tooltip,
  useTheme,
  Breadcrumbs,
  Link,
  Card,
  CardContent,
  CardActionArea,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Slider,
  Switch,
  FormControlLabel,
} from "@mui/material";

import PaletteIcon from "@mui/icons-material/Palette";
import ColorLensIcon from "@mui/icons-material/ColorLens";
import TextFieldsIcon from "@mui/icons-material/TextFields";
import ContrastIcon from "@mui/icons-material/Contrast";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import LightModeIcon from "@mui/icons-material/LightMode";
import DarkModeIcon from "@mui/icons-material/DarkMode";
import SettingsBrightnessIcon from "@mui/icons-material/SettingsBrightness";
import TuneIcon from "@mui/icons-material/Tune";
import ScienceIcon from "@mui/icons-material/Science";
import CheckIcon from "@mui/icons-material/Check";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import RadioButtonUncheckedIcon from "@mui/icons-material/RadioButtonUnchecked";
import ZoomInIcon from "@mui/icons-material/ZoomIn";

import { ThemeModeContext } from "../../main";
import {
  DEFAULT_VISUAL_CONFIG,
  colors as defaultColors,
  getContrastRatio,
  ensureWcagContrast,
} from "../../theme/theme";
import HelpGuideModal from "../../components/HelpGuideModal";

// ============================================================
// PRESETS TEMÁTICOS PREDEFINIDOS
// ============================================================
const PALETTE_PRESETS = [
  {
    id: "tucuman",
    name: "Gobierno de Tucumán (Oficial)",
    desc: "Identidad visual institucional de la provincia.",
    primaryLight: "#005CA2",
    secondaryLight: "#FEC800",
    lightBackground: "#F5F7FA",
    lightSidebar: "#FFFFFF",
    primaryDark: "#84CFED",
    secondaryDark: "#FEC800",
    secondary: "#FEC800",
    darkBackground: "#0A0A0A",
    darkSidebar: "#0A0A0A",
    darkPaper: "#121212",
  },
  {
    id: "oceanic",
    name: "Deep Oceanic",
    desc: "Tonos cobalto y cyan neón de alta concentración.",
    primaryLight: "#004b87",
    secondaryLight: "#f6c343",
    lightBackground: "#EEF5FB",
    lightSidebar: "#E3EFFA",
    primaryDark: "#00d2ff",
    secondaryDark: "#f6c343",
    secondary: "#f6c343",
    darkBackground: "#051329",
    darkSidebar: "#071B36",
    darkPaper: "#091f3d",
  },
  {
    id: "emerald",
    name: "Cyber Emerald QA",
    desc: "Verdes esmeralda y menta para ambientes de testing seguro.",
    primaryLight: "#00796B",
    secondaryLight: "#FFB300",
    lightBackground: "#EDF7F5",
    lightSidebar: "#E0F2EE",
    primaryDark: "#80CBC4",
    secondaryDark: "#FFB300",
    secondary: "#FFB300",
    darkBackground: "#061a14",
    darkSidebar: "#0A241C",
    darkPaper: "#0e2920",
  },
  {
    id: "indigo",
    name: "Modern Indigo",
    desc: "Estética contemporánea con índigo y acentos magenta.",
    primaryLight: "#3F51B5",
    secondaryLight: "#FF4081",
    lightBackground: "#F2F3FA",
    lightSidebar: "#E8EAF6",
    primaryDark: "#9FA8DA",
    secondaryDark: "#FF4081",
    secondary: "#FF4081",
    darkBackground: "#0e111a",
    darkSidebar: "#141826",
    darkPaper: "#171c2b",
  },
  {
    id: "slate",
    name: "Minimal Slate",
    desc: "Paleta neutra ejecutiva con acentos ámbar cálidos.",
    primaryLight: "#2C3E50",
    secondaryLight: "#E67E22",
    lightBackground: "#F4F6F7",
    lightSidebar: "#EAEDED",
    primaryDark: "#BDC3C7",
    secondaryDark: "#E67E22",
    secondary: "#E67E22",
    darkBackground: "#121212",
    darkSidebar: "#181818",
    darkPaper: "#1c1c1c",
  },
];

// ============================================================
// FAMILIAS TIPOGRÁFICAS
// ============================================================
const FONT_OPTIONS = [
  { id: "Roboto, sans-serif", name: "Roboto", desc: "Oficial Google / Material Design estándar" },
  { id: "Inter, sans-serif", name: "Inter", desc: "Geometría moderna optimizada para dashboards" },
  { id: "'Segoe UI', sans-serif", name: "Segoe UI", desc: "Tipografía limpia del ecosistema Windows / Azure" },
  { id: "'Open Sans', sans-serif", name: "Open Sans", desc: "Trazos neutros y excelente legibilidad" },
  { id: "'Poppins', sans-serif", name: "Poppins", desc: "Estilo contemporáneo con personalidad geométrica" },
];

// ============================================================
// DATOS DEL MODAL DE AYUDA CONTEXTUAL (LOS 4 PILARES)
// ============================================================
const AYUDA_VISUAL = {
  significado: (
    <Box sx={{ typography: "body2", lineHeight: 1.7 }}>
      El <strong>Sistema de Diseño y Composición Visual</strong> de la plataforma define la armonía entre la identidad gubernamental de Tucumán y la ergonomía de trabajo para equipos de QA. Se fundamenta en:
      <ul>
        <li><strong>Arquitectura Adaptativa Claro/Oscuro:</strong> Modos lumínicos optimizados para distintas condiciones de luz y reducción de fatiga ocular en jornadas extensas de testing.</li>
        <li><strong>Glassmorphism Pro:</strong> Capas traslúcidas con desenfoque de fondo (<code>backdrop-filter: blur</code>) que otorgan profundidad estética sin obstaculizar la visualización de datos.</li>
        <li><strong>Regla de Oro 60-30-10:</strong> Principio cromático que asegura que el 60% del espacio sea neutro (base/fondo), el 30% estructural (superficies y textos) y el 10% de acento focal (acciones y estados críticos).</li>
        <li><strong>Estándar WCAG AA/AAA:</strong> Ratios de contraste calculados para máxima accesibilidad y legibilidad tanto en texto general como en payloads monoespaciados de APIs.</li>
      </ul>
    </Box>
  ),
  uso: [
    "1. SELECCIÓN DE MODO: Elige entre Modo Claro (alto contraste diurno), Modo Oscuro (reposo visual) o Sincronizado con el Sistema Operativo.",
    "2. PRESETS TEMÁTICOS: Haz clic en cualquiera de las tarjetas temáticas para cargar una combinación cromática al instante. La tarjeta activa se identifica con un check circular y borde resaltado.",
    "3. AFINACIÓN DE COLOR Y PALETAS PERSONALIZADAS: Modifica libremente los códigos HEX de los colores Primario (Claro/Oscuro), Secundario y Fondo Oscuro, y presiona 'Guardar como Paleta' para sumarla como una nueva tarjeta reutilizable (puedes eliminar tus paletas personalizadas cuando quieras).",
    "4. FAMILIA, CURVATURA Y ZOOM INICIAL: Escoge la fuente tipográfica deseada, el radio de curvatura de bordes (4px a 16px) y el porcentaje de Zoom / Escala inicial (75% a 125%) con la barra deslizable para que la aplicación arranque con el tamaño ideal para tu pantalla.",
    "5. INSPECCIÓN Y BANCO DE PRUEBAS: Revisa el visualizador del balance 60-30-10 y comprueba en vivo los botones, chips PASS/FAIL e inputs reactivos.",
    "6. RESTABLECIMIENTO: En cualquier momento puedes pulsar 'Restablecer Valores Institucionales' para volver a la configuración nativa del Gobierno de Tucumán."
  ],
  donde: [
    "Sidebar y Menú de Navegación: Efecto de cristal translúcido, bordes de separación e indicadores luminosos del módulo activo.",
    "Header Superior Institucional: Fondo difuminado blur(12px), avatar de usuario y botones de control de sesión.",
    "Grillas y Tablas de Proyectos / Casos / Módulos: Filas alternadas, estados de hover y chips de clasificación.",
    "Consola de APIs y Ejecución: Colorimetría técnica para payloads JSON, headers HTTP y badges de assertions.",
    "Formularios y Modales: Bordes con foco activo en el color primario seleccionado y tipografía jerárquica unificada."
  ],
  ejemplos: [
    {
      titulo: "Regla 60-30-10: Modo Claro",
      categoria: "MODO CLARO",
      desc: "Distribución de superficies luminosas, textos legibles y foco institucional",
      valor: `[████████████ 60% Dominante ][██████ 30% Secundario ][██ 10% Acento]
• 60% Base / Fondo:   #FFFFFF (Lienzo blanco base neutro limpio)
• 30% Estructural:    #1A1A1A / #4A4A4A (Textos) y rgba(255,255,255,0.55) (Cards Glass)
• 10% Acento Focal:   #005CA2 (Azul Institucional), #84CFED (Hover) y Semánticos`
    },
    {
      titulo: "Regla 60-30-10: Modo Oscuro",
      categoria: "MODO OSCURO",
      desc: "Optimización para entornos nocturnos y reducción de fatiga ocular",
      valor: `[████████████ 60% Dominante ][██████ 30% Secundario ][██ 10% Acento]
• 60% Base / Fondo:   #0A0A0A (Negro carbón profundo / bajo consumo OLED)
• 30% Estructural:    #121212 (Superficies elevadas), #FFFFFF / #D0E8F2 (Textos legibles)
• 10% Acento Focal:   #84CFED (Celeste alto contraste), #FEC800 (Amarillo activo) y Semánticos`
    },
    {
      titulo: "Tabla Técnica de Tokens Cromáticos Institucionales",
      categoria: "PALETA OFICIAL",
      desc: "Identidad oficial del Gobierno de Tucumán y valores funcionales",
      valor: `• Azul Institucional:    #005CA2  (Primario en modo claro / acción estándar)
• Celeste Institucional: #84CFED  (Primario en modo oscuro / alto contraste)
• Amarillo Destacados:   #FEC800  (Acentos activos en navegación / badges)
• Éxito (PASS):          #2E7D32  (Aprobación de pruebas y asserts)
• Error (FAIL):          #D32F2F  (Fallos críticos y errores de validación)
• Advertencia:           #ED6C02  (Resolución manual pendiente y pausas)`
    },
    {
      titulo: "Jerarquía Tipográfica y Consolas de Código",
      categoria: "TIPOGRAFÍA",
      desc: "Escala estándar y familias utilizadas",
      valor: `• Familia UI:           Roboto, system-ui, 'Segoe UI', sans-serif
• Títulos H1-H3:        font-weight: 700 (Bold)
• Encabezados H4-H5:    font-weight: 600 (Semi-bold)
• Cuerpo Body 1 / 2:    1rem (16px) / 0.9rem (14.4px) - weight: 400
• Consola / Payloads:   ui-monospace, Consolas, monospace (weight: 400/600)`
    }
  ]
};

const CUSTOM_PALETTES_STORAGE_KEY = "qa_custom_visual_palettes_v1";
const PRESET_OVERRIDES_STORAGE_KEY = "qa_preset_overrides_v1";
const CUSTOM_FONTS_STORAGE_KEY = "qa_custom_visual_fonts_v1";

const loadCustomPalettes = () => {
  try {
    const raw = localStorage.getItem(CUSTOM_PALETTES_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const loadPresetOverrides = () => {
  try {
    const raw = localStorage.getItem(PRESET_OVERRIDES_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
};

const loadCustomFonts = () => {
  try {
    const raw = localStorage.getItem(CUSTOM_FONTS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const ensureGoogleFontLoaded = (fontName) => {
  if (!fontName || typeof document === "undefined") return;
  const cleanName = fontName.trim();
  if (!cleanName) return;
  const id = `qa-gfont-${cleanName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  if (!document.getElementById(id)) {
    const link = document.createElement("link");
    link.id = id;
    link.rel = "stylesheet";
    link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(cleanName).replace(/%20/g, "+")}:wght@400;500;600;700;800&display=swap`;
    document.head.appendChild(link);
  }
};

const BALANCE_PRESETS = [
  { label: "60 / 30 / 10 (Clásico)", base: 60, structure: 30, accent: 10 },
  { label: "70 / 20 / 10 (Minimalista)", base: 70, structure: 20, accent: 10 },
  { label: "50 / 35 / 15 (Alto Impacto)", base: 50, structure: 35, accent: 15 },
  { label: "55 / 30 / 15 (Dashboard)", base: 55, structure: 30, accent: 15 },
];

export default function ConfiguracionVisual() {
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";

  const { mode, setMode, toggleMode, visualConfig, updateVisualConfig, resetVisualConfig } =
    useContext(ThemeModeContext);

  const [activeTab, setActiveTab] = useState(0);
  const [helpOpen, setHelpOpen] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [customPalettes, setCustomPalettes] = useState(() => loadCustomPalettes());
  const [presetOverrides, setPresetOverrides] = useState(() => loadPresetOverrides());
  const [customFonts, setCustomFonts] = useState(() => loadCustomFonts());
  const [openSavePalette, setOpenSavePalette] = useState(false);
  const [editingPaletteId, setEditingPaletteId] = useState(null);
  const [paletteDialogMode, setPaletteDialogMode] = useState(isDark ? "dark" : "light");
  const [newPaletteForm, setNewPaletteForm] = useState({
    name: "",
    desc: "",
    primaryLight: defaultColors.azul,
    secondaryLight: defaultColors.amarillo,
    lightBackground: "#F5F7FA",
    lightSidebar: "#FFFFFF",
    primaryDark: defaultColors.celeste,
    secondaryDark: defaultColors.amarillo,
    darkBackground: "#0A0A0A",
    darkSidebar: "#0A0A0A",
  });
  const [paletteError, setPaletteError] = useState("");

  // Modal para agregar tipografía personalizada
  const [openAddFont, setOpenAddFont] = useState(false);
  const [newFontForm, setNewFontForm] = useState({
    name: "",
    desc: "",
    useGoogleFonts: true,
  });
  const [fontError, setFontError] = useState("");

  const allFonts = [...FONT_OPTIONS, ...customFonts];

  // Cargar hojas de Google Fonts para las tipografías personalizadas guardadas
  useEffect(() => {
    customFonts.forEach((f) => {
      if (f.useGoogleFonts) {
        ensureGoogleFontLoaded(f.name);
      }
    });
  }, [customFonts]);

  // Porcentajes dinámicos de la Regla de Balance (siempre suman 100%)
  const balanceBase = Number.isFinite(Number(visualConfig.balanceBase)) ? Number(visualConfig.balanceBase) : 60;
  const balanceStructure = Number.isFinite(Number(visualConfig.balanceStructure)) ? Number(visualConfig.balanceStructure) : 30;
  const balanceAccent = Number.isFinite(Number(visualConfig.balanceAccent)) ? Number(visualConfig.balanceAccent) : 10;

  const handleUpdateBalance = (field, rawValue) => {
    const val = Math.round(Number(rawValue));
    let nextBase = balanceBase;
    let nextStructure = balanceStructure;
    let nextAccent = balanceAccent;

    if (field === "base") {
      nextBase = Math.max(30, Math.min(80, val));
      const remaining = 100 - nextBase;
      nextAccent = Math.max(5, Math.min(remaining - 10, nextAccent));
      nextStructure = remaining - nextAccent;
    } else if (field === "structure") {
      nextStructure = Math.max(10, Math.min(55, val));
      const remaining = 100 - nextStructure;
      nextAccent = Math.max(5, Math.min(remaining - 30, nextAccent));
      nextBase = remaining - nextAccent;
    } else if (field === "accent") {
      nextAccent = Math.max(5, Math.min(30, val));
      const remaining = 100 - nextAccent;
      nextStructure = Math.max(10, Math.min(remaining - 30, nextStructure));
      nextBase = remaining - nextStructure;
    }

    updateVisualConfig({
      balanceBase: nextBase,
      balanceStructure: nextStructure,
      balanceAccent: nextAccent,
    });
  };

  const handleApplyBalancePreset = (preset) => {
    updateVisualConfig({
      balanceBase: preset.base,
      balanceStructure: preset.structure,
      balanceAccent: preset.accent,
    });
    notifyChange(`Se aplicó el balance ${preset.base}-${preset.structure}-${preset.accent}.`);
  };

  const handleOpenAddFont = () => {
    setNewFontForm({ name: "", desc: "", useGoogleFonts: true });
    setFontError("");
    setOpenAddFont(true);
  };

  const handleSaveCustomFont = () => {
    const name = (newFontForm.name || "").trim();
    if (!name) {
      setFontError("Ingresá el nombre de la tipografía (ej: Montserrat, Lato, JetBrains Mono).");
      return;
    }
    if (allFonts.some((f) => f.name.toLowerCase() === name.toLowerCase())) {
      setFontError("Esa tipografía ya existe en el listado.");
      return;
    }

    const cssFamily = name.includes(" ") ? `'${name}', sans-serif` : `${name}, sans-serif`;
    const newFont = {
      id: cssFamily,
      name,
      desc: (newFontForm.desc || "").trim() || (newFontForm.useGoogleFonts ? "Tipografía personalizada cargada desde Google Fonts." : "Tipografía local del sistema."),
      useGoogleFonts: Boolean(newFontForm.useGoogleFonts),
      isCustom: true,
    };

    if (newFont.useGoogleFonts) {
      ensureGoogleFontLoaded(name);
    }

    const updatedFonts = [...customFonts, newFont];
    setCustomFonts(updatedFonts);
    try {
      localStorage.setItem(CUSTOM_FONTS_STORAGE_KEY, JSON.stringify(updatedFonts));
    } catch (e) {
      console.error("Error guardando tipografías personalizadas:", e);
    }

    updateVisualConfig({
      fontFamily: newFont.id,
      customGoogleFont: newFont.useGoogleFonts ? name : null,
    });
    setOpenAddFont(false);
    notifyChange(`Se agregó y aplicó la tipografía "${name}".`);
  };

  const handleDeleteCustomFont = (e, font) => {
    e.stopPropagation();
    if (!window.confirm(`¿Seguro que deseas eliminar la tipografía "${font.name}"?`)) return;
    const updatedFonts = customFonts.filter((f) => f.id !== font.id);
    setCustomFonts(updatedFonts);
    try {
      localStorage.setItem(CUSTOM_FONTS_STORAGE_KEY, JSON.stringify(updatedFonts));
    } catch (err) {
      console.error("Error eliminando tipografía:", err);
    }
    if ((visualConfig.fontFamily || "Roboto, sans-serif") === font.id) {
      updateVisualConfig({ fontFamily: "Roboto, sans-serif", customGoogleFont: null });
    }
    notifyChange(`Se eliminó la tipografía "${font.name}".`);
  };

  const resolvedBuiltInPresets = PALETTE_PRESETS.map((p) =>
    presetOverrides[p.id] ? { ...p, ...presetOverrides[p.id] } : p
  );
  const allPalettes = [...resolvedBuiltInPresets, ...customPalettes];

  const normalizeHex = (val, fallback = "") => String(val || fallback).trim().toLowerCase();

  const resolvePaletteTokens = (preset) => ({
    primaryLight: preset.primaryLight || defaultColors.azul,
    secondaryLight: preset.secondaryLight || preset.secondary || defaultColors.amarillo,
    lightBackground: preset.lightBackground || "#F5F7FA",
    lightSidebar: preset.lightSidebar || "#FFFFFF",
    primaryDark: preset.primaryDark || defaultColors.celeste,
    secondaryDark: preset.secondaryDark || preset.secondary || defaultColors.amarillo,
    darkBackground: preset.darkBackground || "#0A0A0A",
    darkSidebar: preset.darkSidebar || preset.darkBackground || "#0A0A0A",
    darkPaper: preset.darkPaper || preset.darkBackground || "#121212",
  });

  const isPresetSelected = (preset) => {
    const p = resolvePaletteTokens(preset);
    if (isDark) {
      return (
        normalizeHex(visualConfig.primaryColorDark, defaultColors.celeste) === normalizeHex(p.primaryDark) &&
        normalizeHex(visualConfig.secondaryColorDark || visualConfig.secondaryColor, defaultColors.amarillo) === normalizeHex(p.secondaryDark) &&
        normalizeHex(visualConfig.darkBackground, "#0A0A0A") === normalizeHex(p.darkBackground) &&
        normalizeHex(visualConfig.darkSidebar || visualConfig.darkBackground, "#0A0A0A") === normalizeHex(p.darkSidebar)
      );
    }
    return (
      normalizeHex(visualConfig.primaryColorLight, defaultColors.azul) === normalizeHex(p.primaryLight) &&
      normalizeHex(visualConfig.secondaryColorLight || visualConfig.secondaryColor, defaultColors.amarillo) === normalizeHex(p.secondaryLight) &&
      normalizeHex(visualConfig.lightBackground, "#F5F7FA") === normalizeHex(p.lightBackground) &&
      normalizeHex(visualConfig.lightSidebar, "#FFFFFF") === normalizeHex(p.lightSidebar)
    );
  };

  const handleOpenSavePalette = () => {
    setEditingPaletteId(null);
    setPaletteDialogMode(isDark ? "dark" : "light");
    setNewPaletteForm({
      name: "",
      desc: "",
      primaryLight: visualConfig.primaryColorLight || defaultColors.azul,
      secondaryLight: visualConfig.secondaryColorLight || visualConfig.secondaryColor || defaultColors.amarillo,
      lightBackground: visualConfig.lightBackground || "#F5F7FA",
      lightSidebar: visualConfig.lightSidebar || "#FFFFFF",
      primaryDark: visualConfig.primaryColorDark || defaultColors.celeste,
      secondaryDark: visualConfig.secondaryColorDark || visualConfig.secondaryColor || defaultColors.amarillo,
      darkBackground: visualConfig.darkBackground || "#0A0A0A",
      darkSidebar: visualConfig.darkSidebar || visualConfig.darkBackground || "#0A0A0A",
    });
    setPaletteError("");
    setOpenSavePalette(true);
  };

  const handleOpenEditPalette = (e, palette, targetMode = null) => {
    e.stopPropagation();
    const p = resolvePaletteTokens(palette);
    setEditingPaletteId(palette.id);
    setPaletteDialogMode(targetMode || (isDark ? "dark" : "light"));
    setNewPaletteForm({
      name: palette.name || "",
      desc: palette.desc || "",
      primaryLight: p.primaryLight,
      secondaryLight: p.secondaryLight,
      lightBackground: p.lightBackground,
      lightSidebar: p.lightSidebar,
      primaryDark: p.primaryDark,
      secondaryDark: p.secondaryDark,
      darkBackground: p.darkBackground,
      darkSidebar: p.darkSidebar,
    });
    setPaletteError("");
    setOpenSavePalette(true);
  };

  const handleSaveCustomPalette = () => {
    const name = (newPaletteForm.name || "").trim();
    if (!name) {
      setPaletteError("Ingresá un nombre para identificar la paleta.");
      return;
    }
    if (
      allPalettes.some(
        (p) => p.id !== editingPaletteId && p.name.toLowerCase() === name.toLowerCase()
      )
    ) {
      setPaletteError("Ya existe otra paleta con ese nombre. Elegí otro.");
      return;
    }

    const palettePayload = {
      name,
      desc: (newPaletteForm.desc || "").trim() || "Paleta personalizada creada desde Ajuste Fino.",
      primaryLight: newPaletteForm.primaryLight || defaultColors.azul,
      secondaryLight: newPaletteForm.secondaryLight || defaultColors.amarillo,
      lightBackground: newPaletteForm.lightBackground || "#F5F7FA",
      lightSidebar: newPaletteForm.lightSidebar || "#FFFFFF",
      primaryDark: newPaletteForm.primaryDark || defaultColors.celeste,
      secondaryDark: newPaletteForm.secondaryDark || defaultColors.amarillo,
      secondary: newPaletteForm.secondaryDark || newPaletteForm.secondaryLight || defaultColors.amarillo,
      darkBackground: newPaletteForm.darkBackground || "#0A0A0A",
      darkSidebar: newPaletteForm.darkSidebar || newPaletteForm.darkBackground || "#0A0A0A",
      darkPaper: newPaletteForm.darkBackground || "#121212",
      isCustom: true,
    };

    const applyTokensToConfig = () => {
      updateVisualConfig({
        primaryColorLight: palettePayload.primaryLight,
        secondaryColorLight: palettePayload.secondaryLight,
        lightBackground: palettePayload.lightBackground,
        lightSidebar: palettePayload.lightSidebar,
        primaryColorDark: palettePayload.primaryDark,
        secondaryColorDark: palettePayload.secondaryDark,
        secondaryColor: isDark ? palettePayload.secondaryDark : palettePayload.secondaryLight,
        darkBackground: palettePayload.darkBackground,
        darkSidebar: palettePayload.darkSidebar,
        darkPaper: palettePayload.darkPaper,
      });
    };

    if (editingPaletteId) {
      const prevPalette = allPalettes.find((p) => p.id === editingPaletteId);
      const wasSelected = prevPalette ? isPresetSelected(prevPalette) : false;
      const isBuiltIn = PALETTE_PRESETS.some((p) => p.id === editingPaletteId);

      if (isBuiltIn) {
        const nextOverrides = {
          ...presetOverrides,
          [editingPaletteId]: {
            name: palettePayload.name,
            desc: palettePayload.desc,
            primaryLight: palettePayload.primaryLight,
            secondaryLight: palettePayload.secondaryLight,
            lightBackground: palettePayload.lightBackground,
            lightSidebar: palettePayload.lightSidebar,
            primaryDark: palettePayload.primaryDark,
            secondaryDark: palettePayload.secondaryDark,
            secondary: palettePayload.secondary,
            darkBackground: palettePayload.darkBackground,
            darkSidebar: palettePayload.darkSidebar,
            darkPaper: palettePayload.darkPaper,
          },
        };
        setPresetOverrides(nextOverrides);
        try {
          localStorage.setItem(PRESET_OVERRIDES_STORAGE_KEY, JSON.stringify(nextOverrides));
        } catch (e) {
          console.error("Error guardando personalización de preset:", e);
        }
      } else {
        const updatedCustom = customPalettes.map((p) =>
          p.id === editingPaletteId ? { ...p, ...palettePayload } : p
        );
        setCustomPalettes(updatedCustom);
        try {
          localStorage.setItem(CUSTOM_PALETTES_STORAGE_KEY, JSON.stringify(updatedCustom));
        } catch (e) {
          console.error("Error guardando paletas personalizadas:", e);
        }
      }

      if (wasSelected) {
        applyTokensToConfig();
      }
    } else {
      const newPalette = {
        id: `custom_${Date.now()}`,
        ...palettePayload,
      };
      const updatedCustom = [...customPalettes, newPalette];
      setCustomPalettes(updatedCustom);
      try {
        localStorage.setItem(CUSTOM_PALETTES_STORAGE_KEY, JSON.stringify(updatedCustom));
      } catch (e) {
        console.error("Error guardando paletas personalizadas:", e);
      }
      applyTokensToConfig();
    }

    setOpenSavePalette(false);
    setEditingPaletteId(null);
    notifyChange(
      editingPaletteId
        ? `Se actualizó la paleta "${palettePayload.name}".`
        : `Se agregó la paleta personalizada "${palettePayload.name}".`
    );
  };

  const handleDeleteCustomPalette = (e, palette) => {
    e.stopPropagation();
    if (!window.confirm(`¿Seguro que deseas eliminar la paleta personalizada "${palette.name}"?`)) return;
    const updated = customPalettes.filter((p) => p.id !== palette.id);
    setCustomPalettes(updated);
    try {
      localStorage.setItem(CUSTOM_PALETTES_STORAGE_KEY, JSON.stringify(updated));
    } catch (err) {
      console.error("Error actualizando paletas personalizadas:", err);
    }
    notifyChange(`Se eliminó la paleta "${palette.name}".`);
  };

  const notifyChange = (msg) => {
    setSuccessMessage(msg);
    setTimeout(() => setSuccessMessage(""), 3500);
  };

  const handleApplyPreset = (preset, switchToMode = null) => {
    const p = resolvePaletteTokens(preset);
    if (switchToMode && switchToMode !== mode) {
      setMode(switchToMode);
    }
    const targetIsDark = switchToMode ? switchToMode === "dark" : isDark;
    updateVisualConfig({
      primaryColorLight: p.primaryLight,
      secondaryColorLight: p.secondaryLight,
      lightBackground: p.lightBackground,
      lightSidebar: p.lightSidebar,
      primaryColorDark: p.primaryDark,
      secondaryColorDark: p.secondaryDark,
      secondaryColor: targetIsDark ? p.secondaryDark : p.secondaryLight,
      darkBackground: p.darkBackground,
      darkSidebar: p.darkSidebar,
      darkPaper: p.darkPaper,
    });
    notifyChange(`Se aplicó el preset temático "${preset.name}".`);
  };

  const handleReset = () => {
    resetVisualConfig();
    notifyChange("Se han restablecido los valores institucionales oficiales.");
  };

  // Valores activos resueltos
  const currentPrimary = isDark
    ? visualConfig.primaryColorDark || defaultColors.celeste
    : visualConfig.primaryColorLight || defaultColors.azul;
  const currentSecondary = isDark
    ? visualConfig.secondaryColorDark || visualConfig.secondaryColor || defaultColors.amarillo
    : visualConfig.secondaryColorLight || visualConfig.secondaryColor || defaultColors.amarillo;
  const currentBg = isDark
    ? visualConfig.darkBackground || "#0A0A0A"
    : visualConfig.lightBackground || "#F5F7FA";
  const currentSurface = isDark
    ? visualConfig.darkSidebar || visualConfig.darkPaper || "#121212"
    : visualConfig.lightSidebar || "#FFFFFF";

  // Contraste WCAG en vivo para el modo activo (Primario vs Fondo y Secundario vs Fondo)
  const primaryContrastRatio = getContrastRatio(currentPrimary, currentBg);
  const secondaryContrastRatio = getContrastRatio(currentSecondary, currentBg);
  const primaryWcagLevel =
    primaryContrastRatio >= 7 ? "AAA" : primaryContrastRatio >= 4.5 ? "AA" : "BAJO";
  const secondaryWcagLevel =
    secondaryContrastRatio >= 7 ? "AAA" : secondaryContrastRatio >= 4.5 ? "AA" : "BAJO";

  const handleAutoFixWcagContrast = () => {
    const fixedPrimary = ensureWcagContrast(currentPrimary, currentBg, 4.5);
    const fixedSecondary = ensureWcagContrast(currentSecondary, currentBg, 4.5);
    if (isDark) {
      updateVisualConfig({
        primaryColorDark: fixedPrimary,
        secondaryColorDark: fixedSecondary,
        secondaryColor: fixedSecondary,
      });
    } else {
      updateVisualConfig({
        primaryColorLight: fixedPrimary,
        secondaryColorLight: fixedSecondary,
        secondaryColor: fixedSecondary,
      });
    }
    notifyChange(`Se ajustó automáticamente el contraste WCAG AA para ${isDark ? "Modo Oscuro" : "Modo Claro"}.`);
  };
  const currentRadius = visualConfig.borderRadius || 8;
  const currentFont = visualConfig.fontFamily || "Roboto, sans-serif";

  return (
    <Box sx={{ maxWidth: 1200, mx: "auto", pb: 5 }}>
      {/* NAVEGACIÓN Y BREADCRUMB */}
      <Breadcrumbs sx={{ mb: 1.5, fontSize: "0.85rem" }}>
        <Link underline="hover" color="inherit" href="/admin">
          Administración
        </Link>
        <Typography color="primary" sx={{ fontWeight: 600, fontSize: "0.85rem" }}>
          Configuración Visual
        </Typography>
      </Breadcrumbs>

      {/* ENCABEZADO CON BOTONES DE ACCIÓN */}
      <Paper
        elevation={0}
        sx={{
          p: 2.5,
          mb: 3,
          borderRadius: 3,
          bgcolor: isDark ? "rgba(255,255,255,0.03)" : "rgba(0,92,162,0.03)",
          border: isDark ? "1px solid rgba(255,255,255,0.1)" : "1px solid rgba(0,92,162,0.12)",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 2,
        }}
      >
        <Stack direction="row" spacing={2} alignItems="center">
          <Box
            sx={{
              p: 1.25,
              borderRadius: 2.5,
              bgcolor: isDark ? "rgba(132,207,237,0.15)" : "rgba(0,92,162,0.1)",
              color: isDark ? "#84CFED" : "#005CA2",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <PaletteIcon fontSize="large" />
          </Box>
          <Box>
            <Typography variant="h5" fontWeight={800} color={isDark ? "#84CFED" : "#005CA2"}>
              Personalización Visual y Sistema de Diseño
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Gestión de modos, paleta de colores, tipografía, efectos glassmorphism y balance 60-30-10
            </Typography>
          </Box>
        </Stack>

        <Stack direction="row" spacing={1.5} alignItems="center">
          <Button
            variant="outlined"
            color="primary"
            startIcon={<RestartAltIcon />}
            onClick={handleReset}
            sx={{ borderRadius: 2, textTransform: "none", fontWeight: 600 }}
          >
            Restablecer Institucional
          </Button>

          <Tooltip title="Guía y Composición del Sistema de Diseño">
            <IconButton
              onClick={() => setHelpOpen(true)}
              color="primary"
              sx={{
                bgcolor: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,92,162,0.08)",
                border: "1px solid",
                borderColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,92,162,0.2)",
              }}
            >
              <HelpOutlineIcon />
            </IconButton>
          </Tooltip>
        </Stack>
      </Paper>

      {/* MENSAJE DE CONFIRMACIÓN */}
      {successMessage && (
        <Alert severity="success" sx={{ mb: 2.5, borderRadius: 2 }} icon={<CheckIcon />}>
          {successMessage}
        </Alert>
      )}

      {/* PESTAÑAS DE NAVEGACIÓN */}
      <Paper elevation={0} sx={{ mb: 3, borderRadius: 2.5, border: "1px solid", borderColor: "divider" }}>
        <Tabs
          value={activeTab}
          onChange={(e, val) => setActiveTab(val)}
          indicatorColor="primary"
          textColor="primary"
          variant="fullWidth"
        >
          <Tab
            icon={<ColorLensIcon fontSize="small" />}
            iconPosition="start"
            label="1. Modo y Paleta Cromática"
            sx={{ fontWeight: 700, fontSize: "0.88rem" }}
          />
          <Tab
            icon={<TextFieldsIcon fontSize="small" />}
            iconPosition="start"
            label="2. Tipografía y Bordes"
            sx={{ fontWeight: 700, fontSize: "0.88rem" }}
          />
          <Tab
            icon={<ContrastIcon fontSize="small" />}
            iconPosition="start"
            label="3. Balance 60-30-10 y Vista Previa"
            sx={{ fontWeight: 700, fontSize: "0.88rem" }}
          />
        </Tabs>
      </Paper>

      {/* ============================================================
          PESTAÑA 1: MODO Y PALETA CROMÁTICA
      ============================================================ */}
      {activeTab === 0 && (
        <Stack spacing={3}>
          {/* SELECTOR DE MODO CLARO / OSCURO */}
          <Paper elevation={2} sx={{ p: 3, borderRadius: 3 }}>
            <Typography variant="subtitle1" fontWeight={700} color="primary" gutterBottom sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <SettingsBrightnessIcon fontSize="small" /> Modo de Visualización del Sistema
            </Typography>
            <Typography variant="body2" color="text.secondary" mb={2}>
              Selecciona el modo cromático principal del entorno de trabajo.
            </Typography>

            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <Card
                  variant="outlined"
                  onClick={() => setMode("light")}
                  sx={{
                    borderRadius: 2.5,
                    cursor: "pointer",
                    transition: "all 0.2s ease",
                    border: mode === "light" ? "2px solid" : "1px solid",
                    borderColor: mode === "light" ? "primary.main" : "divider",
                    bgcolor: mode === "light" ? "rgba(0, 92, 162, 0.06)" : "background.paper",
                    "&:hover": { transform: "translateY(-2px)" },
                  }}
                >
                  <CardActionArea sx={{ p: 2 }}>
                    <Stack direction="row" spacing={2} alignItems="center">
                      <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: "#f0f4f8", color: "#005CA2" }}>
                        <LightModeIcon fontSize="large" />
                      </Box>
                      <Box sx={{ flexGrow: 1 }}>
                        <Stack direction="row" justifyContent="space-between" alignItems="center">
                          <Typography variant="subtitle1" fontWeight={700}>
                            Modo Claro
                          </Typography>
                          {mode === "light" && <Chip label="Activo" color="primary" size="small" />}
                        </Stack>
                        <Typography variant="caption" color="text.secondary">
                          Lienzo blanco brillante con tipografía oscura, recomendado para oficinas con luz natural.
                        </Typography>
                      </Box>
                    </Stack>
                  </CardActionArea>
                </Card>
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <Card
                  variant="outlined"
                  onClick={() => setMode("dark")}
                  sx={{
                    borderRadius: 2.5,
                    cursor: "pointer",
                    transition: "all 0.2s ease",
                    border: mode === "dark" ? "2px solid" : "1px solid",
                    borderColor: mode === "dark" ? "primary.main" : "divider",
                    bgcolor: mode === "dark" ? "rgba(132, 207, 237, 0.08)" : "background.paper",
                    "&:hover": { transform: "translateY(-2px)" },
                  }}
                >
                  <CardActionArea sx={{ p: 2 }}>
                    <Stack direction="row" spacing={2} alignItems="center">
                      <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: "#1e1e1e", color: "#84CFED" }}>
                        <DarkModeIcon fontSize="large" />
                      </Box>
                      <Box sx={{ flexGrow: 1 }}>
                        <Stack direction="row" justifyContent="space-between" alignItems="center">
                          <Typography variant="subtitle1" fontWeight={700}>
                            Modo Oscuro
                          </Typography>
                          {mode === "dark" && <Chip label="Activo" color="primary" size="small" />}
                        </Stack>
                        <Typography variant="caption" color="text.secondary">
                          Fondo negro carbón OLED para mitigar la fatiga ocular y ahorrar energía en pantallas.
                        </Typography>
                      </Box>
                    </Stack>
                  </CardActionArea>
                </Card>
              </Grid>
            </Grid>
          </Paper>

          {/* PRESETS TEMÁTICOS PREDEFINIDOS */}
          <Paper elevation={2} sx={{ p: 3, borderRadius: 3 }}>
            <Typography variant="subtitle1" fontWeight={700} color="primary" gutterBottom sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <AutoAwesomeIcon fontSize="small" /> Presets Cromáticos Institucionales
            </Typography>
            <Typography variant="body2" color="text.secondary" mb={2.5}>
              Paletas armónicas preconfiguradas con alto contraste y validación técnica.
            </Typography>

            <Grid container spacing={2}>
              {allPalettes.map((preset) => {
                const selected = isPresetSelected(preset);
                return (
                  <Grid size={{ xs: 12, sm: 6, md: 4 }} key={preset.id}>
                    <Card
                      variant="outlined"
                      onClick={() => handleApplyPreset(preset)}
                      sx={{
                        borderRadius: 2.5,
                        cursor: "pointer",
                        height: "100%",
                        transition: "all 0.2s ease",
                        border: selected ? "2px solid" : "1px solid",
                        borderColor: selected ? "primary.main" : "divider",
                        bgcolor: selected
                          ? isDark
                            ? "rgba(132, 207, 237, 0.09)"
                            : "rgba(0, 92, 162, 0.06)"
                          : "background.paper",
                        boxShadow: selected
                          ? isDark
                            ? "0 0 0 1px rgba(132, 207, 237, 0.25), 0 6px 20px rgba(0,0,0,0.25)"
                            : "0 6px 18px rgba(0,92,162,0.14)"
                          : "none",
                        "&:hover": {
                          borderColor: "primary.main",
                          transform: "translateY(-3px)",
                          boxShadow: "0 6px 20px rgba(0,0,0,0.12)",
                        },
                      }}
                    >
                      <Box sx={{ p: 2, height: "100%", display: "flex", flexDirection: "column", alignItems: "flex-start", justifyContent: "space-between" }}>
                        <Box sx={{ width: "100%" }}>
                          <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1} sx={{ mb: 0.5 }}>
                            <Stack direction="row" spacing={0.75} alignItems="center" flexWrap="wrap" sx={{ minWidth: 0 }}>
                              <Typography variant="subtitle2" fontWeight={700}>
                                {preset.name}
                              </Typography>
                              {preset.isCustom && (
                                <Chip
                                  label="Propia"
                                  size="small"
                                  color="secondary"
                                  variant="outlined"
                                  sx={{ height: 18, fontSize: "0.65rem", fontWeight: 700 }}
                                />
                              )}
                            </Stack>

                            <Stack direction="row" spacing={0.25} alignItems="center" sx={{ flexShrink: 0 }}>
                              <Tooltip title="Editar nombre y colores">
                                <IconButton
                                  size="small"
                                  color="primary"
                                  onClick={(e) => handleOpenEditPalette(e, preset)}
                                  sx={{ p: 0.35 }}
                                >
                                  <EditIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                              {preset.isCustom && (
                                <Tooltip title="Eliminar paleta personalizada">
                                  <IconButton
                                    size="small"
                                    color="error"
                                    onClick={(e) => handleDeleteCustomPalette(e, preset)}
                                    sx={{ p: 0.35 }}
                                  >
                                    <DeleteOutlineIcon fontSize="small" />
                                  </IconButton>
                                </Tooltip>
                              )}
                              <Tooltip title={selected ? "Paleta seleccionada actualmente" : "Seleccionar esta paleta"}>
                                {selected ? (
                                  <CheckCircleIcon color="primary" fontSize="small" />
                                ) : (
                                  <RadioButtonUncheckedIcon
                                    fontSize="small"
                                    sx={{ color: "text.disabled", opacity: 0.55 }}
                                  />
                                )}
                              </Tooltip>
                            </Stack>
                          </Stack>

                          <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 1.5, minHeight: 32 }}>
                            {preset.desc}
                          </Typography>
                        </Box>

                        {/* MUESTRAS DE COLOR DIVIDIDAS EN MODO CLARO Y MODO OSCURO */}
                        {(() => {
                          const p = resolvePaletteTokens(preset);
                          return (
                            <Stack spacing={1} sx={{ width: "100%" }}>
                              {/* SUB-BLOQUE MODO CLARO */}
                              <Box
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleApplyPreset(preset, "light");
                                }}
                                sx={{
                                  p: 1,
                                  borderRadius: 1.5,
                                  bgcolor: "rgba(255,255,255,0.06)",
                                  border: !isDark && selected ? "1.5px solid" : "1px solid",
                                  borderColor: !isDark && selected ? "primary.main" : "divider",
                                  opacity: !isDark ? 1 : 0.72,
                                  transition: "all 0.15s ease",
                                  "&:hover": { opacity: 1, borderColor: "primary.main" },
                                }}
                              >
                                <Stack direction="row" justifyContent="space-between" alignItems="center" mb={0.6}>
                                  <Stack direction="row" spacing={0.5} alignItems="center">
                                    <LightModeIcon sx={{ fontSize: 13, color: "warning.main" }} />
                                    <Typography variant="caption" fontWeight={700} sx={{ fontSize: "0.68rem" }}>
                                      Modo Claro
                                    </Typography>
                                  </Stack>
                                  <Stack direction="row" spacing={0.5} alignItems="center">
                                    {!isDark && selected && (
                                      <Chip label="Activo" size="small" color="primary" sx={{ height: 16, fontSize: "0.6rem", fontWeight: 700 }} />
                                    )}
                                    <Tooltip title="Editar colores de Modo Claro">
                                      <IconButton
                                        size="small"
                                        onClick={(e) => handleOpenEditPalette(e, preset, "light")}
                                        sx={{ p: 0.2 }}
                                      >
                                        <EditIcon sx={{ fontSize: 13 }} />
                                      </IconButton>
                                    </Tooltip>
                                  </Stack>
                                </Stack>
                                <Stack direction="row" spacing={0.75}>
                                  <Tooltip title={`Primario Claro: ${p.primaryLight}`}>
                                    <Box sx={{ flexGrow: 1, height: 18, borderRadius: 0.75, bgcolor: p.primaryLight, border: "1px solid rgba(0,0,0,0.15)" }} />
                                  </Tooltip>
                                  <Tooltip title={`Secundario Claro: ${p.secondaryLight}`}>
                                    <Box sx={{ flexGrow: 1, height: 18, borderRadius: 0.75, bgcolor: p.secondaryLight, border: "1px solid rgba(0,0,0,0.15)" }} />
                                  </Tooltip>
                                  <Tooltip title={`Fondo Claro: ${p.lightBackground}`}>
                                    <Box sx={{ flexGrow: 1, height: 18, borderRadius: 0.75, bgcolor: p.lightBackground, border: "1px solid rgba(0,0,0,0.2)" }} />
                                  </Tooltip>
                                  <Tooltip title={`Sidebar Claro: ${p.lightSidebar}`}>
                                    <Box sx={{ flexGrow: 1, height: 18, borderRadius: 0.75, bgcolor: p.lightSidebar, border: "1px solid rgba(0,0,0,0.2)" }} />
                                  </Tooltip>
                                </Stack>
                              </Box>

                              {/* SUB-BLOQUE MODO OSCURO */}
                              <Box
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleApplyPreset(preset, "dark");
                                }}
                                sx={{
                                  p: 1,
                                  borderRadius: 1.5,
                                  bgcolor: "rgba(0,0,0,0.18)",
                                  border: isDark && selected ? "1.5px solid" : "1px solid",
                                  borderColor: isDark && selected ? "primary.main" : "divider",
                                  opacity: isDark ? 1 : 0.72,
                                  transition: "all 0.15s ease",
                                  "&:hover": { opacity: 1, borderColor: "primary.main" },
                                }}
                              >
                                <Stack direction="row" justifyContent="space-between" alignItems="center" mb={0.6}>
                                  <Stack direction="row" spacing={0.5} alignItems="center">
                                    <DarkModeIcon sx={{ fontSize: 13, color: "info.main" }} />
                                    <Typography variant="caption" fontWeight={700} sx={{ fontSize: "0.68rem" }}>
                                      Modo Oscuro
                                    </Typography>
                                  </Stack>
                                  <Stack direction="row" spacing={0.5} alignItems="center">
                                    {isDark && selected && (
                                      <Chip label="Activo" size="small" color="primary" sx={{ height: 16, fontSize: "0.6rem", fontWeight: 700 }} />
                                    )}
                                    <Tooltip title="Editar colores de Modo Oscuro">
                                      <IconButton
                                        size="small"
                                        onClick={(e) => handleOpenEditPalette(e, preset, "dark")}
                                        sx={{ p: 0.2 }}
                                      >
                                        <EditIcon sx={{ fontSize: 13 }} />
                                      </IconButton>
                                    </Tooltip>
                                  </Stack>
                                </Stack>
                                <Stack direction="row" spacing={0.75}>
                                  <Tooltip title={`Primario Oscuro: ${p.primaryDark}`}>
                                    <Box sx={{ flexGrow: 1, height: 18, borderRadius: 0.75, bgcolor: p.primaryDark, border: "1px solid rgba(255,255,255,0.15)" }} />
                                  </Tooltip>
                                  <Tooltip title={`Secundario Oscuro: ${p.secondaryDark}`}>
                                    <Box sx={{ flexGrow: 1, height: 18, borderRadius: 0.75, bgcolor: p.secondaryDark, border: "1px solid rgba(255,255,255,0.15)" }} />
                                  </Tooltip>
                                  <Tooltip title={`Fondo Oscuro: ${p.darkBackground}`}>
                                    <Box sx={{ flexGrow: 1, height: 18, borderRadius: 0.75, bgcolor: p.darkBackground, border: "1px solid rgba(255,255,255,0.22)" }} />
                                  </Tooltip>
                                  <Tooltip title={`Sidebar Oscuro: ${p.darkSidebar}`}>
                                    <Box sx={{ flexGrow: 1, height: 18, borderRadius: 0.75, bgcolor: p.darkSidebar, border: "1px solid rgba(255,255,255,0.22)" }} />
                                  </Tooltip>
                                </Stack>
                              </Box>
                            </Stack>
                          );
                        })()}
                      </Box>
                    </Card>
                  </Grid>
                );
              })}
            </Grid>
          </Paper>

          {/* AJUSTE FINO MANUAL DE COLORES (SINCRONIZADO CON MODO CLARO / OSCURO) */}
          <Paper elevation={2} sx={{ p: 3, borderRadius: 3 }}>
            <Stack
              direction={{ xs: "column", sm: "row" }}
              justifyContent="space-between"
              alignItems={{ xs: "flex-start", sm: "center" }}
              spacing={1.5}
              mb={2.5}
            >
              <Box>
                <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" mb={0.5}>
                  <Typography variant="subtitle1" fontWeight={700} color="primary" sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                    <TuneIcon fontSize="small" /> Ajuste Fino de Tokens Cromáticos (HEX)
                  </Typography>
                  <Chip
                    icon={isDark ? <DarkModeIcon /> : <LightModeIcon />}
                    label={isDark ? "Editando Modo Oscuro" : "Editando Modo Claro"}
                    size="small"
                    color="primary"
                    variant="outlined"
                    sx={{ fontWeight: 700 }}
                  />
                </Stack>
                <Typography variant="body2" color="text.secondary">
                  Al cambiar entre Modo Claro y Modo Oscuro arriba, los 4 controles muestran y editan automáticamente la paleta correspondiente a ese modo.
                </Typography>
              </Box>
              <Button
                variant="contained"
                size="small"
                startIcon={<AddIcon />}
                onClick={handleOpenSavePalette}
                sx={{ borderRadius: 2, textTransform: "none", fontWeight: 700, flexShrink: 0 }}
              >
                Guardar como Paleta
              </Button>
            </Stack>

            <Grid container spacing={2.5}>
              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                <Stack spacing={1}>
                  <Typography variant="caption" fontWeight={700}>
                    Primario ({isDark ? "Modo Oscuro" : "Modo Claro"})
                  </Typography>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <input
                      type="color"
                      value={isDark ? (visualConfig.primaryColorDark || defaultColors.celeste) : (visualConfig.primaryColorLight || defaultColors.azul)}
                      onChange={(e) =>
                        updateVisualConfig(
                          isDark ? { primaryColorDark: e.target.value } : { primaryColorLight: e.target.value }
                        )
                      }
                      style={{ width: 44, height: 40, border: "none", borderRadius: 8, cursor: "pointer", background: "none" }}
                    />
                    <TextField
                      size="small"
                      fullWidth
                      value={isDark ? (visualConfig.primaryColorDark || defaultColors.celeste) : (visualConfig.primaryColorLight || defaultColors.azul)}
                      onChange={(e) =>
                        updateVisualConfig(
                          isDark ? { primaryColorDark: e.target.value } : { primaryColorLight: e.target.value }
                        )
                      }
                    />
                  </Stack>
                </Stack>
              </Grid>

              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                <Stack spacing={1}>
                  <Typography variant="caption" fontWeight={700}>
                    Secundario / Acento ({isDark ? "Oscuro" : "Claro"})
                  </Typography>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <input
                      type="color"
                      value={currentSecondary}
                      onChange={(e) =>
                        updateVisualConfig(
                          isDark
                            ? { secondaryColorDark: e.target.value, secondaryColor: e.target.value }
                            : { secondaryColorLight: e.target.value, secondaryColor: e.target.value }
                        )
                      }
                      style={{ width: 44, height: 40, border: "none", borderRadius: 8, cursor: "pointer", background: "none" }}
                    />
                    <TextField
                      size="small"
                      fullWidth
                      value={currentSecondary}
                      onChange={(e) =>
                        updateVisualConfig(
                          isDark
                            ? { secondaryColorDark: e.target.value, secondaryColor: e.target.value }
                            : { secondaryColorLight: e.target.value, secondaryColor: e.target.value }
                        )
                      }
                    />
                  </Stack>
                </Stack>
              </Grid>

              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                <Stack spacing={1}>
                  <Typography variant="caption" fontWeight={700}>
                    Fondo General ({isDark ? "Oscuro" : "Claro"})
                  </Typography>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <input
                      type="color"
                      value={currentBg}
                      onChange={(e) =>
                        updateVisualConfig(
                          isDark ? { darkBackground: e.target.value } : { lightBackground: e.target.value }
                        )
                      }
                      style={{ width: 44, height: 40, border: "none", borderRadius: 8, cursor: "pointer", background: "none" }}
                    />
                    <TextField
                      size="small"
                      fullWidth
                      value={currentBg}
                      onChange={(e) =>
                        updateVisualConfig(
                          isDark ? { darkBackground: e.target.value } : { lightBackground: e.target.value }
                        )
                      }
                    />
                  </Stack>
                </Stack>
              </Grid>

              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                <Stack spacing={1}>
                  <Typography variant="caption" fontWeight={700}>
                    Sidebar y Header ({isDark ? "Oscuro" : "Claro"})
                  </Typography>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <input
                      type="color"
                      value={currentSurface}
                      onChange={(e) =>
                        updateVisualConfig(
                          isDark ? { darkSidebar: e.target.value } : { lightSidebar: e.target.value }
                        )
                      }
                      style={{ width: 44, height: 40, border: "none", borderRadius: 8, cursor: "pointer", background: "none" }}
                    />
                    <TextField
                      size="small"
                      fullWidth
                      value={currentSurface}
                      onChange={(e) =>
                        updateVisualConfig(
                          isDark ? { darkSidebar: e.target.value } : { lightSidebar: e.target.value }
                        )
                      }
                    />
                  </Stack>
                </Stack>
              </Grid>
            </Grid>

            {/* VERIFICADOR DE CONTRASTE WCAG EN TIEMPO REAL (CLARO Y OSCURO) */}
            <Box
              sx={{
                mt: 2.5,
                p: 1.5,
                borderRadius: 2,
                border: "1px solid",
                borderColor:
                  primaryWcagLevel === "BAJO" || secondaryWcagLevel === "BAJO"
                    ? "warning.main"
                    : "divider",
                bgcolor: isDark ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.02)",
              }}
            >
              <Stack
                direction={{ xs: "column", sm: "row" }}
                justifyContent="space-between"
                alignItems={{ xs: "flex-start", sm: "center" }}
                spacing={1.5}
              >
                <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                  <ContrastIcon fontSize="small" color="primary" />
                  <Typography variant="caption" fontWeight={700}>
                    Contraste WCAG ({isDark ? "Modo Oscuro" : "Modo Claro"}):
                  </Typography>
                  <Chip
                    size="small"
                    label={`Primario: ${primaryContrastRatio.toFixed(1)}:1 (${primaryWcagLevel})`}
                    color={primaryWcagLevel === "BAJO" ? "warning" : "success"}
                    variant="outlined"
                    sx={{ fontWeight: 700, height: 22 }}
                  />
                  <Chip
                    size="small"
                    label={`Secundario: ${secondaryContrastRatio.toFixed(1)}:1 (${secondaryWcagLevel})`}
                    color={secondaryWcagLevel === "BAJO" ? "warning" : "success"}
                    variant="outlined"
                    sx={{ fontWeight: 700, height: 22 }}
                  />
                </Stack>

                {(primaryWcagLevel === "BAJO" || secondaryWcagLevel === "BAJO") && (
                  <Button
                    size="small"
                    variant="outlined"
                    color="warning"
                    onClick={handleAutoFixWcagContrast}
                    sx={{ textTransform: "none", fontWeight: 700, borderRadius: 1.5 }}
                  >
                    Auto-ajustar contraste WCAG
                  </Button>
                )}
              </Stack>
            </Box>
          </Paper>
        </Stack>
      )}

      {/* ============================================================
          PESTAÑA 2: TIPOGRAFÍA Y BORDES
      ============================================================ */}
      {activeTab === 1 && (
        <Stack spacing={3}>
          {/* SELECCIÓN DE FUENTE */}
          <Paper elevation={2} sx={{ p: 3, borderRadius: 3 }}>
            <Stack
              direction={{ xs: "column", sm: "row" }}
              justifyContent="space-between"
              alignItems={{ xs: "flex-start", sm: "center" }}
              spacing={1.5}
              mb={2.5}
            >
              <Box>
                <Typography variant="subtitle1" fontWeight={700} color="primary" gutterBottom sx={{ display: "flex", alignItems: "center", gap: 1, mb: 0.5 }}>
                  <TextFieldsIcon fontSize="small" /> Familia Tipográfica de Interfaz
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Ajusta la fuente del sistema o agrega nuevas tipografías (Google Fonts o locales) para mejorar la lectura.
                </Typography>
              </Box>
              <Button
                variant="contained"
                size="small"
                startIcon={<AddIcon />}
                onClick={handleOpenAddFont}
                sx={{ borderRadius: 2, textTransform: "none", fontWeight: 700, flexShrink: 0 }}
              >
                Agregar Tipografía
              </Button>
            </Stack>

            <Grid container spacing={2}>
              {allFonts.map((f) => {
                const isSelected = (visualConfig.fontFamily || "Roboto, sans-serif") === f.id;
                return (
                  <Grid size={{ xs: 12, sm: 6, md: 4 }} key={f.id}>
                    <Card
                      variant="outlined"
                      onClick={() =>
                        updateVisualConfig({
                          fontFamily: f.id,
                          customGoogleFont: f.useGoogleFonts ? f.name : null,
                        })
                      }
                      sx={{
                        borderRadius: 2.5,
                        cursor: "pointer",
                        height: "100%",
                        border: isSelected ? "2px solid" : "1px solid",
                        borderColor: isSelected ? "primary.main" : "divider",
                        bgcolor: isSelected ? (isDark ? "rgba(132,207,237,0.08)" : "rgba(0,92,162,0.06)") : "background.paper",
                        transition: "all 0.2s ease",
                        "&:hover": { borderColor: "primary.main", transform: "translateY(-2px)" },
                      }}
                    >
                      <Box sx={{ p: 2 }}>
                        <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                          <Stack direction="row" spacing={0.75} alignItems="center" flexWrap="wrap">
                            <Typography variant="subtitle1" sx={{ fontFamily: f.id, fontWeight: 700 }}>
                              {f.name}
                            </Typography>
                            {f.isCustom && (
                              <Chip
                                label="Propia"
                                size="small"
                                color="secondary"
                                variant="outlined"
                                sx={{ height: 18, fontSize: "0.65rem", fontWeight: 700 }}
                              />
                            )}
                          </Stack>
                          <Stack direction="row" spacing={0.25} alignItems="center">
                            {f.isCustom && (
                              <Tooltip title="Eliminar tipografía personalizada">
                                <IconButton
                                  size="small"
                                  color="error"
                                  onClick={(e) => handleDeleteCustomFont(e, f)}
                                  sx={{ p: 0.35 }}
                                >
                                  <DeleteOutlineIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                            )}
                            {isSelected ? (
                              <CheckCircleIcon color="primary" fontSize="small" />
                            ) : (
                              <RadioButtonUncheckedIcon fontSize="small" sx={{ color: "text.disabled", opacity: 0.55 }} />
                            )}
                          </Stack>
                        </Stack>
                        <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.5 }}>
                          {f.desc}
                        </Typography>
                      </Box>
                    </Card>
                  </Grid>
                );
              })}
            </Grid>
          </Paper>

          {/* RADIO DE CURVATURA DE BORDES */}
          <Paper elevation={2} sx={{ p: 3, borderRadius: 3 }}>
            <Typography variant="subtitle1" fontWeight={700} color="primary" gutterBottom sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <TuneIcon fontSize="small" /> Curvatura de Bordes (Border Radius)
            </Typography>
            <Typography variant="body2" color="text.secondary" mb={2}>
              Define el nivel de redondez aplicado en tarjetas, botones, inputs y modales.
            </Typography>

            <Grid container spacing={2}>
              {[
                { radius: 4, label: "Compacto / Recto (4px)", desc: "Estilo técnico con esquinas afiladas." },
                { radius: 8, label: "Estándar Institucional (8px)", desc: "Balance estándar del Gobierno de Tucumán." },
                { radius: 12, label: "Suave / Glass (12px)", desc: "Curvatura moderna y fluida." },
                { radius: 16, label: "Redondeado (16px)", desc: "Apariencia moderna contemporánea tipo app móvil." },
              ].map((opt) => {
                const isSelected = (visualConfig.borderRadius || 8) === opt.radius;
                return (
                  <Grid size={{ xs: 12, sm: 6, md: 3 }} key={opt.radius}>
                    <Card
                      variant="outlined"
                      onClick={() => updateVisualConfig({ borderRadius: opt.radius })}
                      sx={{
                        borderRadius: `${opt.radius}px`,
                        cursor: "pointer",
                        border: isSelected ? "2px solid" : "1px solid",
                        borderColor: isSelected ? "primary.main" : "divider",
                        bgcolor: isSelected ? (isDark ? "rgba(132,207,237,0.08)" : "rgba(0,92,162,0.06)") : "background.paper",
                      }}
                    >
                      <CardActionArea sx={{ p: 2 }}>
                        <Stack direction="row" justifyContent="space-between" alignItems="center">
                          <Typography variant="subtitle2" fontWeight={700}>
                            {opt.radius}px
                          </Typography>
                          {isSelected && <CheckCircleIcon color="primary" fontSize="small" />}
                        </Stack>
                        <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.5 }}>
                          {opt.label}
                        </Typography>
                      </CardActionArea>
                    </Card>
                  </Grid>
                );
              })}
            </Grid>
          </Paper>

          {/* ZOOM / ESCALA INICIAL DE LA APLICACIÓN */}
          <Paper elevation={2} sx={{ p: 3, borderRadius: 3 }}>
            <Stack
              direction={{ xs: "column", sm: "row" }}
              justifyContent="space-between"
              alignItems={{ xs: "flex-start", sm: "center" }}
              spacing={1.5}
              mb={1.5}
            >
              <Box>
                <Typography
                  variant="subtitle1"
                  fontWeight={700}
                  color="primary"
                  sx={{ display: "flex", alignItems: "center", gap: 1 }}
                >
                  <ZoomInIcon fontSize="small" /> Zoom / Escala Inicial de la Aplicación
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Definí el porcentaje de zoom con el que arranca la aplicación al iniciar (se aplica en tiempo real y queda guardado).
                </Typography>
              </Box>
              <Chip
                label={`${visualConfig.zoomPercent || 100}%`}
                color="primary"
                sx={{ fontWeight: 800, fontSize: "0.95rem", px: 1 }}
              />
            </Stack>

            <Box sx={{ px: 2, pt: 1, pb: 1 }}>
              <Slider
                value={Number(visualConfig.zoomPercent) || 100}
                min={75}
                max={125}
                step={5}
                valueLabelDisplay="auto"
                valueLabelFormat={(v) => `${v}%`}
                marks={[
                  { value: 75, label: "75%" },
                  { value: 85, label: "85%" },
                  { value: 90, label: "90%" },
                  { value: 100, label: "100%" },
                  { value: 110, label: "110%" },
                  { value: 125, label: "125%" },
                ]}
                onChange={(_, val) => updateVisualConfig({ zoomPercent: Number(val) })}
              />
            </Box>

            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mt: 2 }}>
              {[
                { val: 80, label: "80% (Compacto)" },
                { val: 85, label: "85%" },
                { val: 90, label: "90% (Recomendado)" },
                { val: 100, label: "100% (Normal)" },
                { val: 110, label: "110% (Grande)" },
              ].map((preset) => {
                const active = (Number(visualConfig.zoomPercent) || 100) === preset.val;
                return (
                  <Chip
                    key={preset.val}
                    label={preset.label}
                    size="small"
                    clickable
                    color={active ? "primary" : "default"}
                    variant={active ? "filled" : "outlined"}
                    onClick={() => updateVisualConfig({ zoomPercent: preset.val })}
                    sx={{ fontWeight: 600 }}
                  />
                );
              })}
            </Stack>
          </Paper>

          {/* MUESTRARIO TIPOGRÁFICO EN TIEMPO REAL */}
          <Paper elevation={2} sx={{ p: 3, borderRadius: 3 }}>
            <Typography variant="subtitle1" fontWeight={700} color="primary" gutterBottom>
              Muestrario de Jerarquía en Tiempo Real
            </Typography>
            <Stack spacing={1.5} sx={{ mt: 2 }}>
              <Typography variant="h4" fontWeight={700}>
                Título H4: Control de Calidad y Testing Forense
              </Typography>
              <Typography variant="h6" fontWeight={600} color="primary">
                Subtítulo H6: Validación automática de contratos REST y GraphQL
              </Typography>
              <Typography variant="body1">
                Body 1: Los casos de prueba automatizados se ejecutan secuencialmente en el motor de pruebas inyectando variables dinámicas y extrayendo tokens JWT o CSRF en tiempo real.
              </Typography>
              <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: isDark ? "#121212" : "#f5f7fa", border: "1px solid rgba(0,0,0,0.1)" }}>
                <code style={{ fontFamily: "monospace", fontSize: "0.85rem", color: currentPrimary }}>
                  {"{ \"status\": 200, \"assert\": \"PASS\", \"execution_time_ms\": 42 }"}
                </code>
              </Box>
            </Stack>
          </Paper>
        </Stack>
      )}

      {/* ============================================================
          PESTAÑA 3: BALANCE 60-30-10 Y BANCO DE PRUEBAS EN VIVO
      ============================================================ */}
      {activeTab === 2 && (
        <Stack spacing={3}>
          {/* VISUALIZADOR DE LA REGLA 60-30-10 */}
          <Paper elevation={2} sx={{ p: 3, borderRadius: 3 }}>
            <Stack
              direction={{ xs: "column", sm: "row" }}
              justifyContent="space-between"
              alignItems={{ xs: "flex-start", sm: "center" }}
              spacing={1.5}
              mb={2}
            >
              <Box>
                <Typography variant="subtitle1" fontWeight={700} color="primary" gutterBottom sx={{ display: "flex", alignItems: "center", gap: 1, mb: 0.5 }}>
                  <ContrastIcon fontSize="small" /> Visualizador Dinámico de Balance ({balanceBase}-{balanceStructure}-{balanceAccent})
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Composición armónica del espacio visual activo en {isDark ? "Modo Oscuro" : "Modo Claro"}. Ajustá los porcentajes libremente (siempre suman 100%).
                </Typography>
              </Box>
              <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
                {BALANCE_PRESETS.map((bp) => {
                  const isCurrent =
                    balanceBase === bp.base &&
                    balanceStructure === bp.structure &&
                    balanceAccent === bp.accent;
                  return (
                    <Chip
                      key={bp.label}
                      label={bp.label}
                      size="small"
                      clickable
                      color={isCurrent ? "primary" : "default"}
                      variant={isCurrent ? "filled" : "outlined"}
                      onClick={() => handleApplyBalancePreset(bp)}
                      sx={{ fontWeight: 600 }}
                    />
                  );
                })}
              </Stack>
            </Stack>

            {/* BARRA GRÁFICA MULTICOLOR INTERACTIVA */}
            <Box sx={{ width: "100%", height: 40, borderRadius: 2, overflow: "hidden", display: "flex", border: "1px solid", borderColor: "divider", mb: 3 }}>
              {/* BASE / DOMINANTE */}
              <Tooltip title={`${balanceBase}% Color Dominante (Fondo Base): ${currentBg}`}>
                <Box
                  sx={{
                    width: `${balanceBase}%`,
                    bgcolor: currentBg,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    borderRight: "2px solid rgba(128,128,128,0.25)",
                    transition: "width 0.2s ease",
                    overflow: "hidden",
                    px: 1,
                  }}
                >
                  <Typography variant="caption" noWrap sx={{ fontWeight: 800, color: isDark ? "#FFFFFF" : "#1A1A1A", letterSpacing: 0.5 }}>
                    {balanceBase}% BASE ({currentBg})
                  </Typography>
                </Box>
              </Tooltip>

              {/* ESTRUCTURAL */}
              <Tooltip title={`${balanceStructure}% Estructural (Superficies y Textos): ${currentSurface}`}>
                <Box
                  sx={{
                    width: `${balanceStructure}%`,
                    bgcolor: isDark ? "#1E1E1E" : "#E2E8F0",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    borderRight: "2px solid rgba(128,128,128,0.25)",
                    transition: "width 0.2s ease",
                    overflow: "hidden",
                    px: 0.75,
                  }}
                >
                  <Typography variant="caption" noWrap sx={{ fontWeight: 800, color: isDark ? "#FFFFFF" : "#1A1A1A", letterSpacing: 0.5 }}>
                    {balanceStructure >= 18 ? `${balanceStructure}% ESTRUCTURAL` : `${balanceStructure}%`}
                  </Typography>
                </Box>
              </Tooltip>

              {/* ACENTO */}
              <Tooltip title={`${balanceAccent}% Acento Focal (Acciones y Estados): ${currentPrimary}`}>
                <Box
                  sx={{
                    width: `${balanceAccent}%`,
                    bgcolor: currentPrimary,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    transition: "width 0.2s ease",
                    overflow: "hidden",
                    px: 0.5,
                  }}
                >
                  <Typography variant="caption" noWrap sx={{ fontWeight: 800, color: isDark ? "#000000" : "#FFFFFF", fontSize: "0.72rem" }}>
                    {balanceAccent}%
                  </Typography>
                </Box>
              </Tooltip>
            </Box>

            {/* CONTROLES INTERACTIVOS PARA CAMBIAR LOS PORCENTAJES */}
            <Grid container spacing={2} mb={2.5}>
              <Grid size={{ xs: 12, md: 4 }}>
                <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, height: "100%" }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center" mb={0.5}>
                    <Stack direction="row" spacing={1.25} alignItems="center">
                      <Box sx={{ width: 16, height: 16, borderRadius: "50%", bgcolor: currentBg, border: "1px solid rgba(128,128,128,0.4)" }} />
                      <Typography variant="subtitle2" fontWeight={700}>
                        {balanceBase}% — Base / Lienzo
                      </Typography>
                    </Stack>
                    <Chip label={`${balanceBase}%`} size="small" variant="outlined" />
                  </Stack>
                  <Slider
                    size="small"
                    value={balanceBase}
                    min={30}
                    max={80}
                    step={5}
                    valueLabelDisplay="auto"
                    onChange={(_, val) => handleUpdateBalance("base", val)}
                  />
                  <Typography variant="caption" color="text.secondary" display="block">
                    Fondo principal neutro ({currentBg}). Proporciona calma visual y evita saturación en lecturas prolongadas.
                  </Typography>
                </Paper>
              </Grid>

              <Grid size={{ xs: 12, md: 4 }}>
                <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, height: "100%" }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center" mb={0.5}>
                    <Stack direction="row" spacing={1.25} alignItems="center">
                      <Box sx={{ width: 16, height: 16, borderRadius: "50%", bgcolor: isDark ? "#1E1E1E" : "#E2E8F0", border: "1px solid rgba(128,128,128,0.4)" }} />
                      <Typography variant="subtitle2" fontWeight={700}>
                        {balanceStructure}% — Estructura
                      </Typography>
                    </Stack>
                    <Chip label={`${balanceStructure}%`} size="small" variant="outlined" />
                  </Stack>
                  <Slider
                    size="small"
                    value={balanceStructure}
                    min={10}
                    max={55}
                    step={5}
                    valueLabelDisplay="auto"
                    onChange={(_, val) => handleUpdateBalance("structure", val)}
                  />
                  <Typography variant="caption" color="text.secondary" display="block">
                    Tarjetas elevadas, divisores y texto secundario. Da jerarquía visual y delimita los componentes.
                  </Typography>
                </Paper>
              </Grid>

              <Grid size={{ xs: 12, md: 4 }}>
                <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, height: "100%" }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center" mb={0.5}>
                    <Stack direction="row" spacing={1.25} alignItems="center">
                      <Box sx={{ width: 16, height: 16, borderRadius: "50%", bgcolor: currentPrimary, border: "1px solid rgba(128,128,128,0.4)" }} />
                      <Typography variant="subtitle2" fontWeight={700}>
                        {balanceAccent}% — Acento Focal
                      </Typography>
                    </Stack>
                    <Chip label={`${balanceAccent}%`} size="small" color="primary" variant="outlined" />
                  </Stack>
                  <Slider
                    size="small"
                    value={balanceAccent}
                    min={5}
                    max={30}
                    step={5}
                    valueLabelDisplay="auto"
                    onChange={(_, val) => handleUpdateBalance("accent", val)}
                  />
                  <Typography variant="caption" color="text.secondary" display="block">
                    Botones de acción principal ({currentPrimary}), badges de estados críticos (PASS/FAIL) y foco interactivo.
                  </Typography>
                </Paper>
              </Grid>
            </Grid>
          </Paper>

          {/* BANCO DE PRUEBAS DE COMPONENTES EN VIVO */}
          <Paper elevation={2} sx={{ p: 3, borderRadius: 3 }}>
            <Typography variant="subtitle1" fontWeight={700} color="primary" gutterBottom sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <ScienceIcon fontSize="small" /> Banco de Pruebas de Componentes en Vivo
            </Typography>
            <Typography variant="body2" color="text.secondary" mb={3}>
              Verifica el comportamiento de botones, badges, campos de texto y tarjetas bajo la configuración actual.
            </Typography>

            <Grid container spacing={3}>
              {/* BOTONES */}
              <Grid size={{ xs: 12, md: 6 }}>
                <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2, height: "100%" }}>
                  <Typography variant="subtitle2" fontWeight={700} mb={2}>
                    Botones y Acciones de Interfaz
                  </Typography>
                  <Stack spacing={1.5}>
                    <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                      <Button variant="contained" color="primary">
                        Primario Contained
                      </Button>
                      <Button variant="outlined" color="primary">
                        Primario Outlined
                      </Button>
                      <Button variant="text" color="primary">
                        Texto
                      </Button>
                    </Stack>
                    <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                      <Button variant="contained" color="secondary">
                        Secundario ({currentSecondary})
                      </Button>
                      <Button variant="contained" disabled>
                        Deshabilitado
                      </Button>
                    </Stack>
                  </Stack>
                </Paper>
              </Grid>

              {/* CHIPS Y BADGES DE ESTADO QA */}
              <Grid size={{ xs: 12, md: 6 }}>
                <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2, height: "100%" }}>
                  <Typography variant="subtitle2" fontWeight={700} mb={2}>
                    Badges y Chips de Estado de QA
                  </Typography>
                  <Stack spacing={1.5}>
                    <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                      <Chip label="PASS / EXITOSO" color="success" size="small" />
                      <Chip label="FAIL / FALLIDO" color="error" size="small" />
                      <Chip label="PENDIENTE" color="warning" size="small" />
                      <Chip label="INFO API" color="info" size="small" />
                    </Stack>
                    <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                      <Chip label="200 OK" variant="outlined" color="success" size="small" />
                      <Chip label="401 UNAUTHORIZED" variant="outlined" color="error" size="small" />
                      <Chip label="AUTOMÁTICO" variant="outlined" color="primary" size="small" />
                      <Chip label="MANUAL" variant="outlined" color="secondary" size="small" />
                    </Stack>
                  </Stack>
                </Paper>
              </Grid>

              {/* CAMPOS DE TEXTO E INPUTS */}
              <Grid size={{ xs: 12, md: 6 }}>
                <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2, height: "100%" }}>
                  <Typography variant="subtitle2" fontWeight={700} mb={2}>
                    Campos de Entrada y Foco
                  </Typography>
                  <Stack spacing={2}>
                    <TextField
                      label="Endpoint de API o Nombre de Caso"
                      size="small"
                      fullWidth
                      defaultValue="https://api.tucuman.gov.ar/v1/auth"
                      helperText="El borde se ilumina con el color primario configurado."
                    />
                  </Stack>
                </Paper>
              </Grid>

              {/* TARJETA GLASSMORPHISM PREVIEW */}
              <Grid size={{ xs: 12, md: 6 }}>
                <Paper
                  elevation={3}
                  sx={{
                    p: 2.5,
                    borderRadius: 2,
                    height: "100%",
                    bgcolor: isDark ? "rgba(255,255,255,0.03)" : "rgba(255,255,255,0.75)",
                    backdropFilter: "blur(12px)",
                    border: "1px solid",
                    borderColor: isDark ? "rgba(255,255,255,0.12)" : "rgba(0,92,162,0.15)",
                  }}
                >
                  <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
                    <Typography variant="subtitle2" fontWeight={700} color="primary">
                      Tarjeta con Efecto Glassmorphism
                    </Typography>
                    <Chip label="Blur 12px" size="small" color="primary" variant="outlined" />
                  </Stack>
                  <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 2 }}>
                    Este contenedor simula la apariencia translúcida aplicada en los paneles de métricas del Dashboard y el visor técnico de pasos.
                  </Typography>
                  <Button size="small" variant="contained" color="primary">
                    Acción de Prueba
                  </Button>
                </Paper>
              </Grid>
            </Grid>
          </Paper>
        </Stack>
      )}

      {/* MODAL PARA CREAR / EDITAR PALETA PERSONALIZADA */}
      <Dialog
        open={openSavePalette}
        onClose={() => {
          setOpenSavePalette(false);
          setEditingPaletteId(null);
        }}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle sx={{ display: "flex", alignItems: "center", gap: 1, fontWeight: 700 }}>
          <PaletteIcon color="primary" />
          {editingPaletteId ? "Editar Paleta Personalizada" : "Guardar Paleta Personalizada"}
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} sx={{ mt: 0.5 }}>
            <Typography variant="body2" color="text.secondary">
              {editingPaletteId
                ? "Editá el nombre, la descripción y los colores separados para Modo Claro y Modo Oscuro."
                : "Se guardarán los colores de Modo Claro y Modo Oscuro como una nueva tarjeta seleccionable."}
            </Typography>

            {paletteError && (
              <Alert severity="error" onClose={() => setPaletteError("")}>
                {paletteError}
              </Alert>
            )}

            <TextField
              label="Nombre de la Paleta"
              size="small"
              fullWidth
              required
              autoFocus
              placeholder="Ej: Azul Nocturno QA"
              value={newPaletteForm.name}
              onChange={(e) => {
                setNewPaletteForm({ ...newPaletteForm, name: e.target.value });
                if (paletteError) setPaletteError("");
              }}
            />

            <TextField
              label="Descripción (opcional)"
              size="small"
              fullWidth
              multiline
              rows={2}
              placeholder="Ej: Combinación de alto contraste para pruebas prolongadas."
              value={newPaletteForm.desc}
              onChange={(e) => setNewPaletteForm({ ...newPaletteForm, desc: e.target.value })}
            />

            <Tabs
              value={paletteDialogMode === "dark" ? 1 : 0}
              onChange={(_, v) => setPaletteDialogMode(v === 1 ? "dark" : "light")}
              variant="fullWidth"
              sx={{ borderBottom: 1, borderColor: "divider" }}
            >
              <Tab icon={<LightModeIcon fontSize="small" />} iconPosition="start" label="Modo Claro" sx={{ fontWeight: 700 }} />
              <Tab icon={<DarkModeIcon fontSize="small" />} iconPosition="start" label="Modo Oscuro" sx={{ fontWeight: 700 }} />
            </Tabs>

            {/* Vista previa de los 4 colores del modo seleccionado */}
            <Stack direction="row" spacing={1}>
              <Tooltip title="Primario">
                <Box sx={{ flexGrow: 1, height: 24, borderRadius: 1, bgcolor: paletteDialogMode === "dark" ? newPaletteForm.primaryDark : newPaletteForm.primaryLight, border: "1px solid rgba(128,128,128,0.25)" }} />
              </Tooltip>
              <Tooltip title="Secundario / Acento">
                <Box sx={{ flexGrow: 1, height: 24, borderRadius: 1, bgcolor: paletteDialogMode === "dark" ? newPaletteForm.secondaryDark : newPaletteForm.secondaryLight, border: "1px solid rgba(128,128,128,0.25)" }} />
              </Tooltip>
              <Tooltip title="Fondo General">
                <Box sx={{ flexGrow: 1, height: 24, borderRadius: 1, bgcolor: paletteDialogMode === "dark" ? newPaletteForm.darkBackground : newPaletteForm.lightBackground, border: "1px solid rgba(128,128,128,0.25)" }} />
              </Tooltip>
              <Tooltip title="Sidebar / Header">
                <Box sx={{ flexGrow: 1, height: 24, borderRadius: 1, bgcolor: paletteDialogMode === "dark" ? newPaletteForm.darkSidebar : newPaletteForm.lightSidebar, border: "1px solid rgba(128,128,128,0.25)" }} />
              </Tooltip>
            </Stack>

            {paletteDialogMode === "light" ? (
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography variant="caption" fontWeight={700} display="block" mb={0.5}>
                    Primario (Modo Claro)
                  </Typography>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <input
                      type="color"
                      value={newPaletteForm.primaryLight}
                      onChange={(e) => setNewPaletteForm({ ...newPaletteForm, primaryLight: e.target.value })}
                      style={{ width: 40, height: 36, border: "none", borderRadius: 6, cursor: "pointer", background: "none" }}
                    />
                    <TextField
                      size="small"
                      fullWidth
                      value={newPaletteForm.primaryLight}
                      onChange={(e) => setNewPaletteForm({ ...newPaletteForm, primaryLight: e.target.value })}
                    />
                  </Stack>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography variant="caption" fontWeight={700} display="block" mb={0.5}>
                    Secundario / Acento (Claro)
                  </Typography>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <input
                      type="color"
                      value={newPaletteForm.secondaryLight}
                      onChange={(e) => setNewPaletteForm({ ...newPaletteForm, secondaryLight: e.target.value })}
                      style={{ width: 40, height: 36, border: "none", borderRadius: 6, cursor: "pointer", background: "none" }}
                    />
                    <TextField
                      size="small"
                      fullWidth
                      value={newPaletteForm.secondaryLight}
                      onChange={(e) => setNewPaletteForm({ ...newPaletteForm, secondaryLight: e.target.value })}
                    />
                  </Stack>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography variant="caption" fontWeight={700} display="block" mb={0.5}>
                    Fondo General (Modo Claro)
                  </Typography>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <input
                      type="color"
                      value={newPaletteForm.lightBackground}
                      onChange={(e) => setNewPaletteForm({ ...newPaletteForm, lightBackground: e.target.value })}
                      style={{ width: 40, height: 36, border: "none", borderRadius: 6, cursor: "pointer", background: "none" }}
                    />
                    <TextField
                      size="small"
                      fullWidth
                      value={newPaletteForm.lightBackground}
                      onChange={(e) => setNewPaletteForm({ ...newPaletteForm, lightBackground: e.target.value })}
                    />
                  </Stack>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography variant="caption" fontWeight={700} display="block" mb={0.5}>
                    Sidebar y Header (Claro)
                  </Typography>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <input
                      type="color"
                      value={newPaletteForm.lightSidebar}
                      onChange={(e) => setNewPaletteForm({ ...newPaletteForm, lightSidebar: e.target.value })}
                      style={{ width: 40, height: 36, border: "none", borderRadius: 6, cursor: "pointer", background: "none" }}
                    />
                    <TextField
                      size="small"
                      fullWidth
                      value={newPaletteForm.lightSidebar}
                      onChange={(e) => setNewPaletteForm({ ...newPaletteForm, lightSidebar: e.target.value })}
                    />
                  </Stack>
                </Grid>
              </Grid>
            ) : (
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography variant="caption" fontWeight={700} display="block" mb={0.5}>
                    Primario (Modo Oscuro)
                  </Typography>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <input
                      type="color"
                      value={newPaletteForm.primaryDark}
                      onChange={(e) => setNewPaletteForm({ ...newPaletteForm, primaryDark: e.target.value })}
                      style={{ width: 40, height: 36, border: "none", borderRadius: 6, cursor: "pointer", background: "none" }}
                    />
                    <TextField
                      size="small"
                      fullWidth
                      value={newPaletteForm.primaryDark}
                      onChange={(e) => setNewPaletteForm({ ...newPaletteForm, primaryDark: e.target.value })}
                    />
                  </Stack>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography variant="caption" fontWeight={700} display="block" mb={0.5}>
                    Secundario / Acento (Oscuro)
                  </Typography>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <input
                      type="color"
                      value={newPaletteForm.secondaryDark}
                      onChange={(e) => setNewPaletteForm({ ...newPaletteForm, secondaryDark: e.target.value })}
                      style={{ width: 40, height: 36, border: "none", borderRadius: 6, cursor: "pointer", background: "none" }}
                    />
                    <TextField
                      size="small"
                      fullWidth
                      value={newPaletteForm.secondaryDark}
                      onChange={(e) => setNewPaletteForm({ ...newPaletteForm, secondaryDark: e.target.value })}
                    />
                  </Stack>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography variant="caption" fontWeight={700} display="block" mb={0.5}>
                    Fondo General (Modo Oscuro)
                  </Typography>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <input
                      type="color"
                      value={newPaletteForm.darkBackground}
                      onChange={(e) => setNewPaletteForm({ ...newPaletteForm, darkBackground: e.target.value })}
                      style={{ width: 40, height: 36, border: "none", borderRadius: 6, cursor: "pointer", background: "none" }}
                    />
                    <TextField
                      size="small"
                      fullWidth
                      value={newPaletteForm.darkBackground}
                      onChange={(e) => setNewPaletteForm({ ...newPaletteForm, darkBackground: e.target.value })}
                    />
                  </Stack>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography variant="caption" fontWeight={700} display="block" mb={0.5}>
                    Sidebar y Header (Oscuro)
                  </Typography>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <input
                      type="color"
                      value={newPaletteForm.darkSidebar}
                      onChange={(e) => setNewPaletteForm({ ...newPaletteForm, darkSidebar: e.target.value })}
                      style={{ width: 40, height: 36, border: "none", borderRadius: 6, cursor: "pointer", background: "none" }}
                    />
                    <TextField
                      size="small"
                      fullWidth
                      value={newPaletteForm.darkSidebar}
                      onChange={(e) => setNewPaletteForm({ ...newPaletteForm, darkSidebar: e.target.value })}
                    />
                  </Stack>
                </Grid>
              </Grid>
            )}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button
            onClick={() => {
              setOpenSavePalette(false);
              setEditingPaletteId(null);
            }}
          >
            Cancelar
          </Button>
          <Button
            variant="contained"
            startIcon={editingPaletteId ? <EditIcon /> : <AddIcon />}
            onClick={handleSaveCustomPalette}
          >
            {editingPaletteId ? "Guardar Cambios" : "Guardar Paleta"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* MODAL PARA AGREGAR TIPOGRAFÍA PERSONALIZADA */}
      <Dialog
        open={openAddFont}
        onClose={() => setOpenAddFont(false)}
        maxWidth="xs"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle sx={{ display: "flex", alignItems: "center", gap: 1, fontWeight: 700 }}>
          <TextFieldsIcon color="primary" />
          Agregar Tipografía Personalizada
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} sx={{ mt: 0.5 }}>
            <Typography variant="body2" color="text.secondary">
              Escribí el nombre de una fuente de Google Fonts o instalada en tu equipo para sumarla al selector.
            </Typography>

            <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
              {["Montserrat", "Lato", "Nunito", "Ubuntu", "JetBrains Mono", "Fira Sans"].map((sug) => (
                <Chip
                  key={sug}
                  label={sug}
                  size="small"
                  variant="outlined"
                  clickable
                  onClick={() => {
                    setNewFontForm((prev) => ({ ...prev, name: sug }));
                    if (fontError) setFontError("");
                  }}
                />
              ))}
            </Stack>

            {fontError && (
              <Alert severity="error" onClose={() => setFontError("")}>
                {fontError}
              </Alert>
            )}

            <TextField
              label="Nombre de la Tipografía"
              size="small"
              fullWidth
              required
              autoFocus
              placeholder="Ej: Montserrat, Lato, JetBrains Mono"
              value={newFontForm.name}
              onChange={(e) => {
                setNewFontForm({ ...newFontForm, name: e.target.value });
                if (fontError) setFontError("");
              }}
            />

            <TextField
              label="Descripción (opcional)"
              size="small"
              fullWidth
              placeholder="Ej: Tipografía moderna de alta legibilidad"
              value={newFontForm.desc}
              onChange={(e) => setNewFontForm({ ...newFontForm, desc: e.target.value })}
            />

            <FormControlLabel
              control={
                <Switch
                  checked={newFontForm.useGoogleFonts}
                  onChange={(e) => setNewFontForm({ ...newFontForm, useGoogleFonts: e.target.checked })}
                  color="primary"
                />
              }
              label="Cargar automáticamente desde Google Fonts"
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setOpenAddFont(false)}>Cancelar</Button>
          <Button variant="contained" startIcon={<AddIcon />} onClick={handleSaveCustomFont}>
            Agregar y Aplicar
          </Button>
        </DialogActions>
      </Dialog>

      {/* MODAL DE AYUDA CONTEXTUAL */}
      <HelpGuideModal
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
        title="Sistema de Diseño y Composición Visual"
        subtitle="Guía oficial de estilos, balance 60-30-10, accesibilidad WCAG y modos de visualización"
        icon={<PaletteIcon color="primary" fontSize="large" />}
        data={AYUDA_VISUAL}
      />
    </Box>
  );
}
