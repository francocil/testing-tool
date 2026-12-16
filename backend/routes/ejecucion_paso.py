from __future__ import annotations

from fastapi import (
    APIRouter,
    Depends,
    File,
    HTTPException,
    Response,
    UploadFile,
    status,
)
from sqlalchemy.orm import Session

from core.auth import get_current_user
from core.permissions import require_permission
from db.session import get_db

from models.ejecucion_paso import (
    EjecucionPaso as EjecucionPasoModel,
)
from models.ejecucion_paso_evidencia import (
    EjecucionPasoEvidencia,
)
from models.usuario import Usuario

from schemas.ejecucion_paso import (
    EjecucionPaso as EjecucionPasoSchema,
    EjecucionPasoUpdate,
)
from schemas.ejecucion_paso_evidencia import (
    EjecucionPasoEvidenciaResponse,
)

from services.ejecucion_paso import (
    get_ejecucion_paso,
    list_ejecucion_pasos,
    registrar_paso_manual,
    update_ejecucion_paso,
)
from services.evidence_storage import evidence_storage
from services.evidence_validator import (
    EvidenceValidationError,
    evidence_validator,
)


router = APIRouter(
    prefix="/ejecuciones-pasos",
    tags=["EjecucionPaso"],
)

# ============================================================
# LISTAR PASOS DE UNA EJECUCIÓN
# ============================================================

@router.get(
    "/ejecucion/{ejecucion_id}",
    response_model=list[EjecucionPasoSchema],
    response_model_exclude_none=True,
    dependencies=[
        Depends(
            require_permission(
                "ejecucion_ver_todos"
            )
        )
    ],
)
def listar_ejecuciones_paso_por_ejecucion(
    ejecucion_id: int,
    db: Session = Depends(get_db),
):
    return list_ejecucion_pasos(
        db,
        ejecucion_id,
    )

# ============================================================
# OBTENER PASO DE EJECUCIÓN POR ID
# ============================================================

@router.get(
    "/{ejecucion_paso_id}",
    response_model=EjecucionPasoSchema,
    response_model_exclude_none=True,
    dependencies=[
        Depends(
            require_permission(
                "ejecucion_ver_todos"
            )
        )
    ],
)
def obtener_ejecucion_paso_endpoint(
    ejecucion_paso_id: int,
    db: Session = Depends(get_db),
):
    return get_ejecucion_paso(
        db,
        ejecucion_paso_id,
    )

# ============================================================
# ACTUALIZAR PASO DE EJECUCIÓN
# ============================================================

@router.put(
    "/{ejecucion_paso_id}",
    response_model=EjecucionPasoSchema,
    response_model_exclude_none=True,
    dependencies=[
        Depends(
            require_permission(
                "ejecucion_editar"
            )
        )
    ],
)
def actualizar_ejecucion_paso_endpoint(
    ejecucion_paso_id: int,
    data: EjecucionPasoUpdate,
    db: Session = Depends(get_db),
):
    return update_ejecucion_paso(
        db,
        ejecucion_paso_id,
        data,
    )

# ============================================================
# REGISTRAR PASO MANUAL
# ============================================================

@router.post(
    "/manual/{ejecucion_id}/{paso_id}",
    response_model=EjecucionPasoSchema,
    response_model_exclude_none=True,
    dependencies=[
        Depends(
            require_permission(
                "ejecucion_registrar_manual"
            )
        )
    ],
)
def registrar_paso_manual_endpoint(
    ejecucion_id: int,
    paso_id: int,
    estado: str,
    resultado_texto: str,
    db: Session = Depends(get_db),
):
    return registrar_paso_manual(
        db=db,
        ejecucion_id=ejecucion_id,
        paso_id=paso_id,
        estado=estado,
        resultado_texto=resultado_texto,
    )

# ============================================================
# CARGAR EVIDENCIA FÍSICA A PASO DE EJECUCIÓN
# TASK 186
# ============================================================

