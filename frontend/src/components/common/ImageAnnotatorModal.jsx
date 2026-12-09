import { useEffect, useRef, useState } from "react";
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import CropSquareIcon from "@mui/icons-material/CropSquare";
import NorthEastIcon from "@mui/icons-material/NorthEast";
import EditIcon from "@mui/icons-material/Edit";
import UndoIcon from "@mui/icons-material/Undo";
import DeleteSweepIcon from "@mui/icons-material/DeleteSweep";
import SaveIcon from "@mui/icons-material/Save";

const COLORS = [
  { hex: "#FF1744", label: "Rojo" },
  { hex: "#FEC800", label: "Amarillo" },
  { hex: "#00E676", label: "Verde" },
  { hex: "#00B0FF", label: "Celeste" },
];

function drawArrow(ctx, fromX, fromY, toX, toY, strokeWidth) {
  const headLength = Math.max(14, strokeWidth * 4.5);
  const dx = toX - fromX;
  const dy = toY - fromY;
  const angle = Math.atan2(dy, dx);

  ctx.beginPath();
  ctx.moveTo(fromX, fromY);
  ctx.lineTo(toX, toY);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(toX, toY);
  ctx.lineTo(
    toX - headLength * Math.cos(angle - Math.PI / 6),
    toY - headLength * Math.sin(angle - Math.PI / 6)
  );
  ctx.lineTo(
    toX - headLength * Math.cos(angle + Math.PI / 6),
    toY - headLength * Math.sin(angle + Math.PI / 6)
  );
  ctx.closePath();
  ctx.fill();
}

