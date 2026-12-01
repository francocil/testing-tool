// ============================================================
//  USER ACTIVITY TREND CHART - EVOLUCIÓN TEMPORAL DE ACTIVIDAD
//  ✔ Tasa de accesos y operaciones por fecha (Login, Create, Update, Delete)
//  ✔ Recharts AreaChart con gradientes suaves
//  ✔ Compatible con modo Claro y Oscuro (Glassmorphic)
// ============================================================

import React from "react";
import { Paper, Typography, Box, useTheme, Chip, Stack } from "@mui/material";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";

export default function UserActivityTrendChart({ data = [], dias = 30 }) {
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";

  const background = isDark ? "rgba(18,22,28,0.75)" : "rgba(255,255,255,0.85)";
  const titleColor = isDark ? "#84CFED" : "#005CA2";
  const gridColor = isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)";

  const isEmpty = !Array.isArray(data) || data.length === 0;

  // Formatear datos para visualización legible
  const formattedData = (data || []).map((item) => ({
    ...item,
    fechaCorta: item.fecha ? item.fecha.substring(5) : "—",
    fechaCompleta: item.fecha || "—",
    logins: Number(item.login || 0),
    creaciones: Number(item.create || 0),
    modificaciones: Number(item.update || 0),
    eliminaciones: Number(item.delete || 0),
    total: Number(item.total || 0),
  }));

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const row = payload[0].payload;
      return (
        <Paper
          elevation={5}
          sx={{
            p: 1.5,
            borderRadius: 2,
            background: isDark ? "rgba(15,23,42,0.95)" : "rgba(255,255,255,0.98)",
            backdropFilter: "blur(12px)",
            border: isDark ? "1px solid rgba(255,255,255,0.12)" : "1px solid rgba(0,0,0,0.1)",
            boxShadow: isDark ? "0 8px 30px rgba(0,0,0,0.6)" : "0 8px 20px rgba(0,0,0,0.12)",
          }}
        >
          <Typography variant="caption" display="block" color="text.secondary" fontWeight={700} mb={1}>
            📅 {row.fechaCompleta}
          </Typography>
          <Stack spacing={0.5}>
            <Box sx={{ display: "flex", justifyContent: "space-between", gap: 2 }}>
              <Typography variant="caption" sx={{ color: "#0288D1", fontWeight: 700 }}>
                ● Modificaciones (UPDATE):
              </Typography>
              <Typography variant="caption" fontWeight={700}>
                {row.modificaciones}
              </Typography>
            </Box>
            <Box sx={{ display: "flex", justifyContent: "space-between", gap: 2 }}>
              <Typography variant="caption" sx={{ color: "#8E24AA", fontWeight: 700 }}>
                ● Inicios de Sesión (LOGIN):
              </Typography>
              <Typography variant="caption" fontWeight={700}>
                {row.logins}
              </Typography>
            </Box>
            <Box sx={{ display: "flex", justifyContent: "space-between", gap: 2 }}>
              <Typography variant="caption" sx={{ color: "#2E7D32", fontWeight: 700 }}>
                ● Creaciones (CREATE):
              </Typography>
              <Typography variant="caption" fontWeight={700}>
                {row.creaciones}
              </Typography>
            </Box>
            <Box sx={{ display: "flex", justifyContent: "space-between", gap: 2 }}>
              <Typography variant="caption" sx={{ color: "#D32F2F", fontWeight: 700 }}>
                ● Bajas (DELETE):
              </Typography>
              <Typography variant="caption" fontWeight={700}>
                {row.eliminaciones}
              </Typography>
            </Box>
            <Box sx={{ borderTop: "1px dashed rgba(128,128,128,0.3)", pt: 0.5, mt: 0.5, display: "flex", justifyContent: "space-between" }}>
              <Typography variant="caption" fontWeight={800} color="text.primary">
                Total Operaciones:
              </Typography>
              <Typography variant="caption" fontWeight={800} color="primary.main">
                {row.total}
              </Typography>
            </Box>
          </Stack>
        </Paper>
      );
    }
    return null;
  };

  return (
    <Paper
      elevation={2}
      sx={{
        p: { xs: 2, sm: 3 },
        borderRadius: 3,
        background,
        backdropFilter: "blur(12px)",
        border: isDark ? "1px solid rgba(255,255,255,0.08)" : "1px solid rgba(0,0,0,0.05)",
        height: "100%",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2, flexWrap: "wrap", gap: 1 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <TrendingUpIcon sx={{ color: titleColor }} />
          <Typography variant="h6" sx={{ fontWeight: 700, color: titleColor }}>
            Tasa de Accesos y Evolución Operativa
          </Typography>
        </Box>
        <Chip
          label={`Período: ${dias ? `${dias} días` : "Histórico completo"}`}
          size="small"
          sx={{ fontWeight: 600, bgcolor: isDark ? "rgba(132,207,237,0.15)" : "rgba(0,92,162,0.08)", color: titleColor }}
        />
      </Box>

      {isEmpty ? (
        <Box sx={{ py: 8, textAlign: "center", color: "text.secondary", flexGrow: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Typography variant="body2">No se registran eventos de actividad en el período seleccionado.</Typography>
        </Box>
      ) : (
        <Box sx={{ width: "100%", height: 320, flexGrow: 1 }}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={formattedData} margin={{ top: 10, right: 20, left: -15, bottom: 0 }}>
              <defs>
                <linearGradient id="colorUpdate" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0288D1" stopOpacity={0.6} />
                  <stop offset="95%" stopColor="#0288D1" stopOpacity={0.0} />
                </linearGradient>
                <linearGradient id="colorLogin" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#8E24AA" stopOpacity={0.5} />
                  <stop offset="95%" stopColor="#8E24AA" stopOpacity={0.0} />
                </linearGradient>
                <linearGradient id="colorCreate" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#2E7D32" stopOpacity={0.5} />
                  <stop offset="95%" stopColor="#2E7D32" stopOpacity={0.0} />
                </linearGradient>
                <linearGradient id="colorDelete" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#D32F2F" stopOpacity={0.5} />
                  <stop offset="95%" stopColor="#D32F2F" stopOpacity={0.0} />
                </linearGradient>
              </defs>

              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
              <XAxis dataKey="fechaCorta" stroke={isDark ? "#94A3B8" : "#64748B"} fontSize={12} tickLine={false} />
              <YAxis stroke={isDark ? "#94A3B8" : "#64748B"} fontSize={12} allowDecimals={false} />
              <Tooltip content={<CustomTooltip />} />
              <Legend
                verticalAlign="top"
                align="right"
                iconType="circle"
                wrapperStyle={{ paddingBottom: 10, fontSize: "12px" }}
              />

              <Area
                type="monotone"
                dataKey="modificaciones"
                name="Updates"
                stroke="#0288D1"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#colorUpdate)"
              />
              <Area
                type="monotone"
                dataKey="logins"
                name="Logins"
                stroke="#8E24AA"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#colorLogin)"
              />
              <Area
                type="monotone"
                dataKey="creaciones"
                name="Creates"
                stroke="#2E7D32"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#colorCreate)"
              />
              <Area
                type="monotone"
                dataKey="eliminaciones"
                name="Deletes"
                stroke="#D32F2F"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#colorDelete)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </Box>
      )}
    </Paper>
  );
}

