import { Paper, Typography, Table, TableHead, TableRow, TableCell, TableBody, Chip } from "@mui/material";

export default function FailureHotspotsTable({ hotspots = [] }) {
  return (
    <Paper sx={{ p: 3, borderRadius: 3, background: "rgba(255,255,255,0.05)", backdropFilter: "blur(10px)" }}>
      <Typography variant="h6" fontWeight={700} color="#e74c3c" mb={2}>
        Hotspots: Pasos con más Fallos
      </Typography>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell><strong>Paso</strong></TableCell>
            <TableCell align="center"><strong>Total Fallos</strong></TableCell>
            <TableCell align="right"><strong>Criticidad</strong></TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {hotspots.map((h) => (
            <TableRow key={h.paso_id}>
              <TableCell>{h.paso_nombre}</TableCell>
              <TableCell align="center">{h.total_fallos}</TableCell>
              <TableCell align="right">
                <Chip label="ALTA" color="error" size="small" />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Paper>
  );
}