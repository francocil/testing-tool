// cod: frontend\src\components\dashboard\ProjectHealthGauge.jsx
// ============================================================
//  PROJECT HEALTH GAUGE - MEDIDOR DE SALUD SVG COMPACTO PRO ULTRA
//  ✔ Vidrio Unificado ✔ Dial SVG Dinámico ✔ Feedback Semántico
// ============================================================

import { Paper, Typography, Box, useTheme } from "@mui/material";

export default function ProjectHealthGauge({ value = 0 }) {
    const theme = useTheme();
    const isDark = theme.palette.mode === "dark";

    const normalizedValue = Math.min(100, Math.max(0, parseFloat(value || 0)));

    // Determinar colores semánticos institucionales
    const getSemantics = (val) => {
        if (val >= 80) return { color: "#2E7D32", text: "EXCELENTE", desc: "El proyecto se encuentra en un estado óptimo de calidad." };
        if (val >= 50) return { color: "#ED6C02", text: "ADVERTENCIA", desc: "Se detectaron fallos parciales o asserts no conformes." };
        return { color: "#D32F2F", text: "CRÍTICO", desc: "El índice de éxito es inferior al umbral de aceptación." };
    };

    const semantics = getSemantics(normalizedValue);

    // Configuración para el arco circular SVG
    const radius = 60;
    const strokeWidth = 10;
    const circumference = 2 * Math.PI * radius; // ~376.99
    const strokeDashoffset = circumference - (circumference * normalizedValue) / 100;

    return (
        <Paper
            elevation={3}
            sx={{
                p: 3,
                borderRadius: 3,
                textAlign: "center",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "space-between",
                height: "100%",
                minHeight: 320,
                background: isDark ? "rgba(15,15,15,0.85)" : "rgba(255,255,255,0.85)",
                backdropFilter: "blur(10px)",
                border: isDark ? "1px solid rgba(255,255,255,0.1)" : "none",
                transition: "transform 0.25s ease, box-shadow 0.25s ease",
                "&:hover": {
                    transform: "translateY(-3px)",
                    boxShadow: isDark ? "0 8px 30px rgba(0,0,0,0.5)" : "0 8px 25px rgba(0,0,0,0.12)",
                }
            }}
        >
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 1, color: isDark ? "#84CFED" : "#005CA2" }}>
                Salud del Proyecto
            </Typography>

            {/* DIAL SVG ANIMADO */}
            <Box sx={{ position: "relative", width: 150, height: 150, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <svg width="150" height="150" style={{ transform: "rotate(-90deg)" }}>
                    {/* Círculo de Fondo (Track) */}
                    <circle
                        cx="75"
                        cy="75"
                        r={radius}
                        fill="transparent"
                        stroke={isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.06)"}
                        strokeWidth={strokeWidth}
                    />
                    {/* Círculo de Progreso Activo */}
                    <circle
                        cx="75"
                        cy="75"
                        r={radius}
                        fill="transparent"
                        stroke={semantics.color}
                        strokeWidth={strokeWidth}
                        strokeDasharray={circumference}
                        strokeDashoffset={strokeDashoffset}
                        strokeLinecap="round"
                        style={{
                            transition: "stroke-dashoffset 0.8s ease-in-out",
                        }}
                    />
                </svg>
                {/* Texto Central */}
                <Box sx={{ position: "absolute", display: "flex", flexDirection: "column", alignItems: "center" }}>
                    <Typography variant="h4" sx={{ fontWeight: 800, color: semantics.color }}>
                        {normalizedValue.toFixed(1)}%
                    </Typography>
                    <Typography variant="caption" sx={{ fontWeight: 700, letterSpacing: 0.8, opacity: 0.8 }}>
                        ÍNDICE
                    </Typography>
                </Box>
            </Box>

            {/* LEYENDA SEMÁNTICA */}
            <Box sx={{ mt: 1 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 700, color: semantics.color, mb: 0.5 }}>
                    ESTADO: {semantics.text}
                </Typography>
                <Typography variant="caption" color="text.secondary" display="block" sx={{ px: 2, lineHeight: 1.3 }}>
                    {semantics.desc}
                </Typography>
            </Box>
        </Paper>
    );
}
