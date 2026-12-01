import { useEffect, useState } from "react";
import { Box, Typography, Grid } from "@mui/material";
import { reportesApi } from "../../api/reportes";

import QualityTrendChart from "../../components/dashboard/QualityTrendChart";
import ProjectHealthGauge from "../../components/dashboard/ProjectHealthGauge";

export default function ProjectQualityPage({ proyectoId }) {
  const [tendencia, setTendencia] = useState([]);
  const [salud, setSalud] = useState(0);

  useEffect(() => {
    const load = async () => {
      const t = await reportesApi.calidadProyecto(proyectoId);
      setTendencia(t.data.tendencia);
      setSalud(t.data.salud);
    };
    load();
  }, [proyectoId]);

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" sx={{ mb: 3, fontWeight: 700 }}>
        Reporte de Calidad del Proyecto
      </Typography>

      <Grid container spacing={3}>
        <Grid item xs={12} md={4}>
          <ProjectHealthGauge value={salud} />
        </Grid>

        <Grid item xs={12} md={8}>
          <QualityTrendChart data={tendencia} />
        </Grid>
      </Grid>
    </Box>
  );
}
