from __future__ import annotations

import os
import uuid
from abc import ABC, abstractmethod
from pathlib import Path


class EvidenceStorageBase(ABC):
    """
    Interfaz base para el almacenamiento físico de evidencias.
    Permite desacoplar la aplicación del mecanismo concreto de almacenamiento.
    La implementación inicial utiliza disco local, pero la interfaz permite incorporar
    posteriormente otros backends de almacenamiento (ej. S3, MinIO).
    """

    @abstractmethod
    def save_evidence(
        self,
        file_bytes: bytes,
        ejecucion_id: int,
        original_filename: str,
        mime_type: str | None = None
    ) -> tuple[str, str, int]:
        """
        Guarda físicamente una evidencia.
        Retorna:
            archivo_path: Ruta/key relativa persistible en PostgreSQL.
            unique_filename: Nombre físico generado para el archivo.
            tamano_bytes: Tamaño almacenado en bytes.
        """
        raise NotImplementedError

    @abstractmethod
    def read_evidence(
        self,
        relative_path: str
    ) -> bytes:
        """
        Recupera el contenido completo en bytes de una evidencia.
        """
        raise NotImplementedError

    @abstractmethod
    def get_absolute_path(
        self,
        relative_path: str
    ) -> Path:
        """
        Obtiene la ruta física absoluta.
        """
        raise NotImplementedError

    @abstractmethod
    def delete_evidence(
        self,
        relative_path: str
    ) -> bool:
        """
        Elimina una evidencia del almacenamiento.
        """
        raise NotImplementedError

    @abstractmethod
    def exists(
        self,
        relative_path: str
    ) -> bool:
        """
        Comprueba si una evidencia existe físicamente.
        """
        raise NotImplementedError


class LocalEvidenceStorage(EvidenceStorageBase):
    """
    Implementación de EvidenceStorage utilizando disco local.
    Estructura:
    backend/
    └── uploads/
        └── evidencias/
            └── ejecucion_{ejecucion_id}/
                └── {uuid}.{extension}
    """

    def __init__(
        self,
        base_upload_dir: str | Path | None = None
    ):
        if base_upload_dir is not None:
            self.base_dir = Path(base_upload_dir).resolve()
        else:
            services_dir = Path(__file__).resolve().parent
            backend_dir = services_dir.parent
            self.base_dir = (backend_dir / "uploads").resolve()

        self.base_dir.mkdir(parents=True, exist_ok=True)
        self.evidencias_dir = (self.base_dir / "evidencias").resolve()
        self.evidencias_dir.mkdir(parents=True, exist_ok=True)

    def _get_extension(
        self,
        original_filename: str,
        mime_type: str | None
    ) -> str:
        """
        Determina la extensión que utilizará el archivo almacenado.
        La validación real del contenido/MIME pertenece a la capa de seguridad de evidencias (Task 185).
        """
        extension = ""
        if original_filename:
            suffix = Path(original_filename).suffix.lower()
            if suffix:
                extension = "".join(
                    c for c in suffix if c.isalnum() or c == "."
                )

        if not extension and mime_type:
            mime_map = {
                "image/png": ".png",
                "image/jpeg": ".jpg",
                "image/jpg": ".jpg",
                "image/webp": ".webp",
                "application/pdf": ".pdf",
                "application/json": ".json",
                "text/plain": ".txt"
            }
            extension = mime_map.get(mime_type, "")

        if not extension:
            raise ValueError(
                "No se pudo determinar una extensión válida para la evidencia."
            )

        return extension

    def _resolve_relative_path(
        self,
        relative_path: str
    ) -> Path:
        """
        Resuelve de forma segura una ruta almacenada en DB.
        """
        if not relative_path:
            raise ValueError("La ruta de evidencia está vacía.")

        clean_relative_path = (
            str(relative_path)
            .replace("\\", "/")
            .lstrip("/")
        )

        if clean_relative_path.startswith("uploads/"):
            clean_relative_path = clean_relative_path[len("uploads/"):]

        absolute_path = (self.base_dir / clean_relative_path).resolve()

        try:
            if not absolute_path.is_relative_to(self.base_dir):
                raise ValueError("Acceso denegado: intento de acceso fuera del directorio de evidencias.")
        except AttributeError:
            if not str(absolute_path).startswith(str(self.base_dir)):
                raise ValueError("Acceso denegado: intento de acceso fuera del directorio de evidencias.")

        return absolute_path

    def save_evidence(
        self,
        file_bytes: bytes,
        ejecucion_id: int,
        original_filename: str,
        mime_type: str | None = None
    ) -> tuple[str, str, int]:
        """
        Guarda una evidencia físicamente.
        """
        if ejecucion_id <= 0:
            raise ValueError("El ID de ejecución debe ser válido.")

        if not file_bytes:
            raise ValueError("No se puede almacenar una evidencia vacía.")

        extension = self._get_extension(
            original_filename=original_filename,
            mime_type=mime_type
        )

        unique_filename = f"{uuid.uuid4().hex}{extension}"
        folder_name = f"ejecucion_{ejecucion_id}"
        target_dir = self.evidencias_dir / folder_name
        target_dir.mkdir(parents=True, exist_ok=True)

        target_file_path = target_dir / unique_filename

        with open(target_file_path, "wb") as f:
            f.write(file_bytes)

        file_size = len(file_bytes)
        relative_path = f"uploads/evidencias/{folder_name}/{unique_filename}"

        return relative_path, unique_filename, file_size

    def read_evidence(
        self,
        relative_path: str
    ) -> bytes:
        """
        Lee una evidencia almacenada localmente.
        """
        absolute_path = self._resolve_relative_path(relative_path)
        if not absolute_path.is_file():
            raise FileNotFoundError(f"No existe la evidencia: {relative_path}")

        return absolute_path.read_bytes()

    def get_absolute_path(
        self,
        relative_path: str
    ) -> Path:
        """
        Devuelve la ubicación física absoluta de una evidencia.
        """
        return self._resolve_relative_path(relative_path)

    def exists(
        self,
        relative_path: str
    ) -> bool:
        """
        Comprueba si la evidencia existe físicamente.
        """
        try:
            absolute_path = self._resolve_relative_path(relative_path)
            return absolute_path.is_file()
        except (ValueError, OSError):
            return False

    def delete_evidence(
        self,
        relative_path: str
    ) -> bool:
        """
        Elimina físicamente una evidencia.
        """
        try:
            absolute_path = self._resolve_relative_path(relative_path)
            if not absolute_path.is_file():
                return False
            absolute_path.unlink()
            return True
        except (ValueError, OSError):
            return False


evidence_storage = LocalEvidenceStorage()
