from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from models.snippet import Snippet
from schemas.snippet import SnippetCreate, SnippetUpdate

def get_snippets(db: Session, categoria: str | None = None) -> list[Snippet]:
    query = db.query(Snippet).filter(Snippet.activo == True)
    if categoria:
        query = query.filter(Snippet.categoria == categoria)
    return query.order_by(Snippet.categoria.asc(), Snippet.nombre.asc()).all()

def get_snippet(db: Session, snippet_id: int) -> Snippet:
    snippet = db.query(Snippet).filter(Snippet.id == snippet_id).first()
    if not snippet:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Snippet no encontrado")
    return snippet

def create_snippet(db: Session, data: SnippetCreate) -> Snippet:
    existente = db.query(Snippet).filter(Snippet.nombre.ilike(data.nombre)).first()
    if existente:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Ya existe una plantilla de snippet con ese nombre")
    nuevo = Snippet(**data.dict())
    db.add(nuevo)
    db.commit()
    db.refresh(nuevo)
    return nuevo

def update_snippet(db: Session, snippet_id: int, data: SnippetUpdate) -> Snippet:
    snippet = get_snippet(db, snippet_id)
    if data.nombre and data.nombre.lower() != snippet.nombre.lower():
        existente = db.query(Snippet).filter(Snippet.nombre.ilike(data.nombre), Snippet.id != snippet_id).first()
        if existente:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Ya existe un snippet con ese nombre")
    for key, val in data.dict(exclude_unset=True).items():
        setattr(snippet, key, val)
    db.commit()
    db.refresh(snippet)
    return snippet

def delete_snippet(db: Session, snippet_id: int) -> None:
    snippet = get_snippet(db, snippet_id)
    db.delete(snippet)
    db.commit()
