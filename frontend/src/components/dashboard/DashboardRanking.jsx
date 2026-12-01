// ============================================================
//  DASHBOARD RANKING - RANKING INSTITUCIONAL DE ACTIVIDAD
// ============================================================
//
// Este componente muestra:
//
// ✔ Ranking de proyectos por cantidad de ejecuciones
// ✔ Ranking de módulos por cantidad de ejecuciones
//
// Características:
//
// ✔ Glassmorphism institucional (claro/oscuro)
// ✔ Compatible con modo claro/oscuro
// ✔ Diseño institucional consistente con Dashboard
// ✔ Manejo seguro cuando data está vacía
//
// Props:
// - projectRanking: [{ proyecto_id, proyecto_nombre, total_ejecuciones }]
// - moduleRanking: [{ modulo_id, modulo_nombre, total_ejecuciones }]
//
// ============================================================

import { Paper, Typography, Box, useTheme, Divider } from "@mui/material";

export default function DashboardRanking({
  projectRanking = [],
  moduleRanking = [],
}) {
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";

  const background = isDark
    ? "rgba(42,49,57,0.35)"
    : "rgba(255,255,255,0.55)";

  const titleColor = isDark ? "#84CFED" : "#005CA2";
  const textColor = isDark ? "#D0E8F2" : "#003B70";

  const isProjectsEmpty =
    !Array.isArray(projectRanking) || projectRanking.length === 0;

  const isModulesEmpty =
    !Array.isArray(moduleRanking) || moduleRanking.length === 0;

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
        Ranking Institucional
      </Typography>

      {/* ============================= */}
      {/*  RANKING DE PROYECTOS         */}
      {/* ============================= */}
      <Typography
        variant="h6"
        sx={{
          mt: 2,
          mb: 1,
          fontWeight: 600,
          color: titleColor,
        }}
      >
        Proyectos más activos
      </Typography>

      {isProjectsEmpty ? (
        <Box sx={{ opacity: 0.8, color: textColor, py: 2 }}>
          <Typography variant="body2">
            No hay datos suficientes para mostrar el ranking de proyectos.
          </Typography>
        </Box>
      ) : (
        <Box sx={{ mb: 3 }}>
          {projectRanking.map((p, index) => (
            <Box
              key={p.proyecto_id}
              sx={{
                display: "flex",
                justifyContent: "space-between",
                py: 1,
                color: textColor,
              }}
            >
              <Typography sx={{ fontWeight: 600 }}>
                {index + 1}. {p.proyecto_nombre}
              </Typography>

              <Typography sx={{ opacity: 0.9 }}>
                {p.total_ejecuciones} ejecuciones
              </Typography>
            </Box>
          ))}
        </Box>
      )}

      <Divider sx={{ my: 2, opacity: 0.4 }} />

      {/* ============================= */}
      {/*  RANKING DE MÓDULOS           */}
      {/* ============================= */}
      <Typography
        variant="h6"
        sx={{
          mt: 2,
          mb: 1,
          fontWeight: 600,
          color: titleColor,
        }}
      >
        Módulos más activos
      </Typography>

      {isModulesEmpty ? (
        <Box sx={{ opacity: 0.8, color: textColor, py: 2 }}>
          <Typography variant="body2">
            No hay datos suficientes para mostrar el ranking de módulos.
          </Typography>
        </Box>
      ) : (
        <Box>
          {moduleRanking.map((m, index) => (
            <Box
              key={m.modulo_id}
              sx={{
                display: "flex",
                justifyContent: "space-between",
                py: 1,
                color: textColor,
              }}
            >
              <Typography sx={{ fontWeight: 600 }}>
                {index + 1}. {m.modulo_nombre}
              </Typography>

              <Typography sx={{ opacity: 0.9 }}>
                {m.total_ejecuciones} ejecuciones
              </Typography>
            </Box>
          ))}
        </Box>
      )}
    </Paper>
  );
}
