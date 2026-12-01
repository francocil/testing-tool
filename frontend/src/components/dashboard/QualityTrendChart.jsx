// ============================================================
//  QUALITY TREND CHART - ÁREA APILADA (STACKED AREA CHART) PRO ULTRA
//  ✔ Recharts AreaChart con Gradientes
//  ✔ Visualización de Éxito (OK) vs. Fallos (Error) / Índice de Calidad
//  ✔ Tooltip Flotante Glassmorphic
// ============================================================

import { Paper, Typography, useTheme, Box } from "@mui/material";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from "recharts";

export default function QualityTrendChart({ data = [] }) {
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";

  const background = isDark
    ? "rgba(15,15,15,0.85)"
    : "rgba(255,255,255,0.85)";

  const titleColor = isDark ? "#84CFED" : "#005CA2";
  const gridColor = isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)";

  // Transformar datos para soportar tanto formato de índice simple como métricas apiladas
  const formattedData = (data || []).map((item) => {
    const indice = parseFloat(item.indice || item.porcentaje || 0);
    const ok = item.ok ?? item.exitosos ?? Math.round((indice / 100) * (item.total || 10));
    const error = item.error ?? item.fallidos ?? Math.max(0, (item.total || 10) - ok);

    return {
      fecha: item.fecha ? String(item.fecha).substring(5) : "—",
      fechaFull: item.fecha || "—",
      indice: indice,
      ok: ok,
      error: error,
    };
  });

  // Custom Glassmorphic Tooltip (Task 137)
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const row = payload[0].payload;
      return (
        <Paper
          elevation={4}
          sx={{
            p: 1.5,
            borderRadius: 2,
            background: isDark ? "rgba(20,20,20,0.92)" : "rgba(255,255,255,0.95)",
            backdropFilter: "blur(12px)",
            WebkitBackdropFilter: "blur(12px)",
            border: isDark ? "1px solid rgba(255,255,255,0.15)" : "1px solid rgba(0,0,0,0.1)",
            boxShadow: isDark ? "0 8px 30px rgba(0,0,0,0.5)" : "0 8px 20px rgba(0,0,0,0.12)",
          }}
        >
          <Typography variant="caption" display="block" color="text.secondary" fontWeight={700} mb={0.5}>
            📅 {row.fechaFull || label}
          </Typography>
          <Typography variant="body2" fontWeight={700} color="primary" sx={{ color: "#2E7D32" }}>
            ● Casos Exitosos (OK): {row.ok}
          </Typography>
          <Typography variant="body2" fontWeight={700} color="error" sx={{ color: "#D32F2F" }}>
            ● Casos Fallidos (Error): {row.error}
          </Typography>
          <Typography variant="caption" fontWeight={700} display="block" sx={{ mt: 0.5, color: titleColor }}>
            Tasa de Aceptación: {row.indice.toFixed(1)}%
          </Typography>
        </Paper>
      );
    }
    return null;
  };

  return (
    <Paper
      elevation={3}
      sx={{
        p: 3,
        borderRadius: 3,
        background,
        backdropFilter: "blur(10px)",
        WebkitBackdropFilter: "blur(10px)",
        border: isDark ? "1px solid rgba(255,255,255,0.12)" : "none",
      }}
    >
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
        <Typography variant="h6" sx={{ fontWeight: 700, color: titleColor }}>
          📈 Tendencia de Calidad e Índice de Éxito (Área Apilada)
        </Typography>
        <Typography variant="caption" color="text.secondary">
          Últimos 30 días de ejecuciones
        </Typography>
      </Box>

      {formattedData.length === 0 ? (
        <Box sx={{ py: 6, textAlign: "center", opacity: 0.7 }}>
          <Typography variant="body2" color="text.secondary">
            No se registran datos suficientes en el periodo seleccionado para generar el gráfico de áreas apiladas.
          </Typography>
        </Box>
      ) : (
        <ResponsiveContainer width="100%" height={320}>
          <AreaChart data={formattedData} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
            <defs>
              <linearGradient id="gradientOk" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#2E7D32" stopOpacity={0.8} />
                <stop offset="95%" stopColor="#2E7D32" stopOpacity={0.1} />
              </linearGradient>
              <linearGradient id="gradientError" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#D32F2F" stopOpacity={0.8} />
                <stop offset="95%" stopColor="#D32F2F" stopOpacity={0.1} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
            <XAxis dataKey="fecha" stroke={isDark ? "#84CFED" : "#555"} tick={{ fontSize: 12 }} />
            <YAxis stroke={isDark ? "#84CFED" : "#555"} tick={{ fontSize: 12 }} />
            <Tooltip content={<CustomTooltip />} />
            <Legend verticalAlign="top" height={36} />
            <Area
              type="monotone"
              dataKey="ok"
              name="Casos Exitosos (OK)"
              stackId="1"
              stroke="#2E7D32"
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#gradientOk)"
            />
            <Area
              type="monotone"
              dataKey="error"
              name="Casos Fallidos (Error)"
              stackId="1"
              stroke="#D32F2F"
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#gradientError)"
            />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </Paper>
  );
}
