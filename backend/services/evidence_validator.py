from __future__ import annotations

import io
from pathlib import Path
from PIL import Image


class EvidenceValidationError(ValueError):
    """Excepción específica para errores de validación de evidencias."""
    pass


class EvidenceValidator:
    """
    Servicio de seguridad y validación centralizada de archivos de evidencia.
    
    Alineado con las directrices de seguridad y observacion_02:
    1. Restringido estrictamente a imágenes (PNG, JPEG, WebP).
    2. Control de tamaño máximo en bytes (10 MB por defecto).
    3. Inspección física con Pillow y validación de concordancia entre el MIME declarado y el formato real detectado.
    4. Control de dimensiones (ancho, alto) y cantidad máxima de píxeles para prevenir ataques de bombas de descompresión.
    5. Sanitización segura de nombres de archivo preservando extensión.
    6. Inicialización defensiva de atributos en constructor.
    """

    DEFAULT_MAX_SIZE_BYTES: int = 10 * 1024 * 1024  # 10 MB
    MAX_WIDTH: int = 10000
    MAX_HEIGHT: int = 10000
    MAX_PIXELS: int = 40_000_000  # 40 Megapíxeles

    # Lista blanca de tipos MIME de imágenes permitidos
    ALLOWED_MIME_TYPES: set[str] = {
        "image/png",
        "image/jpeg",
        "image/webp"
    }

    # Extensiones permitidas asociadas
    ALLOWED_EXTENSIONS: set[str] = {
        ".png",
        ".jpg",
        ".jpeg",
        ".webp"
    }

    # Mapa de formato detectado por Pillow -> MIME type estándar
    FORMAT_TO_MIME: dict[str, str] = {
        "PNG": "image/png",
        "JPEG": "image/jpeg",
        "WEBP": "image/webp"
    }

    def __init__(
        self,
        max_size_bytes: int = DEFAULT_MAX_SIZE_BYTES,
        allowed_mime_types: set[str] | None = None,
        allowed_extensions: set[str] | None = None,
        max_width: int = MAX_WIDTH,
        max_height: int = MAX_HEIGHT,
        max_pixels: int = MAX_PIXELS
    ):
        self.max_size_bytes = max_size_bytes
        self.max_width = max_width
        self.max_height = max_height
        self.max_pixels = max_pixels

        self.allowed_mime_types = (
            allowed_mime_types.copy()
            if allowed_mime_types is not None
            else self.ALLOWED_MIME_TYPES.copy()
        )
        self.allowed_extensions = (
            allowed_extensions.copy()
            if allowed_extensions is not None
            else self.ALLOWED_EXTENSIONS.copy()
        )

    def sanitize_filename(self, filename: str | None) -> str:
        """
        Limpia y sanitiza el nombre original del archivo eliminando caracteres peligrosos,
        preservando siempre la extensión para evitar truncamientos accidentales.
        """
        if not filename:
            return "evidencia_unnamed.png"

        p = Path(filename)
        suffix = p.suffix.lower().strip()
        stem = p.stem.strip()

        clean_chars = []
        for char in stem:
            if char.isalnum() or char in {"-", "_"}:
                clean_chars.append(char)
            else:
                clean_chars.append("_")

        clean_stem = "".join(clean_chars) or "evidencia"
        if clean_stem.startswith("."):
            clean_stem = "evidencia" + clean_stem

        # Limitar longitud preservando la extensión
        max_stem_len = max(1, 255 - len(suffix))
        clean_stem = clean_stem[:max_stem_len]

        return f"{clean_stem}{suffix}"

    def validate_file_size(self, file_bytes: bytes) -> None:
        """Valida que el tamaño en bytes no exceda el máximo permitido."""
        if not file_bytes:
            raise EvidenceValidationError("El archivo de evidencia está vacío (0 bytes).")

        size = len(file_bytes)
        if size > self.max_size_bytes:
            max_mb = self.max_size_bytes / (1024 * 1024)
            actual_mb = size / (1024 * 1024)
            raise EvidenceValidationError(
                f"El archivo supera el tamaño máximo permitido de {max_mb:.1f} MB (Tamaño recibido: {actual_mb:.2f} MB)."
            )

    def normalize_mime_type(self, mime_type: str | None, filename: str | None) -> str:
        """
        Normaliza el tipo MIME recibido y comprueba que esté en la lista blanca de imágenes permitidas.
        Convierte variantes como 'image/jpg' a 'image/jpeg'.
        """
        raw_mime = (mime_type or "").lower().strip()
        if raw_mime == "image/jpg":
            raw_mime = "image/jpeg"

        ext = Path(filename or "").suffix.lower().strip()

        if ext and ext not in self.allowed_extensions:
            raise EvidenceValidationError(
                f"La extensión '{ext}' no está permitida. Extensiones válidas: {', '.join(sorted(self.allowed_extensions))}"
            )

        if not raw_mime:
            ext_to_mime = {
                ".png": "image/png",
                ".jpg": "image/jpeg",
                ".jpeg": "image/jpeg",
                ".webp": "image/webp"
            }
            raw_mime = ext_to_mime.get(ext, "")

        if not raw_mime or raw_mime not in self.allowed_mime_types:
            raise EvidenceValidationError(
                f"El tipo MIME '{raw_mime or 'desconocido'}' no está permitido. "
                f"Tipos permitidos: {', '.join(sorted(self.allowed_mime_types))}"
            )

        return raw_mime

    def inspect_image_content(self, file_bytes: bytes, declared_mime: str) -> None:
        """
        Inspecciona físicamente los bytes del archivo mediante Pillow:
        1. Verifica integridad con img.verify()
        2. Detecta el formato real (PNG, JPEG, WEBP) y comprueba concordancia estricta con declared_mime
        3. Valida dimensiones de imagen y límite de píxeles (previene bomb de descompresión)
        """
        try:
            image_stream = io.BytesIO(file_bytes)
            with Image.open(image_stream) as img:
                img.verify()

            image_stream.seek(0)
            with Image.open(image_stream) as img:
                detected_format = (img.format or "").upper()
                detected_mime = self.FORMAT_TO_MIME.get(detected_format)

                if not detected_mime:
                    raise EvidenceValidationError(
                        f"El formato detectado en el archivo ({detected_format}) no pertenece a las imágenes permitidas."
                    )

                if detected_mime != declared_mime:
                    raise EvidenceValidationError(
                        f"El contenido real del archivo es '{detected_mime}' ({detected_format}), "
                        f"pero fue declarado como '{declared_mime}'."
                    )

                width, height = img.size
                if width <= 0 or height <= 0:
                    raise EvidenceValidationError("Las dimensiones de la imagen no son válidas.")

                if width > self.max_width or height > self.max_height:
                    raise EvidenceValidationError(
                        f"Las dimensiones de la imagen ({width}x{height}) superan el máximo permitido ({self.max_width}x{self.max_height})."
                    )

                total_pixels = width * height
                if total_pixels > self.max_pixels:
                    raise EvidenceValidationError(
                        f"La imagen supera la cantidad máxima de píxeles permitida ({total_pixels} > {self.max_pixels})."
                    )

        except Exception as e:
            if isinstance(e, EvidenceValidationError):
                raise
            raise EvidenceValidationError(
                f"El archivo no es una imagen válida o se encuentra corrupto: {str(e)}"
            ) from e

    def validate(
        self,
        file_bytes: bytes,
        filename: str | None = None,
        mime_type: str | None = None
    ) -> tuple[str, str]:
        """
        Ejecuta el ciclo completo de validación de seguridad de la evidencia visual.
        Retorna: tuple[sanitized_filename, validated_mime_type]
        """
        self.validate_file_size(file_bytes)
        clean_name = self.sanitize_filename(filename)
        validated_mime = self.normalize_mime_type(mime_type, clean_name)
        self.inspect_image_content(file_bytes, validated_mime)

        return clean_name, validated_mime


# Instancia singleton por defecto
evidence_validator = EvidenceValidator()
