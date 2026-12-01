import { useEffect, useState } from "react";
import { Box, Typography, CircularProgress, useTheme } from "@mui/material";
import { fetchDashboardLastAudits } from "../../api/reportesDashboard";
import DashboardAuditoria from "../../components/dashboard/DashboardAuditoria";

export default function Auditorias() {
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";

  const [audits, setAudits] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await fetchDashboardLastAudits();
        setAudits(data);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  return (
    <Box sx={{ width: "100%" }}>
      <Typography
        variant="h4"
        sx={{
          mb: 3,
          fontWeight: 700,
          color: isDark ? "#84CFED" : "#005CA2",
        }}
      >
        Auditorías Institucionales
      </Typography>

      {loading ? (
        <CircularProgress />
      ) : (
        <DashboardAuditoria audits={audits} />
      )}
    </Box>
  );
}