export default function ImageAnnotatorModal({
  open,
  imageUrl,
  fileName = "evidencia.png",
  onClose,
  onSave,
}) {
  const canvasRef = useRef(null);
  const imgRef = useRef(null);

  const [tool, setTool] = useState("rect"); // rect | arrow | freehand
  const [color, setColor] = useState("#FF1744");
  const [shapes, setShapes] = useState([]);
  const [currentShape, setCurrentShape] = useState(null);
  const [imgLoaded, setImgLoaded] = useState(false);

  // Cargar imagen original
  useEffect(() => {
    if (!open || !imageUrl) return;
    setShapes([]);
    setCurrentShape(null);
    setImgLoaded(false);

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      imgRef.current = img;
      setImgLoaded(true);
    };
    img.src = imageUrl;
  }, [open, imageUrl]);

  // Redibujar imagen + todas las anotaciones
  useEffect(() => {
    if (!imgLoaded || !canvasRef.current || !imgRef.current) return;
    const canvas = canvasRef.current;
    const img = imgRef.current;

    if (canvas.width !== img.naturalWidth || canvas.height !== img.naturalHeight) {
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
    }

    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0);

    // Escalar el grosor proporcionalmente a la resolución real de la captura
    const baseStroke = Math.max(3, Math.round(Math.max(canvas.width, canvas.height) / 260));

    const allShapes = currentShape ? [...shapes, currentShape] : shapes;
    allShapes.forEach((s) => {
      ctx.save();
      ctx.strokeStyle = s.color;
      ctx.fillStyle = s.color;
      ctx.lineWidth = baseStroke;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      if (s.tool === "rect") {
        ctx.strokeRect(s.x1, s.y1, s.x2 - s.x1, s.y2 - s.y1);
      } else if (s.tool === "arrow") {
        drawArrow(ctx, s.x1, s.y1, s.x2, s.y2, baseStroke);
      } else if (s.tool === "freehand" && s.points?.length > 1) {
        ctx.beginPath();
        ctx.moveTo(s.points[0].x, s.points[0].y);
        for (let i = 1; i < s.points.length; i++) {
          ctx.lineTo(s.points[i].x, s.points[i].y);
        }
        ctx.stroke();
      }
      ctx.restore();
    });
  }, [imgLoaded, shapes, currentShape]);

  const getCanvasCoords = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e) => {
    if (!imgLoaded) return;
    e.preventDefault();
    const { x, y } = getCanvasCoords(e);
    if (tool === "freehand") {
      setCurrentShape({ tool, color, points: [{ x, y }] });
    } else {
      setCurrentShape({ tool, color, x1: x, y1: y, x2: x, y2: y });
    }
  };

  const handlePointerMove = (e) => {
    if (!currentShape) return;
    e.preventDefault();
    const { x, y } = getCanvasCoords(e);
    if (currentShape.tool === "freehand") {
      setCurrentShape((prev) => ({
        ...prev,
        points: [...prev.points, { x, y }],
      }));
    } else {
      setCurrentShape((prev) => ({ ...prev, x2: x, y2: y }));
    }
  };

  const handlePointerUp = () => {
    if (!currentShape) return;
    setShapes((prev) => [...prev, currentShape]);
    setCurrentShape(null);
  };

  const handleUndo = () => {
    setShapes((prev) => prev.slice(0, -1));
  };

  const handleClear = () => {
    setShapes([]);
    setCurrentShape(null);
  };

  const handleApply = () => {
    if (!canvasRef.current) return;
    canvasRef.current.toBlob((blob) => {
      if (!blob) return;
      const finalName = fileName.toLowerCase().endsWith(".png")
        ? fileName
        : `${fileName.replace(/\.[^.]+$/, "")}.png`;
      const annotatedFile = new File([blob], finalName, { type: "image/png" });
      onSave(annotatedFile);
    }, "image/png");
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="lg" fullWidth>
      <DialogTitle sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <Stack direction="row" spacing={1} alignItems="center">
          <EditIcon color="primary" />
          <Box>
            <Typography variant="h6" fontWeight={700}>
              Anotar Captura de Pantalla
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Dibujá recuadros, flechas o trazos para señalar el error exacto al desarrollador
            </Typography>
          </Box>
        </Stack>
        <IconButton size="small" onClick={onClose}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent dividers sx={{ p: 2 }}>
        {/* BARRA DE HERRAMIENTAS */}
        <Stack
          direction="row"
          spacing={2}
          alignItems="center"
          justifyContent="space-between"
          flexWrap="wrap"
          sx={{ mb: 2, gap: 1 }}
        >
          <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap">
            <ToggleButtonGroup
              size="small"
              exclusive
              value={tool}
              onChange={(_, val) => val && setTool(val)}
            >
              <ToggleButton value="rect">
                <Tooltip title="Dibujar Rectángulo">
                  <Stack direction="row" spacing={0.5} alignItems="center">
                    <CropSquareIcon fontSize="small" />
                    <Typography variant="caption" fontWeight={600}>Recuadro</Typography>
                  </Stack>
                </Tooltip>
              </ToggleButton>
              <ToggleButton value="arrow">
                <Tooltip title="Dibujar Flecha">
                  <Stack direction="row" spacing={0.5} alignItems="center">
                    <NorthEastIcon fontSize="small" />
                    <Typography variant="caption" fontWeight={600}>Flecha</Typography>
                  </Stack>
                </Tooltip>
              </ToggleButton>
              <ToggleButton value="freehand">
                <Tooltip title="Lápiz libre">
                  <Stack direction="row" spacing={0.5} alignItems="center">
                    <EditIcon fontSize="small" />
                    <Typography variant="caption" fontWeight={600}>Lápiz</Typography>
                  </Stack>
                </Tooltip>
              </ToggleButton>
            </ToggleButtonGroup>

            {/* SELECTOR DE COLOR */}
            <Stack direction="row" spacing={0.75} alignItems="center">
              {COLORS.map((c) => (
                <Tooltip key={c.hex} title={c.label}>
                  <Box
                    onClick={() => setColor(c.hex)}
                    sx={{
                      width: 24,
                      height: 24,
                      borderRadius: "50%",
                      bgcolor: c.hex,
                      cursor: "pointer",
                      border: color === c.hex ? "3px solid #fff" : "1px solid rgba(255,255,255,0.3)",
                      boxShadow: color === c.hex ? `0 0 0 2px ${c.hex}` : "none",
                      transition: "transform 0.15s",
                      "&:hover": { transform: "scale(1.15)" },
                    }}
                  />
                </Tooltip>
              ))}
            </Stack>
          </Stack>

          <Stack direction="row" spacing={1}>
            <Button
              size="small"
              variant="outlined"
              startIcon={<UndoIcon />}
              disabled={shapes.length === 0}
              onClick={handleUndo}
            >
              Deshacer
            </Button>
            <Button
              size="small"
              variant="outlined"
              color="error"
              startIcon={<DeleteSweepIcon />}
              disabled={shapes.length === 0}
              onClick={handleClear}
            >
              Limpiar
            </Button>
          </Stack>
        </Stack>

        {/* LIENZO */}
        <Box
          sx={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            bgcolor: "#0f172a",
            borderRadius: 2,
            p: 1.5,
            minHeight: 320,
            maxHeight: "65vh",
            overflow: "auto",
          }}
        >
          <canvas
            ref={canvasRef}
            onMouseDown={handlePointerDown}
            onMouseMove={handlePointerMove}
            onMouseUp={handlePointerUp}
            onMouseLeave={handlePointerUp}
            onTouchStart={handlePointerDown}
            onTouchMove={handlePointerMove}
            onTouchEnd={handlePointerUp}
            style={{
              maxWidth: "100%",
              maxHeight: "60vh",
              cursor: "crosshair",
              borderRadius: 6,
              display: imgLoaded ? "block" : "none",
              touchAction: "none",
            }}
          />
          {!imgLoaded && (
            <Typography variant="body2" color="text.secondary">
              Cargando imagen...
            </Typography>
          )}
        </Box>
      </DialogContent>

      <DialogActions sx={{ p: 2, px: 3 }}>
        <Button onClick={onClose}>Cancelar</Button>
        <Button
          variant="contained"
          color="primary"
          startIcon={<SaveIcon />}
          disabled={!imgLoaded}
          onClick={handleApply}
        >
          Aplicar Anotación
        </Button>
      </DialogActions>
    </Dialog>
  );
}
