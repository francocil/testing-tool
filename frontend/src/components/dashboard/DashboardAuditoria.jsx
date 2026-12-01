// ============================================================
//  DASHBOARD AUDITORIA - LISTADO INSTITUCIONAL DE AUDITORÍAS
// ============================================================
//
// Este componente muestra las auditorías más recientes:
//
// ✔ id
// ✔ usuario_id
// ✔ accion
// ✔ entidad_tipo
// ✔ entidad_id
// ✔ fecha
//
// Características:
//
// ✔ Glassmorphism institucional
// ✔ Compatible con modo claro/oscuro
// ✔ Manejo seguro cuando data está vacía
// ✔ Reutilizable en cualquier parte del sistema
//
// Props:
// - audits: [{ id, usuario_id, accion, entidad_tipo, entidad_id, fecha }]
//
// ============================================================

import { Paper, Typography, Box, useTheme, Divider } from "@mui/material";

export default function DashboardAuditoria({ audits = [] }) {
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";

  const background = isDark
    ? "rgba(42,49,57,0.35)"
    : "rgba(255,255,255,0.55)";

  const titleColor = isDark ? "#84CFED" : "#005CA2";
  const textColor = isDark ? "#D0E8F2" : "#003B70";

  const isEmpty = !Array.isArray(audits) || audits.length === 0;

  return (
    <Paper
      sx={{
        p: 3,
        borderRadius: 3,
        background,
        backdropFilter: "blur(10px)",
        WebkitBackdropFilter: "blur(10px)",
        border: isDark ? "1px solid rgba(255,255,255,0.12)" : "none",
      }}
    >
      {/* Título */}
      <Typography
        variant="h5"
        sx={{
          mb: 2,
          fontWeight: 600,
          color: titleColor,
        }}
      >
        Auditorías Recientes
      </Typography>

      {isEmpty ? (
        <Box sx={{ opacity: 0.8, color: textColor, py: 2 }}>
          <Typography variant="body2">
            No hay auditorías registradas.
          </Typography>
        </Box>
      ) : (
        <Box>
          {audits.map((a, index) => (
            <Box key={a.id} sx={{ py: 1 }}>
              <Typography sx={{ fontWeight: 600, color: textColor }}>
                #{index + 1} — {a.accion}
              </Typography>

              <Typography sx={{ opacity: 0.9, color: textColor }}>
                Usuario: {a.usuario_id}
              </Typography>

              <Typography sx={{ opacity: 0.9, color: textColor }}>
                Entidad: {a.entidad_tipo} (ID: {a.entidad_id})
              </Typography>

              <Typography sx={{ opacity: 0.9, color: textColor }}>
                Fecha: {new Date(a.fecha).toLocaleString()}
              </Typography>

              <Divider sx={{ my: 1, opacity: 0.3 }} />
            </Box>
          ))}
        </Box>
      )}
    </Paper>
  );
}
