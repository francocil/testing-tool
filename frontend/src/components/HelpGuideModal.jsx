// ============================================================
//  HELP GUIDE MODAL - COMPONENTE DE AYUDA CONTEXTUAL PRO ULTRA
//  ✔ Estética Glassmorphism PRO ULTRA (Modo Claro / Oscuro)
//  ✔ Los 4 Pilares: Significado, Uso, Dónde usarlo y Ejemplos
//  ✔ Tabs Interactivas + Formato de Código / Ejemplos
// ============================================================

import React, { useState } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Typography,
  Box,
  Stack,
  Button,
  IconButton,
  Chip,
  Divider,
  Tabs,
  Tab,
  Paper,
  useTheme,
  Zoom
} from "@mui/material";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";
import CloseIcon from "@mui/icons-material/Close";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import BuildOutlinedIcon from "@mui/icons-material/BuildOutlined";
import PlaceOutlinedIcon from "@mui/icons-material/PlaceOutlined";
import ScienceOutlinedIcon from "@mui/icons-material/ScienceOutlined";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";

/**
 * Modal genérico y reutilizable de Ayuda Contextual para el módulo de Administración.
 * 
 * Props:
 * @param {boolean} open - Estado de visibilidad del modal.
 * @param {function} onClose - Handler para cerrar el diálogo.
 * @param {string} title - Título de la guía (ej: "Parámetros Globales").
 * @param {string} subtitle - Subtítulo descriptivo de la guía.
 * @param {React.ReactNode} icon - Ícono distintivo para el encabezado.
 * @param {object} data - Contenido estructurado con los 4 pilares:
 *        {
 *          significado: string | ReactNode,
 *          uso: string[] | ReactNode,
 *          donde: string[] | ReactNode,
 *          ejemplos: Array<{ titulo: string, valor: string, desc?: string }> | ReactNode
 *        }
 */
