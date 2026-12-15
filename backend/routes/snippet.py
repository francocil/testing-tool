from fastapi import APIRouter, Depends, Response
from sqlalchemy.orm import Session
from db.session import get_db
from services.snippet import (
    get_snippets,
    get_snippet,
    create_snippet,
    update_snippet,
    delete_snippet,
    get_snippet_categorias,
    create_snippet_categoria,
    update_snippet_categoria,
    delete_snippet_categoria,
)
from schemas.snippet import (
    SnippetCreate,
    SnippetUpdate,
    SnippetResponse,
    SnippetCategoriaCreate,
    SnippetCategoriaUpdate,
    SnippetCategoriaResponse,
)
from core.permissions import require_permission, require_any_permission

router = APIRouter(prefix="/snippets", tags=["Snippets"])


# ============================================================
# CATEGORÍAS DE SNIPPETS (declarar antes de /{snippet_id})
# ============================================================

@router.get("/categorias", response_model=list[SnippetCategoriaResponse])
def listar_categorias_snippets(solo_activas: bool = True, db: Session = Depends(get_db)):
    return get_snippet_categorias(db, solo_activas=solo_activas)


@router.post(
    "/categorias",
    response_model=SnippetCategoriaResponse,
    status_code=201,
    dependencies=[Depends(require_any_permission("paso_crear", "parametro_crear"))],
)
def crear_categoria_snippet_endpoint(data: SnippetCategoriaCreate, db: Session = Depends(get_db)):
    return create_snippet_categoria(db, data)


@router.put(
    "/categorias/{categoria_id}",
    response_model=SnippetCategoriaResponse,
    dependencies=[Depends(require_any_permission("paso_editar", "parametro_editar"))],
)
def actualizar_categoria_snippet_endpoint(
    categoria_id: int,
    data: SnippetCategoriaUpdate,
    db: Session = Depends(get_db),
):
    return update_snippet_categoria(db, categoria_id, data)


@router.delete(
    "/categorias/{categoria_id}",
    status_code=204,
    dependencies=[Depends(require_any_permission("paso_eliminar", "parametro_eliminar"))],
)
def eliminar_categoria_snippet_endpoint(categoria_id: int, db: Session = Depends(get_db)):
    delete_snippet_categoria(db, categoria_id)
    return Response(status_code=204)


# ============================================================
# SNIPPETS / PLANTILLAS QA
# ============================================================

@router.get("/", response_model=list[SnippetResponse], response_model_exclude_none=True)
def listar_snippets(categoria: str | None = None, db: Session = Depends(get_db)):
    return get_snippets(db, categoria=categoria)

@router.get("/{snippet_id}", response_model=SnippetResponse, response_model_exclude_none=True)
def obtener_snippet(snippet_id: int, db: Session = Depends(get_db)):
    return get_snippet(db, snippet_id)

@router.post("/", response_model=SnippetResponse, status_code=201, dependencies=[Depends(require_permission("paso_crear"))])
def crear_snippet_endpoint(data: SnippetCreate, db: Session = Depends(get_db)):
    return create_snippet(db, data)

@router.put("/{snippet_id}", response_model=SnippetResponse, dependencies=[Depends(require_permission("paso_editar"))])
def actualizar_snippet_endpoint(snippet_id: int, data: SnippetUpdate, db: Session = Depends(get_db)):
    return update_snippet(db, snippet_id, data)

@router.delete("/{snippet_id}", status_code=204, dependencies=[Depends(require_permission("paso_eliminar"))])
def eliminar_snippet_endpoint(snippet_id: int, db: Session = Depends(get_db)):
    delete_snippet(db, snippet_id)
    return Response(status_code=204)
