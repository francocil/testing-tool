// ============================================================
//  ENTITY INTERACTION BAR CHART - INTERACCIÓN CON ENTIDADES
//  ✔ Desglose de operaciones CRUD sobre Casos de Prueba, Módulos y Proyectos
//  ✔ Recharts BarChart agrupado con Tooltip Glassmorphic
//  ✔ Compatible con modo Claro y Oscuro
// ============================================================

import React from "react";
import { Paper, Typography, Box, useTheme, Chip, Stack } from "@mui/material";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import AccountTreeIcon from "@mui/icons-material/AccountTree";

export default function EntityInteractionBarChart({ data = [] }) {
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";

  const background = isDark ? "rgba(18,22,28,0.75)" : "rgba(255,255,255,0.85)";
  const titleColor = isDark ? "#84CFED" : "#005CA2";
  const gridColor = isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)";

  const isEmpty =
    !Array.isArray(data) ||
    data.length === 0 ||
    data.every((d) => (d.total || 0) === 0);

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
            🎯 {row.nombre || label}
          </Typography>
          <Stack spacing={0.5}>
            <Box sx={{ display: "flex", justifyContent: "space-between", gap: 2 }}>
              <Typography variant="caption" sx={{ color: "#0288D1", fontWeight: 700 }}>
                ● Modificaciones:
              </Typography>
              <Typography variant="caption" fontWeight={700}>
                {row.update}
              </Typography>
            </Box>
            <Box sx={{ display: "flex", justifyContent: "space-between", gap: 2 }}>
              <Typography variant="caption" sx={{ color: "#2E7D32", fontWeight: 700 }}>
                ● Creaciones:
              </Typography>
              <Typography variant="caption" fontWeight={700}>
                {row.create}
              </Typography>
            </Box>
            <Box sx={{ display: "flex", justifyContent: "space-between", gap: 2 }}>
              <Typography variant="caption" sx={{ color: "#D32F2F", fontWeight: 700 }}>
                ● Bajas:
              </Typography>
              <Typography variant="caption" fontWeight={700}>
                {row.delete}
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
          <AccountTreeIcon sx={{ color: titleColor }} />
          <Typography variant="h6" sx={{ fontWeight: 700, color: titleColor }}>
            Interacción con Casos de Prueba, Módulos y Proyectos
          </Typography>
        </Box>
        <Chip
          label="Operaciones CRUD"
          size="small"
          sx={{ fontWeight: 600, bgcolor: isDark ? "rgba(132,207,237,0.15)" : "rgba(0,92,162,0.08)", color: titleColor }}
        />
      </Box>

      {isEmpty ? (
        <Box sx={{ py: 8, textAlign: "center", color: "text.secondary", flexGrow: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Typography variant="body2">No hay operaciones registradas sobre las entidades evaluadas.</Typography>
        </Box>
      ) : (
        <Box sx={{ width: "100%", height: 320, flexGrow: 1 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 10, right: 20, left: -15, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
              <XAxis dataKey="nombre" stroke={isDark ? "#94A3B8" : "#64748B"} fontSize={11} tickLine={false} interval={0} />
              <YAxis stroke={isDark ? "#94A3B8" : "#64748B"} fontSize={12} allowDecimals={false} />
              <Tooltip content={<CustomTooltip />} />
              <Legend
                verticalAlign="top"
                align="right"
                iconType="circle"
                wrapperStyle={{ paddingBottom: 10, fontSize: "12px" }}
              />

              <Bar dataKey="create" name="Creaciones" fill="#2E7D32" radius={[4, 4, 0, 0]} />
              <Bar dataKey="update" name="Modificaciones" fill="#0288D1" radius={[4, 4, 0, 0]} />
              <Bar dataKey="delete" name="Bajas" fill="#D32F2F" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Box>
      )}
    </Paper>
  );
}