export default function HelpGuideModal({
  open,
  onClose,
  title = "Guía de Ayuda Contextual",
  subtitle = "Manual técnico de configuración e integración",
  icon = <HelpOutlineIcon color="primary" fontSize="large" />,
  data = {}
}) {
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";
  const [activeTab, setActiveTab] = useState(0);

  const glassBg = isDark
    ? "rgba(18, 22, 28, 0.92)"
    : "rgba(255, 255, 255, 0.92)";

  const cardGlass = isDark
    ? "rgba(255, 255, 255, 0.03)"
    : "rgba(0, 92, 162, 0.03)";

  const cardBorder = isDark
    ? "1px solid rgba(255, 255, 255, 0.08)"
    : "1px solid rgba(0, 92, 162, 0.12)";

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="md"
      TransitionComponent={Zoom}
      PaperProps={{
        sx: {
          borderRadius: 3,
          background: glassBg,
          backdropFilter: "blur(16px)",
          WebkitBackdropFilter: "blur(16px)",
          border: isDark ? "1px solid rgba(255, 255, 255, 0.12)" : "1px solid rgba(0, 92, 162, 0.15)",
          boxShadow: isDark
            ? "0 16px 40px rgba(0,0,0,0.6)"
            : "0 16px 40px rgba(0, 92, 162, 0.15)",
          overflow: "hidden"
        }
      }}
    >
      {/* ENCABEZADO MODERNO */}
      <DialogTitle sx={{ p: 2.5, pb: 2, bgcolor: isDark ? "rgba(255,255,255,0.02)" : "rgba(0, 92, 162, 0.04)" }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center">
          <Stack direction="row" spacing={1.5} alignItems="center">
            <Box
              sx={{
                p: 1,
                borderRadius: 2,
                bgcolor: isDark ? "rgba(132, 207, 237, 0.15)" : "rgba(0, 92, 162, 0.1)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center"
              }}
            >
              {icon}
            </Box>
            <Box>
              <Typography variant="h6" fontWeight={700} color={isDark ? "#84CFED" : "#005CA2"}>
                {title}
              </Typography>
              <Typography variant="caption" color="text.secondary" display="block">
                {subtitle}
              </Typography>
            </Box>
          </Stack>

          <IconButton onClick={onClose} size="small" sx={{ opacity: 0.8 }}>
            <CloseIcon fontSize="small" />
          </IconButton>
        </Stack>
      </DialogTitle>

      <Divider />

      {/* PESTAÑAS DE LOS 4 PILARES */}
      <Box sx={{ borderBottom: 1, borderColor: "divider", px: 2, bgcolor: isDark ? "rgba(0,0,0,0.1)" : "rgba(0,0,0,0.01)" }}>
        <Tabs
          value={activeTab}
          onChange={(e, val) => setActiveTab(val)}
          textColor="primary"
          indicatorColor="primary"
          variant="fullWidth"
        >
          <Tab
            icon={<InfoOutlinedIcon fontSize="small" />}
            iconPosition="start"
            label="1. ¿Qué significa?"
            sx={{ fontWeight: 600, fontSize: "0.85rem" }}
          />
          <Tab
            icon={<BuildOutlinedIcon fontSize="small" />}
            iconPosition="start"
            label="2. ¿Cómo se usa?"
            sx={{ fontWeight: 600, fontSize: "0.85rem" }}
          />
          <Tab
            icon={<PlaceOutlinedIcon fontSize="small" />}
            iconPosition="start"
            label="3. ¿Dónde usarlo?"
            sx={{ fontWeight: 600, fontSize: "0.85rem" }}
          />
          <Tab
            icon={<ScienceOutlinedIcon fontSize="small" />}
            iconPosition="start"
            label="4. Ejemplos Prácticos"
            sx={{ fontWeight: 600, fontSize: "0.85rem" }}
          />
        </Tabs>
      </Box>

      {/* CONTENIDO INTERACTIVO POR PILAR */}
      <DialogContent dividers sx={{ p: 3, minHeight: 320 }}>
        {/* PILAR 1: ¿QUÉ SIGNIFICA? */}
        {activeTab === 0 && (
          <Stack spacing={2.5}>
            <Paper elevation={0} sx={{ p: 2.5, borderRadius: 2.5, bgcolor: cardGlass, border: cardBorder }}>
              <Typography variant="subtitle1" fontWeight={700} color="primary" gutterBottom sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <InfoOutlinedIcon fontSize="small" /> Concepto Fundamental
              </Typography>
              <Typography variant="body2" sx={{ lineHeight: 1.7, color: "text.primary" }}>
                {data.significado || "No se ha provisto una definición conceptual para este componente."}
              </Typography>
            </Paper>
          </Stack>
        )}

        {/* PILAR 2: ¿CÓMO SE USA? */}
        {activeTab === 1 && (
          <Stack spacing={2}>
            <Typography variant="subtitle2" fontWeight={700} color="primary" sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <BuildOutlinedIcon fontSize="small" /> Guía Operativa Paso a Paso:
            </Typography>

            {Array.isArray(data.uso) ? (
              data.uso.map((paso, idx) => (
                <Paper key={idx} elevation={0} sx={{ p: 2, borderRadius: 2, bgcolor: cardGlass, border: cardBorder }}>
                  <Stack direction="row" spacing={1.5} alignItems="flex-start">
                    <Chip
                      label={idx + 1}
                      size="small"
                      color="primary"
                      sx={{ fontWeight: 700, height: 22, minWidth: 22, borderRadius: "50%" }}
                    />
                    <Typography variant="body2" sx={{ lineHeight: 1.6, pt: 0.2 }}>
                      {paso}
                    </Typography>
                  </Stack>
                </Paper>
              ))
            ) : (
              <Paper elevation={0} sx={{ p: 2.5, borderRadius: 2.5, bgcolor: cardGlass, border: cardBorder }}>
                <Typography variant="body2" sx={{ lineHeight: 1.7 }}>
                  {data.uso || "Consulte las instrucciones operativas estándar de la herramienta."}
                </Typography>
              </Paper>
            )}
          </Stack>
        )}

        {/* PILAR 3: ¿DÓNDE USARLO? */}
        {activeTab === 2 && (
          <Stack spacing={2}>
            <Typography variant="subtitle2" fontWeight={700} color="primary" sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <PlaceOutlinedIcon fontSize="small" /> Alcance e Impacto en el Sistema:
            </Typography>

            {Array.isArray(data.donde) ? (
              data.donde.map((item, idx) => (
                <Paper key={idx} elevation={0} sx={{ p: 2, borderRadius: 2, bgcolor: cardGlass, border: cardBorder }}>
                  <Stack direction="row" spacing={1.5} alignItems="center">
                    <CheckCircleOutlineIcon color="success" fontSize="small" />
                    <Typography variant="body2" fontWeight={600}>
                      {item}
                    </Typography>
                  </Stack>
                </Paper>
              ))
            ) : (
              <Paper elevation={0} sx={{ p: 2.5, borderRadius: 2.5, bgcolor: cardGlass, border: cardBorder }}>
                <Typography variant="body2" sx={{ lineHeight: 1.7 }}>
                  {data.donde || "Aplica transversalmente en el Panel de Administración de la plataforma."}
                </Typography>
              </Paper>
            )}
          </Stack>
        )}

        {/* PILAR 4: EJEMPLOS PRÁCTICOS */}
        {activeTab === 3 && (
          <Stack spacing={2}>
            <Typography variant="subtitle2" fontWeight={700} color="primary" sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <ScienceOutlinedIcon fontSize="small" /> Caso Prácticos e Ilustrativos:
            </Typography>

            {Array.isArray(data.ejemplos) ? (
              data.ejemplos.map((ej, idx) => (
                <Paper key={idx} elevation={0} sx={{ p: 2, borderRadius: 2, bgcolor: cardGlass, border: cardBorder }}>
                  <Stack spacing={1}>
                    <Stack direction="row" justifyContent="space-between" alignItems="center">
                      <Typography variant="subtitle2" fontWeight={700} color="primary">
                        {ej.titulo}
                      </Typography>
                      {ej.categoria && (
                        <Chip label={ej.categoria} size="small" variant="outlined" color="info" sx={{ height: 20, fontSize: "0.65rem" }} />
                      )}
                    </Stack>

                    {ej.desc && (
                      <Typography variant="caption" color="text.secondary">
                        {ej.desc}
                      </Typography>
                    )}

                    <Box sx={{ p: 1.5, bgcolor: isDark ? "#121212" : "#f5f7fa", borderRadius: 1.5, border: "1px solid rgba(0,0,0,0.08)" }}>
                      <pre style={{ margin: 0, fontSize: "0.82rem", fontFamily: "monospace", color: isDark ? "#84CFED" : "#005CA2", whiteSpace: "pre-wrap", wordBreak: "break-all" }}>
                        {ej.valor}
                      </pre>
                    </Box>
                  </Stack>
                </Paper>
              ))
            ) : (
              <Paper elevation={0} sx={{ p: 2.5, borderRadius: 2.5, bgcolor: cardGlass, border: cardBorder }}>
                <Typography variant="body2" sx={{ lineHeight: 1.7 }}>
                  {data.ejemplos || "No se registraron ejemplos específicos para esta configuración."}
                </Typography>
              </Paper>
            )}
          </Stack>
        )}
      </DialogContent>

      <Divider />

      {/* ACCIONES */}
      <DialogActions sx={{ p: 2, bgcolor: isDark ? "rgba(0,0,0,0.2)" : "rgba(0,0,0,0.02)" }}>
        <Button onClick={onClose} variant="contained" color="primary" sx={{ borderRadius: 2, px: 3, fontWeight: 600 }}>
          Entendido
        </Button>
      </DialogActions>
    </Dialog>
  );
}
