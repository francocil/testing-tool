// ============================================================
//  CONFIGURACIÓN VISUAL Y SISTEMA DE DISEÑO (PRO ULTRA)
//  ✔ Personalización dinámica de colores, tipografías y bordes
//  ✔ Sincronización en tiempo real con ThemeProvider de MUI
//  ✔ Visualizador interactivo de la Regla 60-30-10
//  ✔ Banco de pruebas en vivo de componentes (Buttons, Chips, Inputs)
//  ✔ Modal de Ayuda Contextual con gráficos y composición de diseño
// ============================================================

import React, { useContext, useState } from "react";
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

import { ThemeModeContext } from "../../main";
import { DEFAULT_VISUAL_CONFIG, colors as defaultColors } from "../../theme/theme";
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
    primaryDark: "#84CFED",
    secondary: "#FEC800",
    darkBackground: "#0A0A0A",
    darkPaper: "#121212",
  },
  {
    id: "oceanic",
    name: "Deep Oceanic",
    desc: "Tonos cobalto y cyan neón de alta concentración.",
    primaryLight: "#004b87",
    primaryDark: "#00d2ff",
    secondary: "#f6c343",
    darkBackground: "#051329",
    darkPaper: "#091f3d",
  },
  {
    id: "emerald",
    name: "Cyber Emerald QA",
    desc: "Verdes esmeralda y menta para ambientes de testing seguro.",
    primaryLight: "#00796B",
    primaryDark: "#80CBC4",
    secondary: "#FFB300",
    darkBackground: "#061a14",
    darkPaper: "#0e2920",
  },
  {
    id: "indigo",
    name: "Modern Indigo",
    desc: "Estética contemporánea con índigo y acentos magenta.",
    primaryLight: "#3F51B5",
    primaryDark: "#9FA8DA",
    secondary: "#FF4081",
    darkBackground: "#0e111a",
    darkPaper: "#171c2b",
  },
  {
    id: "slate",
    name: "Minimal Slate",
    desc: "Paleta neutra ejecutiva con acentos ámbar cálidos.",
    primaryLight: "#2C3E50",
    primaryDark: "#BDC3C7",
    secondary: "#E67E22",
    darkBackground: "#121212",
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
    "2. PRESETS TEMÁTICOS: Haz clic en cualquiera de las tarjetas temáticas para cargar una combinación cromática institucional validada al instante.",
    "3. AFINACIÓN DE COLOR: Modifica libremente los códigos HEX de los colores Primario (Claro/Oscuro), Secundario y Fondos para adaptarlos a tu preferencia.",
    "4. FAMILIA Y CURVATURA: Escoge la fuente tipográfica deseada y el radio de curvatura de bordes (desde bordes rectos de 4px hasta redondeados de 16px).",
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

export default function ConfiguracionVisual() {
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";

  const { mode, setMode, toggleMode, visualConfig, updateVisualConfig, resetVisualConfig } =
    useContext(ThemeModeContext);

  const [activeTab, setActiveTab] = useState(0);
  const [helpOpen, setHelpOpen] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  const notifyChange = (msg) => {
    setSuccessMessage(msg);
    setTimeout(() => setSuccessMessage(""), 3500);
  };

  const handleApplyPreset = (preset) => {
    updateVisualConfig({
      primaryColorLight: preset.primaryLight,
      primaryColorDark: preset.primaryDark,
      secondaryColor: preset.secondary,
      darkBackground: preset.darkBackground,
      darkPaper: preset.darkPaper,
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
  const currentSecondary = visualConfig.secondaryColor || defaultColors.amarillo;
  const currentBg = isDark
    ? visualConfig.darkBackground || "#0A0A0A"
    : "#FFFFFF";
  const currentSurface = isDark
    ? visualConfig.darkPaper || "#121212"
    : "#FFFFFF";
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
              {PALETTE_PRESETS.map((preset) => (
                <Grid size={{ xs: 12, sm: 6, md: 4 }} key={preset.id}>
                  <Card
                    variant="outlined"
                    onClick={() => handleApplyPreset(preset)}
                    sx={{
                      borderRadius: 2.5,
                      cursor: "pointer",
                      height: "100%",
                      transition: "all 0.2s ease",
                      border: "1px solid",
                      borderColor: "divider",
                      "&:hover": {
                        borderColor: "primary.main",
                        transform: "translateY(-3px)",
                        boxShadow: "0 6px 20px rgba(0,0,0,0.12)",
                      },
                    }}
                  >
                    <CardActionArea sx={{ p: 2, height: "100%", display: "flex", flexDirection: "column", alignItems: "flex-start", justifyContent: "space-between" }}>
                      <Box sx={{ width: "100%" }}>
                        <Typography variant="subtitle2" fontWeight={700} gutterBottom>
                          {preset.name}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 1.5, minHeight: 32 }}>
                          {preset.desc}
                        </Typography>
                      </Box>

                      {/* MUESTRAS DE COLOR DEL PRESET */}
                      <Stack direction="row" spacing={1} sx={{ width: "100%" }}>
                        <Tooltip title={`Primario Claro: ${preset.primaryLight}`}>
                          <Box sx={{ flexGrow: 1, height: 26, borderRadius: 1, bgcolor: preset.primaryLight, border: "1px solid rgba(0,0,0,0.1)" }} />
                        </Tooltip>
                        <Tooltip title={`Primario Oscuro: ${preset.primaryDark}`}>
                          <Box sx={{ flexGrow: 1, height: 26, borderRadius: 1, bgcolor: preset.primaryDark, border: "1px solid rgba(0,0,0,0.1)" }} />
                        </Tooltip>
                        <Tooltip title={`Secundario / Acento: ${preset.secondary}`}>
                          <Box sx={{ flexGrow: 1, height: 26, borderRadius: 1, bgcolor: preset.secondary, border: "1px solid rgba(0,0,0,0.1)" }} />
                        </Tooltip>
                        <Tooltip title={`Fondo Oscuro: ${preset.darkBackground}`}>
                          <Box sx={{ flexGrow: 1, height: 26, borderRadius: 1, bgcolor: preset.darkBackground, border: "1px solid rgba(255,255,255,0.2)" }} />
                        </Tooltip>
                      </Stack>
                    </CardActionArea>
                  </Card>
                </Grid>
              ))}
            </Grid>
          </Paper>

          {/* AJUSTE FINO MANUAL DE COLORES */}
          <Paper elevation={2} sx={{ p: 3, borderRadius: 3 }}>
            <Typography variant="subtitle1" fontWeight={700} color="primary" gutterBottom sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <TuneIcon fontSize="small" /> Ajuste Fino de Tokens Cromáticos (HEX)
            </Typography>
            <Typography variant="body2" color="text.secondary" mb={2.5}>
              Personaliza individualmente los valores hexadecimales para cada función del sistema.
            </Typography>

            <Grid container spacing={2.5}>
              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                <Stack spacing={1}>
                  <Typography variant="caption" fontWeight={700}>
                    Primario (Modo Claro)
                  </Typography>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <input
                      type="color"
                      value={visualConfig.primaryColorLight || defaultColors.azul}
                      onChange={(e) => updateVisualConfig({ primaryColorLight: e.target.value })}
                      style={{ width: 44, height: 40, border: "none", borderRadius: 8, cursor: "pointer", background: "none" }}
                    />
                    <TextField
                      size="small"
                      fullWidth
                      value={visualConfig.primaryColorLight || defaultColors.azul}
                      onChange={(e) => updateVisualConfig({ primaryColorLight: e.target.value })}
                    />
                  </Stack>
                </Stack>
              </Grid>

              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                <Stack spacing={1}>
                  <Typography variant="caption" fontWeight={700}>
                    Primario (Modo Oscuro)
                  </Typography>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <input
                      type="color"
                      value={visualConfig.primaryColorDark || defaultColors.celeste}
                      onChange={(e) => updateVisualConfig({ primaryColorDark: e.target.value })}
                      style={{ width: 44, height: 40, border: "none", borderRadius: 8, cursor: "pointer", background: "none" }}
                    />
                    <TextField
                      size="small"
                      fullWidth
                      value={visualConfig.primaryColorDark || defaultColors.celeste}
                      onChange={(e) => updateVisualConfig({ primaryColorDark: e.target.value })}
                    />
                  </Stack>
                </Stack>
              </Grid>

              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                <Stack spacing={1}>
                  <Typography variant="caption" fontWeight={700}>
                    Secundario / Acento
                  </Typography>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <input
                      type="color"
                      value={visualConfig.secondaryColor || defaultColors.amarillo}
                      onChange={(e) => updateVisualConfig({ secondaryColor: e.target.value })}
                      style={{ width: 44, height: 40, border: "none", borderRadius: 8, cursor: "pointer", background: "none" }}
                    />
                    <TextField
                      size="small"
                      fullWidth
                      value={visualConfig.secondaryColor || defaultColors.amarillo}
                      onChange={(e) => updateVisualConfig({ secondaryColor: e.target.value })}
                    />
                  </Stack>
                </Stack>
              </Grid>

              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                <Stack spacing={1}>
                  <Typography variant="caption" fontWeight={700}>
                    Fondo (Modo Oscuro)
                  </Typography>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <input
                      type="color"
                      value={visualConfig.darkBackground || "#0A0A0A"}
                      onChange={(e) => updateVisualConfig({ darkBackground: e.target.value })}
                      style={{ width: 44, height: 40, border: "none", borderRadius: 8, cursor: "pointer", background: "none" }}
                    />
                    <TextField
                      size="small"
                      fullWidth
                      value={visualConfig.darkBackground || "#0A0A0A"}
                      onChange={(e) => updateVisualConfig({ darkBackground: e.target.value })}
                    />
                  </Stack>
                </Stack>
              </Grid>
            </Grid>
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
            <Typography variant="subtitle1" fontWeight={700} color="primary" gutterBottom sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <TextFieldsIcon fontSize="small" /> Familia Tipográfica de Interfaz
            </Typography>
            <Typography variant="body2" color="text.secondary" mb={2.5}>
              Ajusta la fuente del sistema para mejorar la comodidad visual en lectura de datos.
            </Typography>

            <Grid container spacing={2}>
              {FONT_OPTIONS.map((f) => {
                const isSelected = (visualConfig.fontFamily || "Roboto, sans-serif") === f.id;
                return (
                  <Grid size={{ xs: 12, sm: 6, md: 4 }} key={f.id}>
                    <Card
                      variant="outlined"
                      onClick={() => updateVisualConfig({ fontFamily: f.id })}
                      sx={{
                        borderRadius: 2.5,
                        cursor: "pointer",
                        border: isSelected ? "2px solid" : "1px solid",
                        borderColor: isSelected ? "primary.main" : "divider",
                        bgcolor: isSelected ? (isDark ? "rgba(132,207,237,0.08)" : "rgba(0,92,162,0.06)") : "background.paper",
                        transition: "all 0.2s ease",
                      }}
                    >
                      <CardActionArea sx={{ p: 2 }}>
                        <Stack direction="row" justifyContent="space-between" alignItems="center">
                          <Typography variant="subtitle1" sx={{ fontFamily: f.id, fontWeight: 700 }}>
                            {f.name}
                          </Typography>
                          {isSelected && <CheckCircleIcon color="primary" fontSize="small" />}
                        </Stack>
                        <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.5 }}>
                          {f.desc}
                        </Typography>
                      </CardActionArea>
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
            <Typography variant="subtitle1" fontWeight={700} color="primary" gutterBottom sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <ContrastIcon fontSize="small" /> Visualizador Dinámico de la Regla 60-30-10
            </Typography>
            <Typography variant="body2" color="text.secondary" mb={3}>
              Composición armónica del espacio visual activo en {isDark ? "Modo Oscuro" : "Modo Claro"}.
            </Typography>

            {/* BARRA GRÁFICA MULTICOLOR INTERACTIVA */}
            <Box sx={{ width: "100%", height: 38, borderRadius: 2, overflow: "hidden", display: "flex", border: "1px solid", borderColor: "divider", mb: 3 }}>
              {/* 60% DOMINANTE */}
              <Tooltip title={`60% Color Dominante (Fondo Base): ${currentBg}`}>
                <Box
                  sx={{
                    width: "60%",
                    bgcolor: currentBg,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    borderRight: "2px solid rgba(128,128,128,0.25)",
                    cursor: "pointer",
                  }}
                >
                  <Typography variant="caption" sx={{ fontWeight: 800, color: isDark ? "#FFFFFF" : "#1A1A1A", letterSpacing: 0.5 }}>
                    60% BASE ({currentBg})
                  </Typography>
                </Box>
              </Tooltip>

              {/* 30% ESTRUCTURAL */}
              <Tooltip title={`30% Estructural (Superficies y Textos): ${currentSurface}`}>
                <Box
                  sx={{
                    width: "30%",
                    bgcolor: isDark ? "#1E1E1E" : "#E2E8F0",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    borderRight: "2px solid rgba(128,128,128,0.25)",
                    cursor: "pointer",
                  }}
                >
                  <Typography variant="caption" sx={{ fontWeight: 800, color: isDark ? "#FFFFFF" : "#1A1A1A", letterSpacing: 0.5 }}>
                    30% ESTRUCTURAL
                  </Typography>
                </Box>
              </Tooltip>

              {/* 10% ACENTO */}
              <Tooltip title={`10% Acento Focal (Acciones y Estados): ${currentPrimary}`}>
                <Box
                  sx={{
                    width: "10%",
                    bgcolor: currentPrimary,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                  }}
                >
                  <Typography variant="caption" sx={{ fontWeight: 800, color: isDark ? "#000000" : "#FFFFFF", fontSize: "0.7rem" }}>
                    10%
                  </Typography>
                </Box>
              </Tooltip>
            </Box>

            {/* DESGLOSE EN TARJETAS DE LOS 3 SEGMENTOS */}
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, md: 4 }}>
                <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                  <Stack direction="row" spacing={1.5} alignItems="center" mb={1}>
                    <Box sx={{ width: 18, height: 18, borderRadius: "50%", bgcolor: currentBg, border: "1px solid rgba(0,0,0,0.2)" }} />
                    <Typography variant="subtitle2" fontWeight={700}>
                      60% — Base / Lienzo
                    </Typography>
                  </Stack>
                  <Typography variant="caption" color="text.secondary">
                    Fondo principal neutro ({currentBg}). Proporciona calma visual y evita saturación de color en lecturas prolongadas.
                  </Typography>
                </Paper>
              </Grid>

              <Grid size={{ xs: 12, md: 4 }}>
                <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                  <Stack direction="row" spacing={1.5} alignItems="center" mb={1}>
                    <Box sx={{ width: 18, height: 18, borderRadius: "50%", bgcolor: isDark ? "#1E1E1E" : "#E2E8F0", border: "1px solid rgba(0,0,0,0.2)" }} />
                    <Typography variant="subtitle2" fontWeight={700}>
                      30% — Estructura
                    </Typography>
                  </Stack>
                  <Typography variant="caption" color="text.secondary">
                    Tarjetas elevadas, divisores y texto secundario. Da jerarquía visual y delimita los componentes de pantalla.
                  </Typography>
                </Paper>
              </Grid>

              <Grid size={{ xs: 12, md: 4 }}>
                <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                  <Stack direction="row" spacing={1.5} alignItems="center" mb={1}>
                    <Box sx={{ width: 18, height: 18, borderRadius: "50%", bgcolor: currentPrimary, border: "1px solid rgba(0,0,0,0.2)" }} />
                    <Typography variant="subtitle2" fontWeight={700}>
                      10% — Acento Focal
                    </Typography>
                  </Stack>
                  <Typography variant="caption" color="text.secondary">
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
