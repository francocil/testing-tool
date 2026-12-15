from sqlalchemy import func
from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from models.snippet import Snippet
from models.snippet_categoria import SnippetCategoria
from schemas.snippet import (
    SnippetCreate,
    SnippetUpdate,
    SnippetCategoriaCreate,
    SnippetCategoriaUpdate,
)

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


# ============================================================
# CATEGORÍAS DE SNIPPETS (CRUD DINÁMICO)
# ============================================================

def get_snippet_categorias(db: Session, solo_activas: bool = True) -> list[dict]:
    query = db.query(SnippetCategoria)
    if solo_activas:
        query = query.filter(SnippetCategoria.activo == True)
    categorias = query.order_by(SnippetCategoria.nombre.asc()).all()

    conteos_raw = (
        db.query(Snippet.categoria, func.count(Snippet.id))
        .filter(Snippet.activo == True)
        .group_by(Snippet.categoria)
        .all()
    )
    conteos = {cat: cnt for cat, cnt in conteos_raw}

    resultado = []
    for cat in categorias:
        resultado.append({
            "id": cat.id,
            "nombre": cat.nombre,
            "descripcion": cat.descripcion,
            "activo": cat.activo,
            "fecha_creacion": cat.fecha_creacion,
            "cantidad_snippets": conteos.get(cat.nombre, 0),
        })
    return resultado


def get_snippet_categoria(db: Session, categoria_id: int) -> SnippetCategoria:
    cat = db.query(SnippetCategoria).filter(SnippetCategoria.id == categoria_id).first()
    if not cat:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Categoría de snippet no encontrada")
    return cat


def create_snippet_categoria(db: Session, data: SnippetCategoriaCreate) -> dict:
    nombre_limpio = (data.nombre or "").strip()
    if not nombre_limpio:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="El nombre de la categoría es obligatorio")

    existente = db.query(SnippetCategoria).filter(SnippetCategoria.nombre.ilike(nombre_limpio)).first()
    if existente:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Ya existe una categoría de snippet con ese nombre",
        )

    nueva = SnippetCategoria(
        nombre=nombre_limpio,
        descripcion=(data.descripcion or "").strip() or None,
        activo=data.activo,
    )
    db.add(nueva)
    db.commit()
    db.refresh(nueva)

    cantidad = db.query(func.count(Snippet.id)).filter(Snippet.activo == True, Snippet.categoria == nueva.nombre).scalar() or 0
    return {
        "id": nueva.id,
        "nombre": nueva.nombre,
        "descripcion": nueva.descripcion,
        "activo": nueva.activo,
        "fecha_creacion": nueva.fecha_creacion,
        "cantidad_snippets": cantidad,
    }


def update_snippet_categoria(db: Session, categoria_id: int, data: SnippetCategoriaUpdate) -> dict:
    cat = get_snippet_categoria(db, categoria_id)
    nombre_anterior = cat.nombre

    payload = data.dict(exclude_unset=True)
    if "nombre" in payload and payload["nombre"] is not None:
        nuevo_nombre = payload["nombre"].strip()
        if not nuevo_nombre:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="El nombre de la categoría es obligatorio")
        if nuevo_nombre.lower() != cat.nombre.lower():
            existente = (
                db.query(SnippetCategoria)
                .filter(SnippetCategoria.nombre.ilike(nuevo_nombre), SnippetCategoria.id != categoria_id)
                .first()
            )
            if existente:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="Ya existe otra categoría con ese nombre",
                )
        cat.nombre = nuevo_nombre
        # Renombrado en cascada sobre los snippets existentes para no romper asociaciones
        if nuevo_nombre != nombre_anterior:
            db.query(Snippet).filter(Snippet.categoria == nombre_anterior).update(
                {Snippet.categoria: nuevo_nombre},
                synchronize_session=False,
            )

    if "descripcion" in payload:
        cat.descripcion = (payload["descripcion"] or "").strip() or None
    if "activo" in payload and payload["activo"] is not None:
        cat.activo = payload["activo"]

    db.commit()
    db.refresh(cat)

    cantidad = db.query(func.count(Snippet.id)).filter(Snippet.activo == True, Snippet.categoria == cat.nombre).scalar() or 0
    return {
        "id": cat.id,
        "nombre": cat.nombre,
        "descripcion": cat.descripcion,
        "activo": cat.activo,
        "fecha_creacion": cat.fecha_creacion,
        "cantidad_snippets": cantidad,
    }


def delete_snippet_categoria(db: Session, categoria_id: int) -> None:
    cat = get_snippet_categoria(db, categoria_id)
    en_uso = db.query(func.count(Snippet.id)).filter(Snippet.categoria == cat.nombre).scalar() or 0
    if en_uso > 0:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"No se puede eliminar la categoría '{cat.nombre}' porque tiene {en_uso} snippet(s) asociado(s). Reasigná o eliminá esos snippets primero.",
        )
    db.delete(cat)
    db.commit()
