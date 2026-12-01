from __future__ import annotations

import io
import math
import os
from datetime import datetime
from pathlib import Path
from typing import Any, Optional

from PIL import Image, ImageDraw, ImageFont
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import LETTER
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import inch
from reportlab.pdfgen import canvas
from reportlab.platypus import (
    Image as RLImage,
    KeepTogether,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)
from sqlalchemy.orm import Session

from models.proyecto import Proyecto
from services.reportes_dashboard import (
    get_failure_hotspots,
    get_matriz_calidad_institucional,
    get_quality_trend,
)

COLORS = {
    "heading": HexColor("#005CA2"),
    "heading_dark": HexColor("#0F172A"),
    "cyan": HexColor("#0284C7"),
    "body": HexColor("#1E293B"),
    "muted": HexColor("#64748B"),
    "bg_alt": HexColor("#F8FAFC"),
    "bg_header": HexColor("#005CA2"),
    "white": HexColor("#FFFFFF"),
    "success": HexColor("#16A34A"),
    "warning": HexColor("#D97706"),
    "error": HexColor("#DC2626"),
    "border": HexColor("#CBD5E1"),
}


class NumberedCanvas(canvas.Canvas):
    """Agrega números de página 'Página X de Y' y pie institucional."""

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self._saved_page_states = []

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        num_pages = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            self.draw_page_number(num_pages)
            canvas.Canvas.showPage(self)
        canvas.Canvas.save(self)

    def draw_page_number(self, page_count):
        self.saveState()
        self.setFont("Helvetica", 7.5)
        self.setFillColor(HexColor("#64748B"))

        # Línea divisoria superior del pie
        self.setStrokeColor(HexColor("#E2E8F0"))
        self.setLineWidth(0.5)
        self.line(36, 32, LETTER[0] - 36, 32)

        footer_text = (
            "Sistema de Gestión de Testing & Calidad Institucional — DGIDD | "
            "Dirección General de Innovación y Desarrollo Digital"
        )
        self.drawString(36, 20, footer_text)

        page_str = f"Página {self._pageNumber} de {page_count}"
        self.drawRightString(LETTER[0] - 36, 20, page_str)
        self.restoreState()


def _get_chart_font(name: str, size: int):
    try:
        return ImageFont.truetype(name, size)
    except Exception:
        try:
            return ImageFont.truetype("arial.ttf", size)
        except Exception:
            return ImageFont.load_default()


def catmull_rom_spline(
    points: list[tuple[float, float]],
    num_points_per_seg: int = 24,
    clamp_min: Optional[float] = None,
    clamp_max: Optional[float] = None,
) -> list[tuple[float, float]]:
    """Genera una interpolación suave Catmull-Rom para curvas orgánicas sin quiebres angulares."""
    if len(points) < 2:
        return points
    pts = [points[0]] + list(points) + [points[-1]]
    curve = []
    for i in range(len(pts) - 3):
        p0, p1, p2, p3 = pts[i], pts[i + 1], pts[i + 2], pts[i + 3]
        for t_step in range(num_points_per_seg):
            t = t_step / float(num_points_per_seg)
            t2 = t * t
            t3 = t2 * t
            x = 0.5 * (
                (2 * p1[0])
                + (-p0[0] + p2[0]) * t
                + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2
                + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3
            )
            y = 0.5 * (
                (2 * p1[1])
                + (-p0[1] + p2[1]) * t
                + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2
                + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3
            )
            if clamp_min is not None:
                y = max(clamp_min, y)
            if clamp_max is not None:
                y = min(clamp_max, y)
            curve.append((round(x, 2), round(y, 2)))
    curve.append(points[-1])
    return curve


