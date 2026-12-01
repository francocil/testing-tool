import {
    Box, Paper, Typography, Table, TableBody, TableCell, 
    TableContainer, TableHead, TableRow, useTheme
} from "@mui/material";

/**
 * Visor de Auditoría Forense Corregido (Task 57).
 * Procesa detalles en JSON y resalta diferencias (diffs) según SDD-06.
 */
export default function AuditJsonViewer({ data }) {
    const theme = useTheme();
    const isDark = theme.palette.mode === "dark";

    // Normalización de datos para evitar errores visuales (Task 57)
    const processData = (raw) => {
        if (!raw || raw === "null" || raw === "None") return null;
        if (typeof raw === "string") {
            try { return JSON.parse(raw); } 
            catch { return { "Información": raw }; }
        }
        return (typeof raw === "object") ? raw : null;
    };

    const cleanData = processData(data);

    if (!cleanData || Object.keys(cleanData).length === 0) {
        return (
            <Typography variant="body2" sx={{ opacity: 0.7, fontStyle: "italic", p: 1 }}>
                Sin detalles técnicos registrados para esta acción.
            </Typography>
        );
    }

    const isDiff = Object.values(cleanData).some(
        (val) => val !== null && typeof val === "object" && ("old" in val || "new" in val)
    );

    const renderValue = (val) => {
        if (val === null || val === undefined) return <span style={{ opacity: 0.5 }}>—</span>;
        if (typeof val === "object") return JSON.stringify(val);
        return String(val);
    };

    return (
        <TableContainer component={Paper} sx={{
            mt: 1, borderRadius: 2, boxShadow: "none",
            background: isDark ? "rgba(0,0,0,0.2)" : "rgba(255,255,255,0.5)",
            border: `1px solid ${theme.palette.divider}`
        }}>
            <Table size="small">
                <TableHead sx={{ bgcolor: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,92,162,0.05)" }}>
                    <TableRow>
                        <TableCell><strong>Campo</strong></TableCell>
                        {isDiff ? (
                            <>
                                <TableCell><strong>Valor Anterior</strong></TableCell>
                                <TableCell><strong>Valor Nuevo</strong></TableCell>
                            </>
                        ) : (
                            <TableCell><strong>Valor</strong></TableCell>
                        )}
                    </TableRow>
                </TableHead>
                <TableBody>
                    {Object.entries(cleanData).map(([key, val]) => (
                        <TableRow key={key} hover>
                            <TableCell sx={{ fontWeight: 600, color: "primary.main" }}><code>{key}</code></TableCell>
                            {isDiff ? (
                                <>
                                    <TableCell sx={{ color: isDark ? "#ff9999" : "#c0392b" }}>{renderValue(val?.old)}</TableCell>
                                    <TableCell sx={{ 
                                        color: isDark ? "#99ff99" : "#27ae60",
                                        fontWeight: val?.old !== val?.new ? 700 : 400 
                                    }}>{renderValue(val?.new)}</TableCell>
                                </>
                            ) : (
                                <TableCell>{renderValue(val)}</TableCell>
                            )}
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </TableContainer>
    );
}