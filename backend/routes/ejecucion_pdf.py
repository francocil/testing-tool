from __future__ import annotations

import base64
import html
import io
import json
import logging
import re
import unicodedata
import urllib.parse
from pathlib import Path
from typing import Any

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    status,
)
from fastapi.responses import Response
from PIL import Image as PILImage
from sqlalchemy.orm import Session, joinedload, selectinload

from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import LETTER
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import (
    Image as RLImage,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

from core.auth import get_current_user
from core.permissions import require_permission
from db.session import get_db
from models.caso_prueba import CasoPrueba
from models.ejecucion import Ejecucion
from models.ejecucion_paso import EjecucionPaso
from models.modulo import Modulo
from models.paso import Paso
from services.evidence_storage import evidence_storage
from services.paso import _ensure_detalle_adicional_column


logger = logging.getLogger(__name__)


router = APIRouter(
    prefix="/ejecuciones",
    tags=["Ejecuciones - PDF"],
)


COLORS = {
    "heading": HexColor("#005CA2"),
    "body": HexColor("#212529"),
    "accent": HexColor("#FEC800"),
    "muted": HexColor("#6C757D"),
    "bg_alt": HexColor("#F8F9FA"),
    "bg_code": HexColor("#F1F5F9"),
    "bg_header": HexColor("#005CA2"),
    "bg_sub_header": HexColor("#E8F1F8"),
    "white": HexColor("#FFFFFF"),
    "success": HexColor("#2E7D32"),
    "error": HexColor("#D32F2F"),
    "pending": HexColor("#ED6C02"),
    "border": HexColor("#CBD5E1"),
}


LEGACY_EVIDENCE_MARKER = "[EVIDENCIA_IMAGEN]"
DATA_IMAGE_MARKER = "data:image/"


# ============================================================
# UTILIDADES DE TEXTO Y FORMATO PARA DESARROLLADORES
# ============================================================

def clean_txt(value: Any) -> str:
    """
    Convierte un valor en texto seguro para Paragraph de ReportLab.
    """
    if value is None:
        return "-"

    text = str(value).strip()

    if not text:
        return "-"

    return html.escape(text)


def limitar_texto(
    value: Any,
    max_length: int = 500,
) -> str:
    """
    Limita el texto mostrado en una celda del PDF.
    """
    if value is None:
        return "-"

    text = str(value).strip()

    if not text:
        return "-"

    if len(text) <= max_length:
        return text

    return f"{text[:max_length]}..."


def format_code_for_pdf(
    value: Any,
    max_length: int = 1800,
) -> str:
    """
    Formatea diccionarios, listas, JSON o código fuente en HTML seguro
    respetando saltos de línea e indentación para Paragraph de ReportLab.
    """
    if value is None or value == "" or value == {} or value == []:
        return ""

    if isinstance(value, (dict, list)):
        try:
            raw = json.dumps(value, indent=2, ensure_ascii=False, default=str)
        except Exception:
            raw = str(value)
    elif isinstance(value, str):
        stripped = value.strip()
        if (stripped.startswith("{") and stripped.endswith("}")) or (
            stripped.startswith("[") and stripped.endswith("]")
        ):
            try:
                parsed = json.loads(stripped)
                raw = json.dumps(parsed, indent=2, ensure_ascii=False, default=str)
            except Exception:
                raw = value
        else:
            raw = value
    else:
        raw = str(value)

    raw = raw.strip()
    if not raw:
        return ""

    if len(raw) > max_length:
        raw = f"{raw[:max_length]}\n... [truncado a {max_length} caracteres]"

    escaped = html.escape(raw)
    escaped = escaped.replace("  ", "&nbsp;&nbsp;")
    escaped = escaped.replace("\t", "&nbsp;&nbsp;&nbsp;&nbsp;")
    escaped = escaped.replace("\r\n", "<br/>").replace("\n", "<br/>")
    return escaped


# ============================================================
# UTILIDADES DE IMÁGENES
# ============================================================

def _normalizar_imagen_a_bytes(
    image_source: Any,
) -> bytes:
    if isinstance(
        image_source,
        (bytes, bytearray),
    ):
        return bytes(image_source)

    if isinstance(
        image_source,
        io.BytesIO,
    ):
        image_source.seek(0)
        return image_source.read()

    if isinstance(
        image_source,
        (str, Path),
    ):
        image_path = Path(
            image_source
        ).resolve()

        return image_path.read_bytes()

    raise TypeError(
        "La fuente de imagen proporcionada no es compatible."
    )


def _crear_imagen_flowable(
    image_source: Any,
    max_width: float = 2.2 * inch,
    max_height: float = 1.8 * inch,
) -> RLImage | None:
    try:
        image_bytes = _normalizar_imagen_a_bytes(
            image_source
        )

        if not image_bytes:
            return None

        reportlab_stream = io.BytesIO()

        with PILImage.open(
            io.BytesIO(image_bytes)
        ) as image:
            width, height = image.size

            if width <= 0 or height <= 0:
                return None

            detected_format = (
                image.format or ""
            ).upper()

            if detected_format not in {
                "PNG",
                "JPEG",
                "JPG",
                "WEBP",
            }:
                logger.warning(
                    "Formato de imagen no permitido para PDF: %s",
                    detected_format,
                )

                return None

            scale = min(
                1.0,
                max_width / float(width),
                max_height / float(height),
            )

            new_width = width * scale
            new_height = height * scale

            if image.mode in ("RGBA", "LA") or (
                image.mode == "P" and "transparency" in image.info
            ):
                rgba_img = image.convert("RGBA")
                background = PILImage.new(
                    "RGB",
                    rgba_img.size,
                    (255, 255, 255),
                )
                background.paste(
                    rgba_img,
                    mask=rgba_img.split()[3],
                )
                background.save(
                    reportlab_stream,
                    format="PNG",
                )
            elif image.mode != "RGB":
                image.convert("RGB").save(
                    reportlab_stream,
                    format="PNG",
                )
            else:
                image.save(
                    reportlab_stream,
                    format="PNG",
                )

        reportlab_stream.seek(0)

        return RLImage(
            reportlab_stream,
            width=new_width,
            height=new_height,
        )

    except Exception as exc:
        logger.warning(
            "Error creando imagen para el PDF: %s",
            exc,
        )

        return None


# ============================================================
# EVIDENCIA HISTÓRICA BASE64
# ============================================================

def _separar_evidencia_legacy(
    valor_obtenido: str,
) -> tuple[str, str | None]:
    if not valor_obtenido:
        return "-", None

    raw_value = str(
        valor_obtenido
    ).strip()

    if not raw_value:
        return "-", None

    if LEGACY_EVIDENCE_MARKER in raw_value:
        observation, encoded_content = raw_value.split(
            LEGACY_EVIDENCE_MARKER,
            1,
        )

        observation = (
            observation.strip()
            or "Paso verificado"
        )

        encoded_content = (
            encoded_content
            .lstrip(":")
            .strip()
        )

        return (
            observation,
            encoded_content or None,
        )

    data_image_position = raw_value.find(
        DATA_IMAGE_MARKER
    )

    if data_image_position >= 0:
        observation = raw_value[
            :data_image_position
        ].strip()

        encoded_content = raw_value[
            data_image_position:
        ].strip()

        return (
            observation or "Paso verificado",
            encoded_content or None,
        )

    return raw_value, None


def _extraer_evidencia_legacy(
    valor_obtenido: str,
) -> tuple[str, bytes | None]:
    observation, encoded_content = (
        _separar_evidencia_legacy(
            valor_obtenido
        )
    )

    if not encoded_content:
        return observation, None

    base64_content = encoded_content

    if "base64," in base64_content:
        base64_content = base64_content.split(
            "base64,",
            1,
        )[1]

    base64_content = "".join(
        base64_content.split()
    )

    if not base64_content:
        return observation, None

    try:
        image_bytes = base64.b64decode(
            base64_content,
            validate=True,
        )

        if not image_bytes:
            return observation, None

        with PILImage.open(
            io.BytesIO(image_bytes)
        ) as image:
            detected_format = (
                image.format or ""
            ).upper()

            if detected_format not in {
                "PNG",
                "JPEG",
                "JPG",
                "WEBP",
            }:
                raise ValueError(
                    "El Base64 histórico no contiene "
                    "una imagen permitida."
                )

            image.verify()

        return observation, image_bytes

    except Exception as exc:
        logger.warning(
            "Evidencia Base64 histórica inválida: %s",
            exc,
        )

        return observation, None


def formatear_comentario_operador(texto: str) -> str:
    """
    Formatea el comentario del operador para que aparezca estructurado en renglones
    diferentes dentro de la misma celda de ReportLab:
    Comentario del Operador:
    - Dato de prueba: NRO DE EXPTE: 2026-25-381
    - Resultado esperado: MUESTRA LOS DATOS DEL EXPEDIENTE
    Paso: NO
    """
    if not texto:
        return ""
    texto_limpio = clean_txt(texto.strip())

    def _render_multilinea(texto_parte: str) -> str:
        # Preserva saltos de línea internos como <br/> con leve sangría en renglones siguientes
        sublineas = [sl.rstrip() for sl in texto_parte.replace("\r\n", "\n").split("\n")]
        if len(sublineas) <= 1:
            return texto_parte
        return "<br/>".join([sublineas[0]] + [f"&nbsp;&nbsp;{sl}" for sl in sublineas[1:]])

    # Si viene con separador ' | ' o pipes
    if "|" in texto_limpio and any(k in texto_limpio.lower() for k in ["dato de prueba", "resultado esperado", "resultado obtenido", "observación", "observacion", "paso:"]):
        partes = [p.strip() for p in texto_limpio.split("|") if p.strip()]
        lineas = ["<b>Comentario del Operador:</b>"]
        for p in partes:
            p_lower = p.lower()
            p_html = _render_multilinea(p)
            if p_lower.startswith("paso:"):
                es_si = "si" in p_lower
                color = "#2E7D32" if es_si else "#D32F2F"
                lineas.append(f'<font color="{color}"><b>{p_html}</b></font>')
            elif p_lower.startswith(("dato de prueba:", "resultado esperado:", "resultado obtenido:", "observación:", "observacion:")):
                idx_sep = p_html.find(":")
                if idx_sep != -1:
                    lineas.append(f"- <b>{p_html[:idx_sep + 1]}</b>{p_html[idx_sep + 1:]}")
                else:
                    lineas.append(f"- {p_html}")
            elif not p.startswith("-"):
                lineas.append(f"- {p_html}")
            else:
                lineas.append(p_html)
        return "<br/>".join(lineas)

    # Si viene con saltos de línea \n
    if "\n" in texto_limpio:
        partes = [p.rstrip() for p in texto_limpio.replace("\r\n", "\n").split("\n") if p.strip()]
        lineas = ["<b>Comentario del Operador:</b>"]
        for p in partes:
            p_lower = p.lower().strip()
            if p_lower.startswith("paso:"):
                es_si = "si" in p_lower
                color = "#2E7D32" if es_si else "#D32F2F"
                lineas.append(f'<font color="{color}"><b>{p}</b></font>')
            elif p_lower.startswith(("dato de prueba:", "resultado esperado:", "resultado obtenido:", "observación:", "observacion:")):
                idx_sep = p.find(":")
                if idx_sep != -1:
                    lineas.append(f"- <b>{p[:idx_sep + 1]}</b>{p[idx_sep + 1:]}")
                else:
                    lineas.append(f"- {p}")
            else:
                lineas.append(p)
        return "<br/>".join(lineas)

    return f"<b>Comentario del Operador:</b> {limitar_texto(texto_limpio, max_length=500)}"


def _obtener_observacion_sin_evidencia(
    valor_obtenido: str,
) -> str:
    observation, _encoded_content = (
        _separar_evidencia_legacy(
            valor_obtenido
        )
    )

    return observation


# ============================================================
# HELPERS PARA EVIDENCIAS NUEVAS
# ============================================================

def _es_evidencia_imagen(
    archivo_path: str,
    mime_type: str | None,
) -> bool:
    normalized_mime = (
        mime_type or ""
    ).lower()

    if normalized_mime.startswith(
        "image/"
    ):
        return True

    normalized_path = (
        archivo_path or ""
    ).lower()

    return normalized_path.endswith(
        (
            ".png",
            ".jpg",
            ".jpeg",
            ".webp",
        )
    )


def _crear_elementos_evidencias_nuevas(
    paso_ejecucion: EjecucionPaso,
    observacion_original: str,
    table_cell_style: ParagraphStyle,
) -> list[Any]:
    cell_elements: list[Any] = []

    observation = (
        _obtener_observacion_sin_evidencia(
            observacion_original
        )
    )

    if (
        observation
        and observation != "-"
        and not observation.startswith("{")
    ):
        cell_elements.append(
            Paragraph(
                formatear_comentario_operador(limitar_texto(observation, 500)),
                table_cell_style,
            )
        )

    evidencias = (
        getattr(
            paso_ejecucion,
            "evidencias",
            [],
        )
        or []
    )

    for evidencia in evidencias:
        archivo_path = (
            getattr(
                evidencia,
                "archivo_path",
                "",
            )
            or ""
        )

        if not archivo_path:
            continue

        mime_type = (
            getattr(
                evidencia,
                "mime_type",
                "",
            )
            or ""
        )

        nombre_original = (
            getattr(
                evidencia,
                "nombre_original",
                None,
            )
            or "Archivo adjunto"
        )

        es_imagen = _es_evidencia_imagen(
            archivo_path=archivo_path,
            mime_type=mime_type,
        )

        if cell_elements:
            cell_elements.append(
                Spacer(
                    1,
                    4,
                )
            )

        if es_imagen:
            image_bytes = None
            if evidence_storage.exists(archivo_path):
                try:
                    image_bytes = evidence_storage.read_evidence(archivo_path)
                except Exception:
                    image_bytes = None

            if not image_bytes:
                try:
                    db_bytes = getattr(evidencia, "contenido_bytes", None)
                    if db_bytes:
                        image_bytes = bytes(db_bytes)
                except Exception:
                    image_bytes = None

            if not image_bytes:
                logger.warning(
                    "No se encontró la imagen de evidencia (disco ni BD): %s",
                    archivo_path,
                )

                cell_elements.append(
                    Paragraph(
                        "<i>[Imagen no encontrada]</i>",
                        table_cell_style,
                    )
                )

                continue

            try:
                reportlab_image = (
                    _crear_imagen_flowable(
                        image_bytes,
                        max_width=2.2 * inch,
                        max_height=1.8 * inch,
                    )
                )

                if reportlab_image is not None:
                    cell_elements.append(
                        reportlab_image
                    )
                    if nombre_original:
                        cell_elements.append(
                            Spacer(1, 2)
                        )
                        cell_elements.append(
                            Paragraph(
                                f"<i>{clean_txt(limitar_texto(nombre_original, 60))}</i>",
                                table_cell_style,
                            )
                        )
                else:
                    cell_elements.append(
                        Paragraph(
                            "<i>[No se pudo procesar la imagen]</i>",
                            table_cell_style,
                        )
                    )

            except Exception as exc:
                logger.warning(
                    "Error cargando evidencia '%s' para PDF: %s",
                    archivo_path,
                    exc,
                )

                cell_elements.append(
                    Paragraph(
                        "<i>[Error cargando la imagen]</i>",
                        table_cell_style,
                    )
                )

        else:
            cell_elements.append(
                Paragraph(
                    (
                        "<i>[Documento adjunto: "
                        f"{clean_txt(nombre_original)}"
                        "]</i>"
                    ),
                    table_cell_style,
                )
            )

    return cell_elements


def _crear_elementos_evidencia_legacy(
    observacion_original: str,
    table_cell_style: ParagraphStyle,
) -> list[Any]:
    cell_elements: list[Any] = []

    observation, image_bytes = (
        _extraer_evidencia_legacy(
            observacion_original
        )
    )

    if (
        observation
        and observation != "-"
    ):
        cell_elements.append(
            Paragraph(
                clean_txt(
                    limitar_texto(
                        observation,
                        max_length=500,
                    )
                ),
                table_cell_style,
            )
        )

    if image_bytes:
        reportlab_image = (
            _crear_imagen_flowable(
                image_bytes,
                max_width=2.2 * inch,
                max_height=1.8 * inch,
            )
        )

        if reportlab_image is not None:
            if cell_elements:
                cell_elements.append(
                    Spacer(
                        1,
                        4,
                    )
                )

            cell_elements.append(
                reportlab_image
            )
        else:
            if cell_elements:
                cell_elements.append(
                    Spacer(
                        1,
                        4,
                    )
                )

            cell_elements.append(
                Paragraph(
                    "<i>[Captura histórica no procesable]</i>",
                    table_cell_style,
                )
            )

    elif (
        LEGACY_EVIDENCE_MARKER
        in observacion_original
        or DATA_IMAGE_MARKER
        in observacion_original
    ):
        if cell_elements:
            cell_elements.append(
                Spacer(
                    1,
                    4,
                )
            )

        cell_elements.append(
            Paragraph(
                "<i>[Captura histórica inválida o incompleta]</i>",
                table_cell_style,
            )
        )

    return cell_elements


# ============================================================
# BLOQUE TÉCNICO POR NATURALEZA DEL PASO (PARA EL DESARROLLADOR)
# ============================================================

def _construir_bloque_tecnico_desarrollador(
    index: int,
    paso_ejecucion: EjecucionPaso,
    usable_width: float,
    styles: dict[str, ParagraphStyle],
) -> list[Any]:
    """
    Construye una ficha técnica detallada para el desarrollador según
    la naturaleza del paso (API/Automático, SQL, Script, Simulado o Manual).
    """
    paso = getattr(paso_ejecucion, "paso", None)

    orden = (
        getattr(paso_ejecucion, "paso_orden", None)
        or getattr(paso_ejecucion, "orden", None)
        or getattr(paso, "orden", None)
        or index
    )
    nombre = (
        getattr(paso_ejecucion, "paso_nombre", None)
        or getattr(paso_ejecucion, "nombre", None)
        or getattr(paso, "nombre", None)
        or f"Paso {index}"
    )
    tipo_raw = (
        getattr(paso_ejecucion, "paso_tipo", None)
        or getattr(paso_ejecucion, "tipo", None)
        or getattr(paso, "tipo", None)
        or "manual"
    )
    tipo_norm = str(tipo_raw).strip().lower()

    resultado = (
        getattr(paso_ejecucion, "tipo_resultado", None)
        or getattr(paso_ejecucion, "resultado", None)
        or "pendiente"
    )

    duracion_ms = getattr(paso_ejecucion, "duracion_ms", None)
    duracion_txt = f"{duracion_ms:.1f} ms" if isinstance(duracion_ms, (int, float)) else "-"

    fecha_paso = getattr(paso_ejecucion, "fecha", None)
    fecha_paso_txt = (
        fecha_paso.strftime("%d/%m/%Y %H:%M:%S")
        if fecha_paso is not None and hasattr(fecha_paso, "strftime")
        else "-"
    )

    descripcion = (
        getattr(paso_ejecucion, "paso_descripcion", None)
        or getattr(paso, "descripcion", None)
        or ""
    )
    url_paso_diag = (
        getattr(paso_ejecucion, "paso_url", None)
        or getattr(paso, "url", None)
        or ""
    )
    detalle_adicional = (
        getattr(paso_ejecucion, "paso_detalle_adicional", None)
        or getattr(paso, "detalle_adicional", None)
        or ""
    )

    request_json = getattr(paso_ejecucion, "request_json", None) or {}
    response_json = getattr(paso_ejecucion, "response_json", None) or {}
    asserts_json = getattr(paso_ejecucion, "asserts_json", None) or []
    errores_json = getattr(paso_ejecucion, "errores_json", None) or []
    auditoria_json = getattr(paso_ejecucion, "auditoria_json", None) or {}
    parametros_json = getattr(paso, "parametros_json", None) or {}
    if isinstance(parametros_json, str):
        try:
            parametros_json = json.loads(parametros_json)
        except Exception:
            parametros_json = {}
    extraccion_contexto = getattr(paso, "extraccion_contexto", None) or {}
    codigo_fuente = getattr(paso, "codigo_fuente", None) or ""
    api_obj = getattr(paso, "api", None) if paso else None

    rows: list[list[Any]] = []

    # Cabecera del paso técnico
    etiqueta_naturaleza = {
        "automatico": "AUTOMÁTICO / API REST",
        "api": "AUTOMÁTICO / API REST",
        "mixto": "MIXTO / API REST",
        "sql": "CONSULTA / COMANDO SQL (BD)",
        "script": "SCRIPT PYTHON PERSONALIZADO",
        "simulado": "SIMULADO (MOCK API)",
        "manual": "VERIFICACIÓN MANUAL (OPERADOR)",
    }.get(tipo_norm, tipo_norm.upper())

    header_html = (
        f"<b>Paso #{clean_txt(orden)}: {clean_txt(nombre)}</b> &nbsp;|&nbsp; "
        f"<b>Naturaleza:</b> {clean_txt(etiqueta_naturaleza)} &nbsp;|&nbsp; "
        f"<b>Estado:</b> {clean_txt(resultado).upper()} &nbsp;|&nbsp; "
        f"<b>Duración:</b> {clean_txt(duracion_txt)} &nbsp;|&nbsp; "
        f"<b>Ejecutado:</b> {clean_txt(fecha_paso_txt)}"
    )
    rows.append([
        Paragraph(header_html, styles["step_header"]),
        "",
    ])

    if descripcion and str(descripcion).strip():
        rows.append([
            Paragraph("<b>Descripción / Objetivo QA:</b>", styles["label"]),
            Paragraph(clean_txt(descripcion), styles["value"]),
        ])

    if url_paso_diag and str(url_paso_diag).strip():
        rows.append([
            Paragraph("<b>URL:</b>", styles["label"]),
            Paragraph(f"<font color='#005CA2'><u>{clean_txt(url_paso_diag)}</u></font>", styles["value"]),
        ])

    if detalle_adicional and str(detalle_adicional).strip():
        rows.append([
            Paragraph("<b>Detalle Adicional:</b>", styles["label"]),
            Paragraph(clean_txt(detalle_adicional), styles["value"]),
        ])

    # --------------------------------------------------------
    # A) NATURALEZA: AUTOMÁTICO / API / MIXTO
    # --------------------------------------------------------
    if tipo_norm in ("automatico", "api", "mixto"):
        metodo_http = (
            (request_json.get("method") if isinstance(request_json, dict) else None)
            or getattr(api_obj, "metodo", None)
            or "GET"
        )
        base_api = (getattr(api_obj, "base_url", "") or "").rstrip("/") if api_obj else ""
        endp_api = (getattr(api_obj, "endpoint", "") or "").lstrip("/") if api_obj else ""
        url_http = (
            (request_json.get("url") if isinstance(request_json, dict) else None)
            or (f"{base_api}/{endp_api}" if api_obj and (base_api or endp_api) else None)
            or "-"
        )
        api_meta = []
        if api_obj:
            api_meta.append(f"Catálogo API: #{getattr(api_obj, 'id', '-')} ({getattr(api_obj, 'nombre', '')})")
            if getattr(api_obj, "timeout_segundos", None):
                api_meta.append(f"Timeout: {getattr(api_obj, 'timeout_segundos')}s")
            if getattr(api_obj, "auth_tipo", None) and getattr(api_obj, "auth_tipo") != "none":
                api_meta.append(f"Auth: {getattr(api_obj, 'auth_tipo').upper()}")

        endpoint_info = f"<b>[{clean_txt(metodo_http)}]</b> {clean_txt(url_http)}"
        if api_meta:
            endpoint_info += f"<br/><font color='#6C757D'>{clean_txt(' | '.join(api_meta))}</font>"

        rows.append([
            Paragraph("<b>Endpoint HTTP:</b>", styles["label"]),
            Paragraph(endpoint_info, styles["value"]),
        ])

        req_headers = (
            request_json.get("headers")
            if isinstance(request_json, dict) and request_json.get("headers")
            else (parametros_json.get("headers") if isinstance(parametros_json, dict) else None)
        )
        if req_headers:
            rows.append([
                Paragraph("<b>Request Headers:</b>", styles["label"]),
                Paragraph(format_code_for_pdf(req_headers, 1000), styles["code"]),
            ])

        req_query = (
            request_json.get("query")
            if isinstance(request_json, dict) and request_json.get("query")
            else (parametros_json.get("query_params") if isinstance(parametros_json, dict) else None)
        )
        if req_query:
            rows.append([
                Paragraph("<b>Query Params:</b>", styles["label"]),
                Paragraph(format_code_for_pdf(req_query, 800), styles["code"]),
            ])

        req_payload = (
            request_json.get("payload")
            if isinstance(request_json, dict) and request_json.get("payload") is not None
            else (parametros_json.get("body_raw") if isinstance(parametros_json, dict) else None)
        )
        if req_payload:
            rows.append([
                Paragraph("<b>Request Body / Payload:</b>", styles["label"]),
                Paragraph(format_code_for_pdf(req_payload, 1500), styles["code"]),
            ])

        status_code = response_json.get("status_code") if isinstance(response_json, dict) else None
        if status_code is not None:
            rows.append([
                Paragraph("<b>HTTP Status Code:</b>", styles["label"]),
                Paragraph(f"<b>{clean_txt(status_code)}</b>", styles["value"]),
            ])

        benchmark = response_json.get("benchmark") if isinstance(response_json, dict) else None
        if isinstance(benchmark, dict) and benchmark.get("iteraciones"):
            err_pct = benchmark.get("error_rate_pct", 0)
            err_color = "#C62828" if float(err_pct or 0) > 0 else "#2E7D32"
            bench_html = (
                f"Iteraciones: <b>{clean_txt(benchmark.get('iteraciones'))}</b> &nbsp;|&nbsp; "
                f"Concurrencia: <b>{clean_txt(benchmark.get('concurrencia'))}</b> &nbsp;|&nbsp; "
                f"Exitosas: <b>{clean_txt(benchmark.get('exitosas'))}</b> &nbsp;|&nbsp; "
                f"Error: <font color='{err_color}'><b>{clean_txt(err_pct)}%</b></font><br/>"
                f"Min: <b>{clean_txt(benchmark.get('min_ms'))} ms</b> &nbsp;|&nbsp; "
                f"Promedio: <b>{clean_txt(benchmark.get('avg_ms'))} ms</b> &nbsp;|&nbsp; "
                f"P50: <b>{clean_txt(benchmark.get('p50_ms'))} ms</b> &nbsp;|&nbsp; "
                f"P95: <b>{clean_txt(benchmark.get('p95_ms'))} ms</b> &nbsp;|&nbsp; "
                f"Máx: <b>{clean_txt(benchmark.get('max_ms'))} ms</b> &nbsp;|&nbsp; "
                f"RPS: <b>{clean_txt(benchmark.get('rps'))}</b>"
            )
            rows.append([
                Paragraph("<b>Benchmark HTTP (Carga):</b>", styles["label"]),
                Paragraph(bench_html, styles["value"]),
            ])

        res_headers = response_json.get("headers") if isinstance(response_json, dict) else None
        if isinstance(res_headers, dict) and res_headers:
            # Mostrar cabeceras principales para no saturar con cabeceras irrelevantes
            filtered_headers = {
                k: v
                for k, v in list(res_headers.items())[:12]
            }
            rows.append([
                Paragraph("<b>Response Headers:</b>", styles["label"]),
                Paragraph(format_code_for_pdf(filtered_headers, 1000), styles["code"]),
            ])

        res_body = None
        if isinstance(response_json, dict):
            res_body = (
                response_json.get("json")
                if response_json.get("json") is not None
                else (
                    response_json.get("body")
                    or response_json.get("error_message")
                    or response_json
                )
            )
        if res_body is None:
            val_obt = getattr(paso_ejecucion, "valor_obtenido", None)
            if val_obt and LEGACY_EVIDENCE_MARKER not in str(val_obt) and DATA_IMAGE_MARKER not in str(val_obt):
                res_body = val_obt

        if res_body:
            rows.append([
                Paragraph("<b>Response Body / JSON:</b>", styles["label"]),
                Paragraph(format_code_for_pdf(res_body, 1800), styles["code"]),
            ])

    # --------------------------------------------------------
    # B) NATURALEZA: SQL (BASE DE DATOS)
    # --------------------------------------------------------
    elif tipo_norm == "sql":
        db_host = (
            (request_json.get("host") if isinstance(request_json, dict) else None)
            or (parametros_json.get("db_host") if isinstance(parametros_json, dict) else None)
            or "127.0.0.1"
        )
        db_port = (parametros_json.get("db_port") if isinstance(parametros_json, dict) else None) or "5432"
        db_name = (
            (request_json.get("db") if isinstance(request_json, dict) else None)
            or (parametros_json.get("db_name") if isinstance(parametros_json, dict) else None)
            or "testing_tool_db"
        )
        db_user = (parametros_json.get("db_user") if isinstance(parametros_json, dict) else None) or "postgres"

        rows.append([
            Paragraph("<b>Conexión BD Destino:</b>", styles["label"]),
            Paragraph(
                f"Host: <b>{clean_txt(db_host)}:{clean_txt(db_port)}</b> &nbsp;|&nbsp; "
                f"Base de Datos: <b>{clean_txt(db_name)}</b> &nbsp;|&nbsp; "
                f"Usuario: <b>{clean_txt(db_user)}</b>",
                styles["value"],
            ),
        ])

        sql_query = (
            (request_json.get("sql") if isinstance(request_json, dict) else None)
            or codigo_fuente
        )
        if sql_query:
            rows.append([
                Paragraph("<b>Sentencia SQL Ejecutada:</b>", styles["label"]),
                Paragraph(format_code_for_pdf(sql_query, 1500), styles["code"]),
            ])

        if response_json:
            explain_data = response_json.get("explain_analyze") if isinstance(response_json, dict) else None
            if isinstance(explain_data, dict):
                if explain_data.get("error"):
                    rows.append([
                        Paragraph("<b>EXPLAIN ANALYZE (PostgreSQL):</b>", styles["label"]),
                        Paragraph(f"<font color='#C62828'>{clean_txt(explain_data.get('error'))}</font>", styles["value"]),
                    ])
                else:
                    diag_color = "#C62828" if explain_data.get("has_seq_scan") else "#2E7D32"
                    exp_html = (
                        f"Execution Time: <b>{clean_txt(explain_data.get('execution_time_ms'))} ms</b> &nbsp;|&nbsp; "
                        f"Planning Time: <b>{clean_txt(explain_data.get('planning_time_ms'))} ms</b> &nbsp;|&nbsp; "
                        f"Filas reales: <b>{clean_txt(explain_data.get('actual_rows'))}</b><br/>"
                        f"Buffers Shared Hit / Read: <b>{clean_txt(explain_data.get('shared_hit_blocks'))} / {clean_txt(explain_data.get('shared_read_blocks'))}</b><br/>"
                        f"<font color='{diag_color}'><b>{clean_txt(explain_data.get('diagnostico'))}</b></font>"
                    )
                    rows.append([
                        Paragraph("<b>EXPLAIN ANALYZE (PostgreSQL):</b>", styles["label"]),
                        Paragraph(exp_html, styles["value"]),
                    ])
            rows.append([
                Paragraph("<b>Resultado SQL:</b>", styles["label"]),
                Paragraph(format_code_for_pdf(response_json, 1800), styles["code"]),
            ])

    # --------------------------------------------------------
    # C) NATURALEZA: SCRIPT PYTHON
    # --------------------------------------------------------
    elif tipo_norm == "script":
        if codigo_fuente:
            rows.append([
                Paragraph("<b>Código Fuente (Script):</b>", styles["label"]),
                Paragraph(format_code_for_pdf(codigo_fuente, 1800), styles["code"]),
            ])
        if request_json:
            rows.append([
                Paragraph("<b>Contexto / Entrada:</b>", styles["label"]),
                Paragraph(format_code_for_pdf(request_json, 1000), styles["code"]),
            ])
        salida_script = response_json or getattr(paso_ejecucion, "valor_obtenido", None)
        if salida_script:
            rows.append([
                Paragraph("<b>Salida del Script:</b>", styles["label"]),
                Paragraph(format_code_for_pdf(salida_script, 1500), styles["code"]),
            ])

    # --------------------------------------------------------
    # C2) NATURALEZA: NAVEGADOR / UI (PLAYWRIGHT)
    # --------------------------------------------------------
    elif tipo_norm == "ui_playwright":
        if isinstance(request_json, dict):
            ui_url_req = request_json.get("url")
            if ui_url_req:
                rows.append([
                    Paragraph("<b>URL Inicial (Playwright):</b>", styles["label"]),
                    Paragraph(clean_txt(ui_url_req), styles["value"]),
                ])
            acciones = request_json.get("acciones") or []
            if acciones:
                rows.append([
                    Paragraph("<b>Acciones UI Ejecutadas:</b>", styles["label"]),
                    Paragraph(format_code_for_pdf(acciones, 1200), styles["code"]),
                ])

        if isinstance(response_json, dict):
            if response_json.get("final_url"):
                rows.append([
                    Paragraph("<b>URL Final / Título:</b>", styles["label"]),
                    Paragraph(
                        f"{clean_txt(response_json.get('final_url'))}<br/>"
                        f"Título: <b>{clean_txt(response_json.get('page_title') or '-')}</b>",
                        styles["value"],
                    ),
                ])
            ui_m = response_json.get("ui_metrics")
            if isinstance(ui_m, dict):
                net_err = ui_m.get("network_errors", 0)
                err_col = "#C62828" if int(net_err or 0) > 0 else "#2E7D32"
                ui_html = (
                    f"Acciones ejecutadas: <b>{clean_txt(ui_m.get('acciones_ejecutadas'))}</b> &nbsp;|&nbsp; "
                    f"Filtro Red: <b>{clean_txt(ui_m.get('network_filter'))}</b><br/>"
                    f"Peticiones HTTP (Debounce): <b>{clean_txt(ui_m.get('network_requests_count'))}</b> &nbsp;|&nbsp; "
                    f"Errores HTTP: <font color='{err_col}'><b>{clean_txt(net_err)}</b></font><br/>"
                    f"Latencia Red — Promedio: <b>{clean_txt(ui_m.get('network_avg_ms'))} ms</b> &nbsp;|&nbsp; "
                    f"P95: <b>{clean_txt(ui_m.get('network_p95_ms'))} ms</b> &nbsp;|&nbsp; "
                    f"Máx: <b>{clean_txt(ui_m.get('network_max_ms'))} ms</b>"
                )
                rows.append([
                    Paragraph("<b>Métricas UI / Red (Playwright):</b>", styles["label"]),
                    Paragraph(ui_html, styles["value"]),
                ])
                reqs_det = ui_m.get("requests_detalle") or []
                if reqs_det:
                    rows.append([
                        Paragraph("<b>Peticiones XHR/Fetch Capturadas:</b>", styles["label"]),
                        Paragraph(format_code_for_pdf(reqs_det, 1200), styles["code"]),
                    ])

    # --------------------------------------------------------
    # D) NATURALEZA: SIMULADO (MOCK)
    # --------------------------------------------------------
    elif tipo_norm == "simulado":
        if parametros_json:
            rows.append([
                Paragraph("<b>Parámetros Mock:</b>", styles["label"]),
                Paragraph(format_code_for_pdf(parametros_json, 1000), styles["code"]),
            ])
        if response_json:
            rows.append([
                Paragraph("<b>Respuesta Simulada:</b>", styles["label"]),
                Paragraph(format_code_for_pdf(response_json, 1000), styles["code"]),
            ])

    # --------------------------------------------------------
    # E) NATURALEZA: MANUAL
    # --------------------------------------------------------
    else:
        obs_limpia = _obtener_observacion_sin_evidencia(
            str(getattr(paso_ejecucion, "valor_obtenido", "") or "")
        )
        if obs_limpia and obs_limpia != "-":
            rows.append([
                Paragraph("<b>Resultado del Operador:</b>", styles["label"]),
                Paragraph(formatear_comentario_operador(obs_limpia), styles["value"]),
            ])
        evs = getattr(paso_ejecucion, "evidencias", None) or []
        if evs:
            nombres_ev = [
                getattr(e, "nombre_original", None) or getattr(e, "archivo_path", "evidencia")
                for e in evs
            ]
            rows.append([
                Paragraph("<b>Archivos de Evidencia:</b>", styles["label"]),
                Paragraph(clean_txt(", ".join(str(n) for n in nombres_ev)), styles["value"]),
            ])

    # --------------------------------------------------------
    # EXTRACCIÓN DE VARIABLES AL CONTEXTO (SI APLICA)
    # --------------------------------------------------------
    if isinstance(extraccion_contexto, dict) and extraccion_contexto:
        ctx_despues = (
            auditoria_json.get("contexto_despues")
            if isinstance(auditoria_json, dict) and isinstance(auditoria_json.get("contexto_despues"), dict)
            else {}
        )
        lineas_ext = []
        for var_name, expr in extraccion_contexto.items():
            val_cap = ctx_despues.get(var_name)
            if val_cap is not None:
                lineas_ext.append(
                    f"• <b>{clean_txt(var_name)}</b> (desde <font face='Courier'>{clean_txt(expr)}</font>) = "
                    f"<font face='Courier'>{clean_txt(limitar_texto(val_cap, 120))}</font>"
                )
            else:
                lineas_ext.append(
                    f"• <b>{clean_txt(var_name)}</b> (desde <font face='Courier'>{clean_txt(expr)}</font>)"
                )
        rows.append([
            Paragraph("<b>Variables Extraídas:</b>", styles["label"]),
            Paragraph("<br/>".join(lineas_ext), styles["value"]),
        ])

    # --------------------------------------------------------
    # ASERCIONES EVALUADAS (ASSERTS)
    # --------------------------------------------------------
    asserts_source = (
        asserts_json
        or (auditoria_json.get("asserts_evaluados") if isinstance(auditoria_json, dict) else None)
        or getattr(paso_ejecucion, "asserts_snapshot", None)
    )
    if not asserts_source and paso is not None:
        paso_asserts = getattr(paso, "asserts", None) or []
        asserts_source = [
            {
                "orden": getattr(a, "orden", idx + 1),
                "tipo": getattr(a, "tipo", ""),
                "expresion": getattr(a, "expresion", ""),
                "operador": getattr(a, "operador", ""),
                "esperado": getattr(a, "valor_esperado", ""),
                "obtenido": "-",
                "pass": None,
                "mensaje_error": getattr(a, "mensaje_error", ""),
            }
            for idx, a in enumerate(paso_asserts)
        ]

    if isinstance(asserts_source, list) and len(asserts_source) > 0:
        lineas_asserts = []
        for idx_a, a_item in enumerate(asserts_source, start=1):
            if not isinstance(a_item, dict):
                continue
            a_orden = a_item.get("orden") or idx_a
            a_tipo = a_item.get("tipo") or "status_code"
            a_expr = a_item.get("expresion") or ""
            a_op = a_item.get("operador") or "equals"
            a_esp = a_item.get("esperado") if "esperado" in a_item else a_item.get("valor_esperado", "")
            a_obt = a_item.get("obtenido", "-")
            a_pass = a_item.get("pass")
            a_msg = a_item.get("mensaje_error") or ""

            if a_pass is True:
                badge = "<font color='#2E7D32'><b>[PASS]</b></font>"
            elif a_pass is False:
                badge = "<font color='#D32F2F'><b>[FAIL]</b></font>"
            else:
                badge = "<font color='#6C757D'><b>[CONFIGURADO]</b></font>"

            expr_part = f" (<font face='Courier'>{clean_txt(a_expr)}</font>)" if a_expr else ""
            linea = (
                f"{badge} <b>Assert #{clean_txt(a_orden)}</b> [{clean_txt(a_tipo)}{expr_part}] "
                f"— Op: <b>{clean_txt(a_op)}</b> | "
                f"Esperado: <font face='Courier'>{clean_txt(limitar_texto(a_esp, 120))}</font> | "
                f"Obtenido: <font face='Courier'>{clean_txt(limitar_texto(a_obt, 120))}</font>"
            )
            if a_pass is False and a_msg:
                linea += f"<br/>&nbsp;&nbsp;&nbsp;<font color='#D32F2F'>↳ Motivo fallo: {clean_txt(a_msg)}</font>"
            lineas_asserts.append(linea)

        if lineas_asserts:
            rows.append([
                Paragraph("<b>Aserciones (Asserts):</b>", styles["label"]),
                Paragraph("<br/>".join(lineas_asserts), styles["value"]),
            ])

    # --------------------------------------------------------
    # ERRORES TÉCNICOS / TRAZAS DE FALLO
    # --------------------------------------------------------
    errores_lista: list[str] = []
    if isinstance(errores_json, list):
        errores_lista.extend(str(e) for e in errores_json if e)
    err_resp = (
        (response_json.get("error_message") or response_json.get("error"))
        if isinstance(response_json, dict)
        else None
    )
    if err_resp and str(err_resp) not in errores_lista:
        errores_lista.append(str(err_resp))

    if errores_lista:
        err_html = "<br/>".join(
            f"<font color='#D32F2F'>• {clean_txt(limitar_texto(e, 600))}</font>"
            for e in errores_lista
        )
        rows.append([
            Paragraph("<font color='#D32F2F'><b>Errores / Diagnóstico:</b></font>", styles["label"]),
            Paragraph(err_html, styles["value"]),
        ])

    card_table = Table(
        rows,
        colWidths=[usable_width * 0.22, usable_width * 0.78],
    )
    card_table.setStyle(
        TableStyle(
            [
                ("SPAN", (0, 0), (1, 0)),
                ("BACKGROUND", (0, 0), (1, 0), COLORS["bg_sub_header"]),
                ("BACKGROUND", (0, 1), (0, -1), COLORS["bg_alt"]),
                ("GRID", (0, 0), (-1, -1), 0.5, COLORS["border"]),
                ("LEFTPADDING", (0, 0), (-1, -1), 5),
                ("RIGHTPADDING", (0, 0), (-1, -1), 5),
                ("TOPPADDING", (0, 0), (-1, -1), 4),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ]
        )
    )

    return [card_table, Spacer(1, 8)]


# ============================================================
# NOMBRE DE ARCHIVO SUGERIDO
# ============================================================

def construir_nombre_archivo_pdf(
    ejecucion_id: int,
    caso: CasoPrueba | None,
) -> str:
    """
    Genera el nombre de archivo sugerido para el PDF:
    nombre del proyecto + acrónimo del módulo + acrónimo del caso + nombre del caso
    Ej: SIDET_MOD-02_C01: Búsqueda de expedientes.pdf
    """
    # 1. Proyecto
    proyecto_nombre = ""
    modulo_obj = getattr(caso, "modulo", None) if caso else None
    if modulo_obj and getattr(modulo_obj, "proyecto", None):
        proyecto_nombre = (modulo_obj.proyecto.nombre or "").strip()
    if not proyecto_nombre:
        proyecto_nombre = "PROYECTO"

    # 2. Acrónimo módulo
    mod_acronimo = ""
    if modulo_obj:
        m_nombre = (modulo_obj.nombre or "").strip()
        m_match = re.match(
            r"^(MOD[-\s_]?\d+[A-Za-z]?|[A-Z]{2,6}[-\s_]?\d*)\s*[-:]",
            m_nombre,
            re.IGNORECASE,
        )
        if m_match:
            mod_acronimo = m_match.group(1).strip().replace(" ", "-").upper()
        elif re.match(r"^(MOD[-\s_]?\d+[A-Za-z]?)$", m_nombre, re.IGNORECASE):
            mod_acronimo = m_nombre.replace(" ", "-").upper()
        else:
            mod_id = getattr(modulo_obj, "id", 0) or 0
            mod_acronimo = f"MOD-{mod_id:02d}"
    else:
        mod_acronimo = "MOD-00"

    # 3. Caso: acrónimo y nombre
    caso_nombre = (getattr(caso, "nombre", None) or "").strip() if caso else ""
    caso_id = getattr(caso, "id", 0) or 0
    if not caso_nombre:
        caso_part = f"C{caso_id:02d}_Ejecucion-{ejecucion_id}"
    else:
        c_match = re.match(
            r"^(C\d+|CP[-\s_]?\d+)\s*[-:]\s*(.+)$",
            caso_nombre,
            re.IGNORECASE,
        )
        if c_match:
            acronimo_c = c_match.group(1).upper()
            resto_c = c_match.group(2).strip()
            caso_part = f"{acronimo_c}: {resto_c}"
        elif re.match(r"^(C\d+|CP[-\s_]?\d+)$", caso_nombre, re.IGNORECASE):
            caso_part = caso_nombre.upper()
        else:
            caso_part = f"C{caso_id:02d}: {caso_nombre}"

    base_name = f"{proyecto_nombre}_{mod_acronimo}_{caso_part}"
    return f"{base_name}.pdf"


# ============================================================
# GENERACIÓN DEL PDF
# ============================================================

def generar_pdf_ejecucion_bytes(
    ejecucion: Ejecucion,
    pasos_ejecucion: list[EjecucionPaso],
    caso: CasoPrueba | None,
) -> bytes:
    """
    Genera el contenido completo del reporte PDF de una ejecución.
    """

    buffer = io.BytesIO()

    modulo_nombre = None
    if caso and getattr(caso, "modulo", None):
        modulo_nombre = getattr(caso.modulo, "nombre", None)
    elif getattr(ejecucion, "modulo_nombre", None):
        modulo_nombre = getattr(ejecucion, "modulo_nombre", None)

    doc_title = f"Reporte de ejecución #{ejecucion.id}"
    if modulo_nombre:
        doc_title = f"{doc_title} - {modulo_nombre}"

    doc = SimpleDocTemplate(
        buffer,
        pagesize=LETTER,
        leftMargin=0.5 * inch,
        rightMargin=0.5 * inch,
        topMargin=0.5 * inch,
        bottomMargin=0.5 * inch,
        title=doc_title,
        author="Testing Tool",
    )

    usable_width = doc.width


    # ========================================================
    # ESTILOS
    # ========================================================

    title_style = ParagraphStyle(
        name="PdfDocumentTitle",
        fontName="Helvetica-Bold",
        fontSize=15,
        textColor=COLORS["heading"],
        leading=19,
        spaceAfter=4,
    )

    subtitle_style = ParagraphStyle(
        name="PdfSubtitle",
        fontName="Helvetica",
        fontSize=10,
        textColor=COLORS["muted"],
        leading=14,
    )

    section_style = ParagraphStyle(
        name="PdfSectionTitle",
        fontName="Helvetica-Bold",
        fontSize=12,
        textColor=COLORS["heading"],
        leading=16,
        spaceBefore=10,
        spaceAfter=6,
    )

    body_style = ParagraphStyle(
        name="PdfBodyText",
        fontName="Helvetica",
        fontSize=9,
        textColor=COLORS["body"],
        leading=12,
    )

    table_header_style = ParagraphStyle(
        name="PdfTableHeader",
        fontName="Helvetica-Bold",
        fontSize=8,
        textColor=COLORS["white"],
        leading=10,
    )

    table_cell_style = ParagraphStyle(
        name="PdfTableCell",
        fontName="Helvetica",
        fontSize=8,
        textColor=COLORS["body"],
        leading=10,
    )

    dev_styles = {
        "step_header": ParagraphStyle(
            name="PdfDevStepHeader",
            fontName="Helvetica-Bold",
            fontSize=8.5,
            textColor=COLORS["heading"],
            leading=11,
        ),
        "label": ParagraphStyle(
            name="PdfDevLabel",
            fontName="Helvetica-Bold",
            fontSize=7.5,
            textColor=COLORS["body"],
            leading=10,
        ),
        "value": ParagraphStyle(
            name="PdfDevValue",
            fontName="Helvetica",
            fontSize=7.5,
            textColor=COLORS["body"],
            leading=10,
        ),
        "code": ParagraphStyle(
            name="PdfDevCode",
            fontName="Courier",
            fontSize=7,
            textColor=HexColor("#0F172A"),
            leading=9.5,
            backColor=COLORS["bg_code"],
        ),
    }

    story: list[Any] = []


    # ========================================================
    # CABECERA
    # ========================================================

    titulo_texto = f"REPORTE TÉCNICO DE EJECUCIÓN #{ejecucion.id}"
    if modulo_nombre:
        titulo_texto = f"{titulo_texto} - {modulo_nombre}"

    story.append(
        Paragraph(
            clean_txt(titulo_texto),
            title_style,
        )
    )

    story.append(
        Paragraph(
            (
                "Sistema de Gestión de Testing "
                "&amp; Calidad Institucional"
            ),
            subtitle_style,
        )
    )

    story.append(
        Spacer(
            1,
            4,
        )
    )


    # ========================================================
    # DATOS GENERALES
    # ========================================================

    fecha_value = (
        getattr(
            ejecucion,
            "fecha_inicio",
            None,
        )
        or getattr(
            ejecucion,
            "fecha",
            None,
        )
        or getattr(
            ejecucion,
            "iniciado_en",
            None,
        )
    )

    if (
        fecha_value is not None
        and hasattr(
            fecha_value,
            "strftime",
        )
    ):
        fecha_text = fecha_value.strftime(
            "%d/%m/%Y %H:%M:%S"
        )
    else:
        fecha_text = "-"

    resultado_global = clean_txt(
        getattr(
            ejecucion,
            "resultado_global",
            None,
        )
        or getattr(
            ejecucion,
            "estado",
            None,
        )
        or "pendiente"
    ).upper()

    caso_nombre = clean_txt(
        getattr(
            caso,
            "nombre",
            None,
        )
        or getattr(
            ejecucion,
            "caso_nombre",
            None,
        )
        or "N/A"
    )

    caso_objetivo = clean_txt(
        getattr(
            caso,
            "objetivo",
            None,
        )
        or "-"
    )

    modo_text = clean_txt(
        getattr(
            ejecucion,
            "modo",
            None,
        )
        or "manual"
    ).capitalize()

    porcentaje = getattr(
        ejecucion,
        "porcentaje_aceptacion",
        None,
    )

    if porcentaje is None:
        porcentaje = 0

    porcentaje_text = (
        f"{porcentaje}%"
    )

    duracion_exec = (
        getattr(ejecucion, "duracion_ms", None)
        or getattr(ejecucion, "duracion_total_ms", None)
    )
    duracion_exec_txt = (
        f"{duracion_exec} ms ({duracion_exec / 1000.0:.2f} s)"
        if isinstance(duracion_exec, (int, float))
        else "-"
    )

    entorno_obj = getattr(ejecucion, "entorno", None)
    if entorno_obj is not None:
        entorno_txt = f"{getattr(entorno_obj, 'nombre', '')} ({getattr(entorno_obj, 'base_url', '') or ''})".strip(" ()")
    else:
        ctx_ej = getattr(ejecucion, "contexto", None) or {}
        if isinstance(ctx_ej, dict) and ctx_ej.get("_entorno_nombre"):
            e_nom = str(ctx_ej.get("_entorno_nombre") or "").strip()
            e_url = str(ctx_ej.get("_entorno_base_url") or ctx_ej.get("base_url") or "").strip()
            entorno_txt = f"{e_nom} ({e_url})" if e_url else e_nom
        else:
            entorno_txt = "-"

    resumen_data = [
        [
            Paragraph(
                "<b>Ejecución ID:</b>",
                body_style,
            ),
            Paragraph(
                f"#{ejecucion.id}",
                body_style,
            ),
            Paragraph(
                "<b>Fecha/Hora:</b>",
                body_style,
            ),
            Paragraph(
                clean_txt(
                    fecha_text
                ),
                body_style,
            ),
        ],
        [
            Paragraph(
                "<b>Caso de Prueba:</b>",
                body_style,
            ),
            Paragraph(
                caso_nombre,
                body_style,
            ),
            Paragraph(
                "<b>Resultado Global:</b>",
                body_style,
            ),
            Paragraph(
                (
                    f"<b>{resultado_global}</b>"
                ),
                body_style,
            ),
        ],
        [
            Paragraph(
                "<b>Porcentaje Aceptación:</b>",
                body_style,
            ),
            Paragraph(
                clean_txt(
                    porcentaje_text
                ),
                body_style,
            ),
            Paragraph(
                "<b>Modo / Duración:</b>",
                body_style,
            ),
            Paragraph(
                f"{modo_text} ({clean_txt(duracion_exec_txt)})",
                body_style,
            ),
        ],
        [
            Paragraph(
                "<b>Objetivo del Caso:</b>",
                body_style,
            ),
            Paragraph(
                caso_objetivo,
                body_style,
            ),
            Paragraph(
                "<b>Entorno:</b>",
                body_style,
            ),
            Paragraph(
                clean_txt(entorno_txt),
                body_style,
            ),
        ],
    ]

    usuario_prueba_txt = getattr(caso, "usuario_prueba", None) if caso else None
    perfil_prueba_txt = getattr(caso, "perfil_prueba", None) if caso else None
    if usuario_prueba_txt or perfil_prueba_txt:
        resumen_data.append([
            Paragraph("<b>Usuario de Prueba:</b>", body_style),
            Paragraph(clean_txt(usuario_prueba_txt or "-"), body_style),
            Paragraph("<b>Perfil / Rol Evaluado:</b>", body_style),
            Paragraph(clean_txt(perfil_prueba_txt or "-"), body_style),
        ])

    ctx_pdf = ejecucion.contexto if isinstance(ejecucion.contexto, dict) else {}
    tel_pdf = ctx_pdf.get("telemetria") if isinstance(ctx_pdf.get("telemetria"), dict) else None
    if tel_pdf:
        cpu_txt = f"{tel_pdf.get('cpu_max_pct')}%" if tel_pdf.get("cpu_max_pct") is not None else "-"
        ram_txt = f"{tel_pdf.get('ram_max_pct')}%" if tel_pdf.get("ram_max_pct") is not None else "-"
        pg_act = tel_pdf.get("pg_conexiones_activas_max")
        pg_tot = tel_pdf.get("pg_conexiones_total_max")
        pg_txt = f"{pg_act} activas / {pg_tot} totales" if pg_tot is not None else "-"
        resumen_data.append([
            Paragraph("<b>Telemetría CPU / RAM:</b>", body_style),
            Paragraph(f"CPU máx: <b>{clean_txt(cpu_txt)}</b> | RAM máx: <b>{clean_txt(ram_txt)}</b>", body_style),
            Paragraph("<b>Conexiones PostgreSQL:</b>", body_style),
            Paragraph(f"<b>{clean_txt(pg_txt)}</b>", body_style),
        ])

    resumen_table = Table(
        resumen_data,
        colWidths=[
            usable_width * 0.20,
            usable_width * 0.30,
            usable_width * 0.20,
            usable_width * 0.30,
        ],
    )

    resumen_table.setStyle(
        TableStyle(
            [
                (
                    "BACKGROUND",
                    (0, 0),
                    (-1, -1),
                    COLORS["bg_alt"],
                ),
                (
                    "GRID",
                    (0, 0),
                    (-1, -1),
                    0.5,
                    HexColor("#E0E0E0"),
                ),
                (
                    "LEFTPADDING",
                    (0, 0),
                    (-1, -1),
                    5,
                ),
                (
                    "RIGHTPADDING",
                    (0, 0),
                    (-1, -1),
                    5,
                ),
                (
                    "TOPPADDING",
                    (0, 0),
                    (-1, -1),
                    5,
                ),
                (
                    "BOTTOMPADDING",
                    (0, 0),
                    (-1, -1),
                    5,
                ),
                (
                    "VALIGN",
                    (0, 0),
                    (-1, -1),
                    "MIDDLE",
                ),
            ]
        )
    )

    story.append(
        resumen_table
    )

    story.append(
        Spacer(
            1,
            10,
        )
    )


    # ========================================================
    # TABLA RESUMEN DE PASOS DE LA EJECUCIÓN
    # ========================================================

    story.append(
        Paragraph(
            "Detalle de Pasos Ejecutados",
            section_style,
        )
    )

    headers = [
        "Ord",
        "Acción / Paso / Detalle Adicional",
        "Tipo",
        "Resultado",
        "Observación / Evidencia",
    ]

    table_rows: list[list[Any]] = [
        [
            Paragraph(
                clean_txt(header),
                table_header_style,
            )
            for header in headers
        ]
    ]

    for index, paso_ejecucion in enumerate(
        pasos_ejecucion,
        start=1,
    ):
        paso = getattr(
            paso_ejecucion,
            "paso",
            None,
        )

        orden = (
            getattr(
                paso_ejecucion,
                "paso_orden",
                None,
            )
            or getattr(
                paso_ejecucion,
                "orden",
                None,
            )
            or getattr(
                paso,
                "orden",
                None,
            )
            or index
        )

        nombre = (
            getattr(
                paso_ejecucion,
                "paso_nombre",
                None,
            )
            or getattr(
                paso_ejecucion,
                "nombre",
                None,
            )
            or getattr(
                paso,
                "nombre",
                None,
            )
            or f"Paso {index}"
        )

        descripcion_paso = (
            getattr(paso_ejecucion, "paso_descripcion", None)
            or getattr(paso, "descripcion", None)
            or ""
        )

        url_paso_resumen = (
            getattr(paso_ejecucion, "paso_url", None)
            or getattr(paso, "url", None)
            or ""
        )
        detalle_adicional_paso = (
            getattr(paso_ejecucion, "paso_detalle_adicional", None)
            or getattr(paso, "detalle_adicional", None)
            or ""
        )

        tipo = (
            getattr(
                paso_ejecucion,
                "paso_tipo",
                None,
            )
            or getattr(
                paso_ejecucion,
                "tipo",
                None,
            )
            or getattr(
                paso,
                "tipo",
                None,
            )
            or "MANUAL"
        )

        resultado = (
            getattr(
                paso_ejecucion,
                "tipo_resultado",
                None,
            )
            or getattr(
                paso_ejecucion,
                "resultado",
                None,
            )
            or "pendiente"
        )

        observacion_original = str(
            getattr(
                paso_ejecucion,
                "valor_obtenido",
                None,
            )
            or "-"
        )

        evidencias_nuevas = (
            getattr(
                paso_ejecucion,
                "evidencias",
                [],
            )
            or []
        )

        # Construcción de celda de Nombre + Descripción + URL + Detalle Adicional
        accion_html = f"<b>{clean_txt(nombre)}</b>"
        if descripcion_paso and str(descripcion_paso).strip() and str(descripcion_paso).strip() != str(nombre).strip():
            accion_html += f"<br/><font color='#495057'>{clean_txt(limitar_texto(descripcion_paso, 250))}</font>"
        if url_paso_resumen and str(url_paso_resumen).strip():
            accion_html += (
                f"<br/><font color='#005CA2'><b>URL:</b> "
                f"{clean_txt(limitar_texto(url_paso_resumen, 150))}</font>"
            )
        if detalle_adicional_paso and str(detalle_adicional_paso).strip():
            accion_html += (
                f"<br/><font color='#005CA2'><b>Detalle adicional:</b> "
                f"{clean_txt(limitar_texto(detalle_adicional_paso, 300))}</font>"
            )

        cell_elements: list[Any] = []

        obs_limpia = _obtener_observacion_sin_evidencia(observacion_original)
        es_manual = str(tipo).upper() in ("MANUAL", "VERIFICACION MANUAL")

        # Recuperar aserciones evaluadas para pasos automáticos / SQL / Script
        asserts_resumen = (
            getattr(paso_ejecucion, "asserts_json", None)
            or (getattr(paso_ejecucion, "auditoria_json", {}).get("asserts_evaluados") if isinstance(getattr(paso_ejecucion, "auditoria_json", None), dict) else None)
            or getattr(paso_ejecucion, "asserts_snapshot", None)
        )

        if evidencias_nuevas:
            # Sistema nuevo con archivos físicos y comentario
            cell_elements = (
                _crear_elementos_evidencias_nuevas(
                    paso_ejecucion=paso_ejecucion,
                    observacion_original=observacion_original,
                    table_cell_style=table_cell_style,
                )
            )

        elif (
            LEGACY_EVIDENCE_MARKER
            in observacion_original
            or DATA_IMAGE_MARKER
            in observacion_original
        ):
            # Fallback histórico Base64
            cell_elements = (
                _crear_elementos_evidencia_legacy(
                    observacion_original=observacion_original,
                    table_cell_style=table_cell_style,
                )
            )

        elif es_manual and obs_limpia and obs_limpia != "-":
            cell_elements.append(
                Paragraph(
                    formatear_comentario_operador(obs_limpia),
                    table_cell_style,
                )
            )

        # Si el paso cuenta con aserciones evaluadas (Asserts), añadirlas como evidencia al resumen
        if isinstance(asserts_resumen, list) and len(asserts_resumen) > 0:
            lineas_asserts_resumen = ["<b>Aserciones evaluadas (Asserts):</b>"]
            for a_item in asserts_resumen:
                if not isinstance(a_item, dict):
                    continue
                a_pass = a_item.get("pass")
                if a_pass is True:
                    tag = "<font color='#2E7D32'><b>[PASS]</b></font>"
                elif a_pass is False:
                    tag = "<font color='#D32F2F'><b>[FAIL]</b></font>"
                else:
                    tag = "<font color='#6C757D'><b>[CFG]</b></font>"

                a_tipo = clean_txt(a_item.get("tipo", "assert"))
                a_expr = f" ({clean_txt(a_item.get('expresion'))})" if a_item.get("expresion") else ""
                a_esp = clean_txt(limitar_texto(a_item.get("esperado") if "esperado" in a_item else a_item.get("valor_esperado", ""), 60))
                a_obt = clean_txt(limitar_texto(a_item.get("obtenido", "-"), 60))
                lineas_asserts_resumen.append(
                    f"• {tag} {a_tipo}{a_expr}: Esp: {a_esp} | Obt: {a_obt}"
                )
                if a_pass is False and a_item.get("mensaje_error"):
                    lineas_asserts_resumen.append(
                        f"&nbsp;&nbsp;&nbsp;<font color='#D32F2F'>↳ Motivo: {clean_txt(a_item.get('mensaje_error'))}</font>"
                    )
            cell_elements.append(
                Paragraph("<br/>".join(lineas_asserts_resumen), table_cell_style)
            )

        if not cell_elements:
            if observacion_original and observacion_original != "-" and not observacion_original.startswith("{"):
                cell_elements.append(
                    Paragraph(
                        f"<b>Comentario:</b> {clean_txt(limitar_texto(observacion_original, 500))}"
                        if es_manual else clean_txt(limitar_texto(observacion_original, 500)),
                        table_cell_style,
                    )
                )

        if not cell_elements:
            evidence_cell: Any = Paragraph(
                "-",
                table_cell_style,
            )

        elif len(cell_elements) == 1:
            evidence_cell = (
                cell_elements[0]
            )

        else:
            evidence_cell = (
                cell_elements
            )

        table_rows.append(
            [
                Paragraph(
                    clean_txt(
                        orden
                    ),
                    table_cell_style,
                ),
                Paragraph(
                    accion_html,
                    table_cell_style,
                ),
                Paragraph(
                    clean_txt(
                        tipo
                    ).upper(),
                    table_cell_style,
                ),
                Paragraph(
                    (
                        "<b>"
                        f"{clean_txt(resultado).upper()}"
                        "</b>"
                    ),
                    table_cell_style,
                ),
                evidence_cell,
            ]
        )

    pasos_table = Table(
        table_rows,
        colWidths=[
            usable_width * 0.07,
            usable_width * 0.31,
            usable_width * 0.12,
            usable_width * 0.13,
            usable_width * 0.37,
        ],
        repeatRows=1,
    )

    pasos_table.setStyle(
        TableStyle(
            [
                (
                    "BACKGROUND",
                    (0, 0),
                    (-1, 0),
                    COLORS["bg_header"],
                ),
                (
                    "GRID",
                    (0, 0),
                    (-1, -1),
                    0.5,
                    HexColor("#CCCCCC"),
                ),
                (
                    "LEFTPADDING",
                    (0, 0),
                    (-1, -1),
                    4,
                ),
                (
                    "RIGHTPADDING",
                    (0, 0),
                    (-1, -1),
                    4,
                ),
                (
                    "TOPPADDING",
                    (0, 0),
                    (-1, -1),
                    4,
                ),
                (
                    "BOTTOMPADDING",
                    (0, 0),
                    (-1, -1),
                    4,
                ),
                (
                    "VALIGN",
                    (0, 0),
                    (-1, -1),
                    "TOP",
                ),
            ]
        )
    )

    story.append(
        pasos_table
    )

    # ========================================================
    # ESPECIFICACIÓN Y DIAGNÓSTICO TÉCNICO PARA EL DESARROLLADOR
    # ========================================================
    if pasos_ejecucion:
        story.append(Spacer(1, 10))
        story.append(
            Paragraph(
                "Especificación y Diagnóstico Técnico para el Desarrollador (Por Paso)",
                section_style,
            )
        )
        story.append(
            Paragraph(
                "Información técnica detallada según la naturaleza de cada paso (Request/Response HTTP, "
                "Sentencias SQL, Scripts, Variables de Contexto, Aserciones y Errores).",
                subtitle_style,
            )
        )
        story.append(Spacer(1, 6))

        for index, paso_ejecucion in enumerate(pasos_ejecucion, start=1):
            story.extend(
                _construir_bloque_tecnico_desarrollador(
                    index=index,
                    paso_ejecucion=paso_ejecucion,
                    usable_width=usable_width,
                    styles=dev_styles,
                )
            )

    story.append(
        Spacer(
            1,
            12,
        )
    )

    story.append(
        Paragraph(
            (
                "Reporte generado automáticamente por la "
                "Herramienta de Testing e Inteligencia de Calidad."
            ),
            subtitle_style,
        )
    )

    doc.build(
        story
    )

    pdf_bytes = (
        buffer.getvalue()
    )

    buffer.close()

    if not pdf_bytes:
        raise ValueError(
            "ReportLab generó un archivo vacío."
        )

    if not pdf_bytes.startswith(
        b"%PDF-"
    ):
        raise ValueError(
            "ReportLab no generó una cabecera PDF válida."
        )

    return pdf_bytes


# ============================================================
# ENDPOINT DE DESCARGA
# ============================================================

@router.get(
    "/{ejecucion_id}/pdf",
    response_class=Response,
    summary=(
        "Descargar reporte PDF de una ejecución"
    ),
    dependencies=[
        Depends(
            require_permission(
                "ejecucion_ver_todos"
            )
        )
    ],
)
def descargar_pdf_ejecucion(
    ejecucion_id: int,
    db: Session = Depends(get_db),
    current_user: Any = Depends(
        get_current_user
    ),
):
    _ = current_user
    _ensure_detalle_adicional_column(db)

    ejecucion = (
        db.query(Ejecucion)
        .filter(
            Ejecucion.id
            == ejecucion_id
        )
        .first()
    )

    if ejecucion is None:
        raise HTTPException(
            status_code=(
                status.HTTP_404_NOT_FOUND
            ),
            detail="Ejecución no encontrada.",
        )

    try:
        pasos_ejecucion = (
            db.query(EjecucionPaso)
            .outerjoin(
                Paso,
                Paso.id == EjecucionPaso.paso_id,
            )
            .options(
                joinedload(EjecucionPaso.paso).joinedload(Paso.api),
                joinedload(EjecucionPaso.paso).selectinload(Paso.asserts),
                selectinload(EjecucionPaso.evidencias),
            )
            .filter(
                EjecucionPaso.ejecucion_id
                == ejecucion_id
            )
            .order_by(
                Paso.orden.asc(),
                EjecucionPaso.id.asc(),
            )
            .all()
        )

        caso: CasoPrueba | None = None

        caso_id = getattr(
            ejecucion,
            "caso_id",
            None,
        )

        if caso_id is not None:
            caso = (
                db.query(CasoPrueba)
                .options(
                    joinedload(CasoPrueba.modulo).joinedload(Modulo.proyecto)
                )
                .filter(
                    CasoPrueba.id
                    == caso_id
                )
                .first()
            )

        pdf_bytes = (
            generar_pdf_ejecucion_bytes(
                ejecucion=ejecucion,
                pasos_ejecucion=pasos_ejecucion,
                caso=caso,
            )
        )

        filename = construir_nombre_archivo_pdf(
            ejecucion_id=ejecucion_id,
            caso=caso,
        )

        filename_limpio = (
            filename.replace('"', "")
            .replace("\r", "")
            .replace("\n", "")
            .replace("/", "-")
            .replace("\\", "-")
        )

        ascii_fallback = (
            unicodedata.normalize("NFKD", filename_limpio)
            .encode("ascii", "ignore")
            .decode("ascii")
        )
        if not ascii_fallback.endswith(".pdf"):
            ascii_fallback = f"reporte-ejecucion-{ejecucion_id}.pdf"

        utf8_encoded = urllib.parse.quote(filename_limpio)
        content_disposition = (
            f'attachment; filename="{ascii_fallback}"; filename*=UTF-8\'\'{utf8_encoded}'
        )

        return Response(
            content=pdf_bytes,
            status_code=(
                status.HTTP_200_OK
            ),
            media_type="application/pdf",
            headers={
                "Content-Disposition": content_disposition,
                "Content-Length": str(
                    len(pdf_bytes)
                ),
                "Cache-Control": (
                    "no-store, no-cache, must-revalidate"
                ),
                "Pragma": "no-cache",
                "X-Content-Type-Options": "nosniff",
            },
        )

    except HTTPException:
        raise

    except Exception as exc:
        logger.exception(
            "Error generando el PDF de la ejecución %s",
            ejecucion_id,
        )

        raise HTTPException(
            status_code=(
                status.HTTP_500_INTERNAL_SERVER_ERROR
            ),
            detail=(
                "No se pudo generar el reporte PDF. "
                f"{type(exc).__name__}: {str(exc)}"
            ),
        ) from exc