def create_trend_chart_image(trend_data: list[dict], width: int = 1600, height: int = 480) -> io.BytesIO:
    """
    Genera el gráfico de área apilada de Casos Exitosos (verde) y Casos Fallidos (rojo) en alta fidelidad:
    - Curvas Catmull-Rom continuas y orgánicas (sin quiebres angulares).
    - Gradientes verticales luminosos para las áreas apiladas.
    - Líneas de contorno con resplandor suave y nodos resaltados.
    - Tipografía TrueType nítida y legible.
    - Supersampling 2x con remuestreo LANCZOS para máxima nitidez y bordes ultra suaves.
    """
    scale = 2
    sw = width * scale
    sh = height * scale

    bg_color = (15, 23, 42, 255)       # #0F172A
    grid_color = (51, 65, 85, 200)     # #334155
    text_color = (148, 163, 184, 255)  # #94A3B8
    green_line = (34, 197, 94, 255)    # #22C55E
    red_line = (239, 68, 68, 255)      # #EF4444

    img = Image.new("RGBA", (sw, sh), bg_color)
    draw = ImageDraw.Draw(img)

    margin_left = int(75 * scale)
    margin_right = int(50 * scale)
    margin_top = int(65 * scale)
    margin_bottom = int(60 * scale)

    plot_w = sw - margin_left - margin_right
    plot_h = sh - margin_top - margin_bottom
    base_y = margin_top + plot_h

    if not trend_data:
        trend_data = [
            {"fecha": datetime.now().strftime("%Y-%m-%d"), "ok": 0, "error": 0, "total": 0}
        ]

    n_points = len(trend_data)
    max_val = max([max(d.get("ok", 0) + d.get("error", 0), d.get("total", 0), 1) for d in trend_data] + [5])
    max_y = math.ceil(max_val * 1.15)
    if max_y < 5:
        max_y = 5

    font_y = _get_chart_font("arial.ttf", int(11 * scale))
    font_x = _get_chart_font("arial.ttf", int(11 * scale))
    font_legend = _get_chart_font("arialbd.ttf", int(13 * scale))

    # Eje Y con líneas punteadas sutiles
    y_steps = 4
    for i in range(y_steps + 1):
        y_val = int(i * max_y / y_steps)
        y_pos = margin_top + plot_h - int(i * plot_h / y_steps)
        for x_dot in range(margin_left, margin_left + plot_w, int(12 * scale)):
            draw.line([(x_dot, y_pos), (min(x_dot + int(6 * scale), margin_left + plot_w), y_pos)], fill=grid_color, width=int(1 * scale))
        draw.text((margin_left - int(45 * scale), y_pos - int(8 * scale)), str(y_val), fill=text_color, font=font_y)

    coords_total = []
    coords_ok = []
    x_positions = []

    for i, d in enumerate(trend_data):
        x = margin_left + int(i * plot_w / max(n_points - 1, 1)) if n_points > 1 else margin_left + plot_w // 2
        x_positions.append((x, d.get("fecha", "")))
        ok_v = d.get("ok", 0)
        tot_v = d.get("total", ok_v + d.get("error", 0))
        y_tot = margin_top + plot_h - int(tot_v * plot_h / max_y)
        y_ok = margin_top + plot_h - int(ok_v * plot_h / max_y)
        coords_total.append((x, y_tot))
        coords_ok.append((x, y_ok))

    # Generación de curvas suaves y áreas con degradados verticales
    if len(coords_total) > 1:
        smooth_red = catmull_rom_spline(coords_total, num_points_per_seg=20, clamp_min=margin_top, clamp_max=base_y)
        smooth_ok = catmull_rom_spline(coords_ok, num_points_per_seg=20, clamp_min=margin_top, clamp_max=base_y)

        # 1. Área Roja (Casos con error / Total acumulado)
        poly_red = [(coords_total[0][0], base_y)] + smooth_red + [(coords_total[-1][0], base_y)]
        mask_red = Image.new("L", (sw, sh), 0)
        ImageDraw.Draw(mask_red).polygon(poly_red, fill=255)
        grad_red = Image.new("RGBA", (sw, sh), (0, 0, 0, 0))
        min_y_red = max(margin_top, min(p[1] for p in smooth_red))
        span_red = max(1, base_y - min_y_red)
        for y in range(int(min_y_red), int(base_y + 1)):
            ratio = (y - min_y_red) / float(span_red)
            alpha = int(140 * (1.0 - ratio * 0.7) + 20 * ratio)
            grad_red.paste(Image.new("RGBA", (sw, 1), (239, 68, 68, alpha)), (0, y))
        img = Image.alpha_composite(img, Image.composite(grad_red, Image.new("RGBA", (sw, sh), (0, 0, 0, 0)), mask_red))

        # 2. Área Verde (Casos exitosos OK)
        poly_ok = [(coords_ok[0][0], base_y)] + smooth_ok + [(coords_ok[-1][0], base_y)]
        mask_ok = Image.new("L", (sw, sh), 0)
        ImageDraw.Draw(mask_ok).polygon(poly_ok, fill=255)
        grad_ok = Image.new("RGBA", (sw, sh), (0, 0, 0, 0))
        min_y_ok = max(margin_top, min(p[1] for p in smooth_ok))
        span_ok = max(1, base_y - min_y_ok)
        for y in range(int(min_y_ok), int(base_y + 1)):
            ratio = (y - min_y_ok) / float(span_ok)
            alpha = int(170 * (1.0 - ratio * 0.7) + 25 * ratio)
            grad_ok.paste(Image.new("RGBA", (sw, 1), (34, 197, 94, alpha)), (0, y))
        img = Image.alpha_composite(img, Image.composite(grad_ok, Image.new("RGBA", (sw, sh), (0, 0, 0, 0)), mask_ok))

        draw = ImageDraw.Draw(img)
        # Líneas de contorno con resplandor exterior suave
        draw.line(smooth_red, fill=(239, 68, 68, 70), width=int(6 * scale))
        draw.line(smooth_red, fill=red_line, width=int(2.5 * scale))
        draw.line(smooth_ok, fill=(34, 197, 94, 70), width=int(6 * scale))
        draw.line(smooth_ok, fill=green_line, width=int(2.5 * scale))

    # Nodos / Puntos de datos destacados
    for (x, y) in coords_total:
        r_glow = int(6 * scale)
        draw.ellipse([x - r_glow, y - r_glow, x + r_glow, y + r_glow], fill=(239, 68, 68, 60))
        r_dot = int(3.5 * scale)
        draw.ellipse([x - r_dot, y - r_dot, x + r_dot, y + r_dot], fill=red_line, outline=(15, 23, 42), width=int(1.5 * scale))

    for (x, y) in coords_ok:
        r_glow = int(6 * scale)
        draw.ellipse([x - r_glow, y - r_glow, x + r_glow, y + r_glow], fill=(34, 197, 94, 60))
        r_dot = int(3.5 * scale)
        draw.ellipse([x - r_dot, y - r_dot, x + r_dot, y + r_dot], fill=green_line, outline=(15, 23, 42), width=int(1.5 * scale))

    # Etiquetas de fechas en Eje X
    step = max(1, n_points // 10)
    for idx in range(0, n_points, step):
        x, dt_str = x_positions[idx]
        display_dt = dt_str[-5:] if len(dt_str) >= 5 else dt_str
        draw.text((x - int(18 * scale), base_y + int(12 * scale)), display_dt, fill=text_color, font=font_x)
    if (n_points - 1) % step != 0:
        x, dt_str = x_positions[-1]
        display_dt = dt_str[-5:] if len(dt_str) >= 5 else dt_str
        draw.text((x - int(18 * scale), base_y + int(12 * scale)), display_dt, fill=text_color, font=font_x)

    # Leyenda en la cabecera del gráfico
    leg_y = int(22 * scale)
    cx = sw // 2
    r_leg = int(5 * scale)
    draw.ellipse([cx - int(180 * scale) - r_leg, leg_y + int(4 * scale) - r_leg, cx - int(180 * scale) + r_leg, leg_y + int(4 * scale) + r_leg], fill=green_line)
    draw.text((cx - int(165 * scale), leg_y - int(3 * scale)), "Casos Exitosos (OK)", fill=(240, 253, 244), font=font_legend)

    draw.ellipse([cx + int(60 * scale) - r_leg, leg_y + int(4 * scale) - r_leg, cx + int(60 * scale) + r_leg, leg_y + int(4 * scale) + r_leg], fill=red_line)
    draw.text((cx + int(75 * scale), leg_y - int(3 * scale)), "Casos Fallidos (Error)", fill=(254, 242, 242), font=font_legend)

    # Remuestreo con LANCZOS de ultra alta definición (anti-aliasing óptico y curvas suaves)
    final_img = img.resize((width, height), Image.Resampling.LANCZOS)

    buf = io.BytesIO()
    final_img.save(buf, format="PNG", optimize=True)
    buf.seek(0)
    return buf


def generar_pdf_calidad_global_bytes(
    db: Session,
    days: int = 30,
    proyecto_id: Optional[int] = None
) -> bytes:
    """Genera el documento PDF formal de Inteligencia de Calidad Institucional."""
    # 1. Obtener datos analíticos
    trend_data = get_quality_trend(db, days=days, proyecto_id=proyecto_id)
    matriz_data = get_matriz_calidad_institucional(db, days=days, proyecto_id=proyecto_id)
    hotspots_data = get_failure_hotspots(db, limit=10, proyecto_id=proyecto_id)

    proyecto_nombre = None
    if proyecto_id:
        p_obj = db.query(Proyecto).filter(Proyecto.id == proyecto_id).first()
        if p_obj:
            proyecto_nombre = p_obj.nombre

    buf = io.BytesIO()
    doc = SimpleDocTemplate(
        buf,
        pagesize=LETTER,
        leftMargin=36,
        rightMargin=36,
        topMargin=36,
        bottomMargin=45,
        title="Inteligencia de Calidad Institucional",
        author="DGIDD - Dirección General de Innovación y Desarrollo Digital"
    )

    usable_width = LETTER[0] - 72

    styles = {
        "title": ParagraphStyle("Title", fontName="Helvetica-Bold", fontSize=15, textColor=HexColor("#FFFFFF"), leading=18),
        "subtitle": ParagraphStyle("SubTitle", fontName="Helvetica", fontSize=9, textColor=HexColor("#E2E8F0"), leading=12),
        "section_title": ParagraphStyle("SecTitle", fontName="Helvetica-Bold", fontSize=11, textColor=COLORS["heading"], leading=14, spaceBefore=8, spaceAfter=4),
        "section_subtitle": ParagraphStyle("SecSub", fontName="Helvetica", fontSize=8, textColor=COLORS["muted"], leading=10, spaceAfter=6),
        "th": ParagraphStyle("TH", fontName="Helvetica-Bold", fontSize=8, textColor=COLORS["white"], leading=10, alignment=0),
        "th_center": ParagraphStyle("THC", fontName="Helvetica-Bold", fontSize=8, textColor=COLORS["white"], leading=10, alignment=1),
        "td": ParagraphStyle("TD", fontName="Helvetica", fontSize=7.5, textColor=COLORS["body"], leading=10),
        "td_bold": ParagraphStyle("TDB", fontName="Helvetica-Bold", fontSize=7.5, textColor=COLORS["body"], leading=10),
        "td_center": ParagraphStyle("TDC", fontName="Helvetica", fontSize=7.5, textColor=COLORS["body"], leading=10, alignment=1),
        "kpi_label": ParagraphStyle("KPILbl", fontName="Helvetica-Bold", fontSize=7, textColor=COLORS["muted"], leading=9),
        "kpi_val": ParagraphStyle("KPIVal", fontName="Helvetica-Bold", fontSize=12, textColor=COLORS["heading"], leading=14),
    }

    story = []

    # 1. Cabecera Institucional
    # Logo DGIDD
    base_dir = Path(__file__).resolve().parent.parent
    logo_path = base_dir.parent / "frontend" / "public" / "logo_dgidd_blanco.png"
    if not logo_path.exists():
        logo_path = base_dir.parent / "frontend" / "public" / "logo-gobierno-azul.png"

    header_cells = []
    if logo_path.exists():
        logo_img = RLImage(str(logo_path), width=1.7 * inch, height=0.6 * inch)
        header_cells.append(logo_img)
    else:
        header_cells.append(Paragraph("<b>DGIDD</b>", styles["title"]))

    header_text = [
        Paragraph("Inteligencia de Calidad Institucional", styles["title"]),
        Paragraph("Reporte Consolidado de Calidad, Tendencia y Puntos Críticos de Falla", styles["subtitle"]),
    ]
    header_cells.append(header_text)

    header_table = Table(
        [[header_cells[0], header_cells[1]]],
        colWidths=[1.9 * inch, usable_width - 1.9 * inch]
    )
    header_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), HexColor("#005CA2")),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LEFTPADDING", (0, 0), (-1, -1), 12),
        ("RIGHTPADDING", (0, 0), (-1, -1), 12),
        ("TOPPADDING", (0, 0), (-1, -1), 8),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
    ]))
    story.append(header_table)
    story.append(Spacer(1, 8))

    # 2. Resumen / KPIs de Control
    kpis = matriz_data.get("kpis", {})
    salud_global = kpis.get("indice_salud_global", 0)
    proy_total = kpis.get("total_proyectos", 0)
    proy_ok = kpis.get("proyectos_saludables", 0)
    proy_riesgo = kpis.get("proyectos_en_riesgo", 0)
    proy_critico = kpis.get("proyectos_criticos", 0)

    now_str = datetime.now().strftime("%d/%m/%Y %H:%M")
    periodo_str = f"Últimos {days} días (Generado: {now_str})"
    if proyecto_nombre:
        periodo_str = f"{periodo_str} | Proyecto: {proyecto_nombre}"

    kpi_col_w = usable_width / 5
    kpi_table_data = [
        [
            Paragraph("ÍNDICE DE SALUD", styles["kpi_label"]),
            Paragraph("PROYECTOS TOTAL", styles["kpi_label"]),
            Paragraph("SALUDABLES (>=80%)", styles["kpi_label"]),
            Paragraph("EN RIESGO (50-79%)", styles["kpi_label"]),
            Paragraph("CRÍTICOS (<50%)", styles["kpi_label"]),
        ],
        [
            Paragraph(f"<font color='#005CA2'><b>{salud_global}%</b></font>", styles["kpi_val"]),
            Paragraph(f"<b>{proy_total}</b>", styles["kpi_val"]),
            Paragraph(f"<font color='#16A34A'><b>{proy_ok}</b></font>", styles["kpi_val"]),
            Paragraph(f"<font color='#D97706'><b>{proy_riesgo}</b></font>", styles["kpi_val"]),
            Paragraph(f"<font color='#DC2626'><b>{proy_critico}</b></font>", styles["kpi_val"]),
        ]
    ]
    kpi_table = Table(kpi_table_data, colWidths=[kpi_col_w] * 5)
    kpi_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), HexColor("#F1F5F9")),
        ("BOX", (0, 0), (-1, -1), 0.5, HexColor("#CBD5E1")),
        ("INNERGRID", (0, 0), (-1, -1), 0.5, HexColor("#E2E8F0")),
        ("ALIGN", (0, 0), (-1, -1), "CENTER"),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
    ]))
    story.append(kpi_table)
    story.append(Spacer(1, 10))

    # 3. Sección 1: Gráfico de Tendencia de Calidad e Índice de Éxito
    story.append(Paragraph("Tendencia de Calidad e Índice de Éxito (Área Apilada)", styles["section_title"]))
    story.append(Paragraph(f"Historial de casos exitosos (OK) y casos con error — {periodo_str}", styles["section_subtitle"]))

    chart_stream = create_trend_chart_image(trend_data, width=1600, height=480)
    chart_rl = RLImage(chart_stream, width=usable_width, height=usable_width * (480 / 1600))
    story.append(chart_rl)
    story.append(Spacer(1, 12))

    # 4. Sección 2: Matriz Comparativa de Calidad y Cobertura
    story.append(Paragraph("Matriz Comparativa de Calidad y Cobertura", styles["section_title"]))
    story.append(Paragraph("Evaluación consolidada del nivel de salud, pruebas activas y actividad reciente", styles["section_subtitle"]))

    proyectos = matriz_data.get("proyectos", [])
    mat_widths = [150, 42, 36, 80, 58, 104, 70]
    mat_rows = [
        [
            Paragraph("Proyecto", styles["th"]),
            Paragraph("Módulos", styles["th_center"]),
            Paragraph("Casos", styles["th_center"]),
            Paragraph(f"Ejec. ({days}d)", styles["th_center"]),
            Paragraph("Nivel Salud", styles["th_center"]),
            Paragraph("Semáforo Riesgo", styles["th_center"]),
            Paragraph("Última Corrida", styles["th_center"]),
        ]
    ]

    for p in proyectos:
        salud = p.get("salud_porcentaje")
        salud_str = f"{salud}%" if salud is not None else "—"

        estado = p.get("estado_salud", "sin_ejecutar")
        if estado == "saludable":
            sem_cell = f"<font color='#16A34A'><b>Saludable ({salud_str})</b></font>"
        elif estado == "alerta":
            sem_cell = f"<font color='#D97706'><b>En Riesgo ({salud_str})</b></font>"
        elif estado == "critico":
            sem_cell = f"<font color='#DC2626'><b>Crítico ({salud_str})</b></font>"
        else:
            sem_cell = "<font color='#64748B'>Sin Ejecuciones</font>"

        tot_ej = p.get("total_ejecuciones", 0)
        ej_str = f"{tot_ej} ({p.get('ejecuciones_ok', 0)}/{p.get('ejecuciones_fail', 0)})" if tot_ej > 0 else "0"

        u_fecha = p.get("ultima_actividad")
        fecha_display = "—"
        if u_fecha:
            try:
                dt = datetime.fromisoformat(u_fecha.replace("Z", "+00:00"))
                fecha_display = dt.strftime("%d/%m/%Y %H:%M")
            except Exception:
                fecha_display = str(u_fecha)[:16]

        mat_rows.append([
            Paragraph(f"<b>{p.get('proyecto_nombre', '')}</b>", styles["td"]),
            Paragraph(str(p.get("total_modulos", 0)), styles["td_center"]),
            Paragraph(str(p.get("total_casos", 0)), styles["td_center"]),
            Paragraph(ej_str, styles["td_center"]),
            Paragraph(f"<b>{salud_str}</b>", styles["td_center"]),
            Paragraph(sem_cell, styles["td_center"]),
            Paragraph(fecha_display, styles["td_center"]),
        ])

    mat_table = Table(mat_rows, colWidths=mat_widths, repeatRows=1)
    mat_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), COLORS["bg_header"]),
        ("ALIGN", (0, 0), (-1, 0), "CENTER"),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("GRID", (0, 0), (-1, -1), 0.5, COLORS["border"]),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [HexColor("#FFFFFF"), HexColor("#F8FAFC")]),
        ("TOPPADDING", (0, 0), (-1, -1), 4),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
        ("LEFTPADDING", (0, 0), (-1, -1), 4),
        ("RIGHTPADDING", (0, 0), (-1, -1), 4),
    ]))
    story.append(mat_table)
    story.append(Spacer(1, 14))

    # 5. Sección 3: Puntos Críticos de Falla (Hotspots)
    if hotspots_data:
        hotspots_block = []
        hotspots_block.append(Paragraph("Puntos Críticos de Falla (Hotspots)", styles["section_title"]))
        hotspots_block.append(Paragraph("Hotspots: Pasos con más Fallos recurrentes en ejecuciones", styles["section_subtitle"]))

        hot_col_w = [usable_width - 80, 80]
        hot_rows = [
            [
                Paragraph("Paso", styles["th"]),
                Paragraph("Criticidad", styles["th_center"]),
            ]
        ]
        for h in hotspots_data:
            crit = h.get("criticidad", "ALTA").upper()
            crit_badge = f"<font color='#DC2626'><b>{crit}</b></font>" if crit == "ALTA" else f"<font color='#D97706'><b>{crit}</b></font>"
            hot_rows.append([
                Paragraph(h.get("paso_nombre", "Paso"), styles["td_bold"]),
                Paragraph(crit_badge, styles["td_center"]),
            ])

        hot_table = Table(hot_rows, colWidths=hot_col_w, repeatRows=1)
        hot_table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), HexColor("#334155")),
            ("ALIGN", (0, 0), (-1, 0), "CENTER"),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("GRID", (0, 0), (-1, -1), 0.5, COLORS["border"]),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [HexColor("#FFFFFF"), HexColor("#F8FAFC")]),
            ("TOPPADDING", (0, 0), (-1, -1), 4),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
            ("LEFTPADDING", (0, 0), (-1, -1), 6),
            ("RIGHTPADDING", (0, 0), (-1, -1), 6),
        ]))
        hotspots_block.append(hot_table)
        story.append(KeepTogether(hotspots_block))

    doc.build(story, canvasmaker=NumberedCanvas)
    buf.seek(0)
    pdf_bytes = buf.getvalue()
    buf.close()
    return pdf_bytes