@router.post(
    "/{ejecucion_paso_id}/evidencia",
    response_model=EjecucionPasoEvidenciaResponse,
    response_model_exclude_none=True,
    status_code=status.HTTP_201_CREATED,
    summary=(
        "Subir evidencia física para un paso de ejecución"
    ),
    dependencies=[
        Depends(
            require_permission(
                "ejecucion_registrar_manual"
            )
        )
    ],
)
async def subir_evidencia_paso(
    ejecucion_paso_id: int,
    archivo: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(get_current_user),
):
    """
    Valida, almacena y registra una evidencia física
    asociada a un paso de ejecución.

    El flujo es:

    1. Comprueba que el paso de ejecución exista.
    2. Lee el archivo por bloques.
    3. Interrumpe la lectura si supera el límite permitido.
    4. Valida nombre, MIME, contenido y dimensiones.
    5. Guarda el archivo mediante EvidenceStorage.
    6. Registra sus metadatos en PostgreSQL.
    7. Elimina el archivo si falla el registro en la base de datos.
    """

    # --------------------------------------------------------
    # 1. Comprobar existencia del paso de ejecución
    # --------------------------------------------------------

    ejec_paso = (
        db.query(EjecucionPasoModel)
        .filter(
            EjecucionPasoModel.id
            == ejecucion_paso_id
        )
        .first()
    )

    if ejec_paso is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=(
                "Ejecución de paso no encontrada."
            ),
        )

    # --------------------------------------------------------
    # 2. Copiar metadatos antes de cerrar UploadFile
    # --------------------------------------------------------

    original_filename = archivo.filename
    declared_mime_type = archivo.content_type

    # --------------------------------------------------------
    # 3. Leer el archivo por bloques
    # --------------------------------------------------------

    file_buffer = bytearray()

    try:
        chunk_size = 1024 * 1024

        while True:
            chunk = await archivo.read(
                chunk_size
            )

            if not chunk:
                break

            file_buffer.extend(chunk)

            if (
                len(file_buffer)
                > evidence_validator.max_size_bytes
            ):
                max_mb = (
                    evidence_validator.max_size_bytes
                    / (1024 * 1024)
                )

                raise HTTPException(
                    status_code=(
                        status.HTTP_413_REQUEST_ENTITY_TOO_LARGE
                    ),
                    detail=(
                        "El archivo supera el tamaño máximo "
                        f"permitido de {max_mb:.1f} MB."
                    ),
                )

    except HTTPException:
        raise

    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                "No se pudo leer el archivo recibido: "
                f"{str(exc)}"
            ),
        ) from exc

    finally:
        await archivo.close()

    file_content = bytes(file_buffer)

    # --------------------------------------------------------
    # 4. Validar evidencia
    # --------------------------------------------------------

    try:
        clean_filename, validated_mime = (
            evidence_validator.validate(
                file_bytes=file_content,
                filename=original_filename,
                mime_type=declared_mime_type,
            )
        )

    except EvidenceValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc

    # --------------------------------------------------------
    # 5. Guardar archivo físicamente
    # --------------------------------------------------------

    relative_path: str | None = None

    try:
        (
            relative_path,
            _unique_filename,
            tamano_bytes,
        ) = evidence_storage.save_evidence(
            file_bytes=file_content,
            ejecucion_id=ejec_paso.ejecucion_id,
            original_filename=clean_filename,
            mime_type=validated_mime,
        )

    except Exception as exc:
        raise HTTPException(
            status_code=(
                status.HTTP_500_INTERNAL_SERVER_ERROR
            ),
            detail=(
                "No se pudo guardar la evidencia física: "
                f"{str(exc)}"
            ),
        ) from exc

    # --------------------------------------------------------
    # 6. Preparar registro de metadatos
    # --------------------------------------------------------

    evidencia = EjecucionPasoEvidencia(
        ejecucion_paso_id=ejec_paso.id,
        archivo_path=relative_path,
        nombre_original=clean_filename,
        mime_type=validated_mime,
        tamano_bytes=tamano_bytes,
        contenido_bytes=file_content,
        usuario_id=current_user.id,
    )

    # --------------------------------------------------------
    # 7. Registrar en PostgreSQL
    #
    # Si falla el commit, se elimina el archivo físico para
    # evitar evidencias huérfanas.
    # --------------------------------------------------------

    try:
        db.add(evidencia)
        db.commit()
        db.refresh(evidencia)

    except Exception as exc:
        db.rollback()

        if relative_path:
            evidence_storage.delete_evidence(
                relative_path
            )

        raise HTTPException(
            status_code=(
                status.HTTP_500_INTERNAL_SERVER_ERROR
            ),
            detail=(
                "La evidencia física fue recibida, "
                "pero no se pudo registrar en la base de datos."
            ),
        ) from exc

    return evidencia

# ============================================================
# LISTAR EVIDENCIAS DE UN PASO DE EJECUCIÓN
# ============================================================

@router.get(
    "/{ejecucion_paso_id}/evidencias",
    response_model=list[
        EjecucionPasoEvidenciaResponse
    ],
    response_model_exclude_none=True,
    summary=(
        "Listar las evidencias físicas asociadas "
        "a un paso de ejecución"
    ),
    dependencies=[
        Depends(
            require_permission(
                "ejecucion_ver_todos"
            )
        )
    ],
)
def listar_evidencias_paso(
    ejecucion_paso_id: int,
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(
        get_current_user
    ),
):
    """
    Devuelve las evidencias físicas registradas para un
    paso de ejecución, ordenadas cronológicamente.
    """

    ejec_paso = (
        db.query(EjecucionPasoModel)
        .filter(
            EjecucionPasoModel.id
            == ejecucion_paso_id
        )
        .first()
    )

    if ejec_paso is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=(
                "Ejecución de paso no encontrada."
            ),
        )

    evidencias = (
        db.query(EjecucionPasoEvidencia)
        .filter(
            EjecucionPasoEvidencia.ejecucion_paso_id
            == ejecucion_paso_id
        )
        .order_by(
            EjecucionPasoEvidencia
            .fecha_creacion
            .asc(),
            EjecucionPasoEvidencia
            .id
            .asc(),
        )
        .all()
    )

    return evidencias

# ============================================================
# ELIMINAR EVIDENCIA DE UN PASO DE EJECUCIÓN
# ============================================================

@router.delete(
    "/{ejecucion_paso_id}/evidencia/{evidencia_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary=(
        "Eliminar una evidencia física asociada "
        "a un paso de ejecución"
    ),
    dependencies=[
        Depends(
            require_permission(
                "ejecucion_registrar_manual"
            )
        )
    ],
)
def eliminar_evidencia_paso(
    ejecucion_paso_id: int,
    evidencia_id: int,
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(
        get_current_user
    ),
):
    _ = current_user
    evidencia = (
        db.query(EjecucionPasoEvidencia)
        .filter(
            EjecucionPasoEvidencia.id == evidencia_id,
            EjecucionPasoEvidencia.ejecucion_paso_id == ejecucion_paso_id,
        )
        .first()
    )

    if evidencia is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Evidencia no encontrada para este paso de ejecución.",
        )

    archivo_path = evidencia.archivo_path
    db.delete(evidencia)
    db.commit()

    if archivo_path:
        evidence_storage.delete_evidence(archivo_path)

    return Response(status_code=status.HTTP_204_NO_CONTENT)
