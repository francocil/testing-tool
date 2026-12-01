from fastapi import APIRouter, Depends, Response
from sqlalchemy.orm import Session
from db.session import get_db
from services.snippet import get_snippets, get_snippet, create_snippet, update_snippet, delete_snippet
from schemas.snippet import SnippetCreate, SnippetUpdate, SnippetResponse
from core.permissions import require_permission, require_any_permission

router = APIRouter(prefix="/snippets", tags=["Snippets"])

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
