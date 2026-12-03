from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from sqlalchemy.exc import IntegrityError
from datetime import datetime
from typing import List, Dict, Any, Optional

from models.caso_prueba import CasoPrueba
from models.caso_prueba_version import CasoPruebaVersion
from models.modulo import Modulo
from models.paso import Paso
from models.paso_assert import PasoAssert
from models.objeto_parametro import ObjetoParametro
from models.usuario import Usuario
from models.usuario_caso import UsuarioCaso
from schemas.caso_prueba import CasoPruebaCreate, CasoPruebaUpdate, CasoPruebaClonar

ESTADOS_VALIDOS = {"activo", "inactivo", "borrador", "archivado"}

def _validar_estado(estado: str | None):
    if estado is None:
        return
    if estado not in ESTADOS_VALIDOS:
        raise HTTPException(
            status_code=400,
            detail=f"Estado inválido: {estado}. Valores permitidos: {', '.join(ESTADOS_VALIDOS)}"
        )

def _validar_modulo(db: Session, modulo_id: int):
    if not db.query(Modulo).filter(Modulo.id == modulo_id).first():
        raise HTTPException(status_code=400, detail="El módulo indicado no existe")

def _validar_porcentaje(porcentaje: float | None):
    if porcentaje is not None and (porcentaje < 0 or porcentaje > 100):
        raise HTTPException(
            status_code=400,
            detail="El porcentaje de aceptación debe estar entre 0 y 100"
        )

def _validar_pasos_existentes(db: Session, caso_id: int):
    if db.query(Paso).filter(Paso.caso_id == caso_id).count() == 0:
        raise HTTPException(
            status_code=400,
            detail="No se puede activar un caso de prueba sin pasos."
        )

def _generar_pasos_snapshot(db: Session, caso_id: int) -> List[Dict[str, Any]]:
    pasos = db.query(Paso).filter(Paso.caso_id == caso_id).order_by(Paso.orden.asc()).all()
    snapshot = []
    for p in pasos:
        asserts_snap = []
        for a in p.asserts:
            asserts_snap.append({
                "id": a.id,
                "tipo": a.tipo,
                "expresion": a.expresion,
                "operador": a.operador,
                "valor_esperado": a.valor_esperado,
                "mensaje_error": a.mensaje_error,
                "responsable_nombre": getattr(a, "responsable_nombre", None),
                "responsable_telefono": getattr(a, "responsable_telefono", None),
                "orden": a.orden
            })
        snapshot.append({
            "id": p.id,
            "orden": p.orden,
            "nombre": p.nombre,
            "tipo": p.tipo,
            "descripcion": p.descripcion,
            "url": getattr(p, "url", None),
            "detalle_adicional": getattr(p, "detalle_adicional", None),
            "api_id": p.api_id,
            "parametros_json": p.parametros_json,
            "codigo_fuente": p.codigo_fuente,
            "asserts": asserts_snap
        })
    return snapshot

def incrementar_version_caso(db: Session, caso_id: int) -> int:
    caso = db.query(CasoPrueba).filter(CasoPrueba.id == caso_id).first()
    if not caso:
        return 0
    pasos_snap = _generar_pasos_snapshot(db, caso_id)
    caso.version_actual += 1
    db.commit()
    db.refresh(caso)

    nueva_v = CasoPruebaVersion(
        caso_id=caso.id,
        nro_version=caso.version_actual,
        objetivo=caso.objetivo,
        porcentaje_aceptacion=caso.porcentaje_aceptacion,
        fecha=datetime.utcnow(),
        pasos_snapshot=pasos_snap
    )
    db.add(nueva_v)
    db.commit()
    return caso.version_actual

def create_caso_prueba(db: Session, data: CasoPruebaCreate, current_user: Usuario) -> CasoPrueba:
    _validar_estado(data.estado)
    _validar_modulo(db, data.modulo_id)
    _validar_porcentaje(data.porcentaje_aceptacion)

    existente = (
        db.query(CasoPrueba)
        .filter(
            CasoPrueba.modulo_id == data.modulo_id,
            CasoPrueba.nombre.ilike(data.nombre)
        )
        .first()
    )
    if existente:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Ya existe un caso de prueba con ese nombre en este módulo."
        )

    asignado_id = data.asignado_a_usuario_id
    if not asignado_id and current_user:
        asignado_id = current_user.id

    nuevo = CasoPrueba(
        modulo_id=data.modulo_id,
        nombre=data.nombre.strip(),
        objetivo=data.objetivo,
        descripcion=data.descripcion,
        precondiciones=data.precondiciones,
        postcondiciones=data.postcondiciones,
        usuario_prueba=data.usuario_prueba,
        perfil_prueba=data.perfil_prueba,
        estado=data.estado or "borrador",
        porcentaje_aceptacion=data.porcentaje_aceptacion,
        asignado_a_usuario_id=asignado_id,
        version_actual=1,
    )
    db.add(nuevo)
    db.commit()
    db.refresh(nuevo)

    # Asignación automática de los usuarios asignados al módulo
    modulo = db.query(Modulo).filter(Modulo.id == data.modulo_id).first()
    usuarios_modulo_ids = set()
    if modulo and modulo.usuarios_relacion:
        for um in modulo.usuarios_relacion:
            usuarios_modulo_ids.add(um.usuario_id)
    if modulo and modulo.responsable_id:
        usuarios_modulo_ids.add(modulo.responsable_id)
    if asignado_id:
        usuarios_modulo_ids.add(asignado_id)
    if current_user:
        usuarios_modulo_ids.add(current_user.id)

    for uid in usuarios_modulo_ids:
        uc = UsuarioCaso(usuario_id=uid, caso_id=nuevo.id)
        db.add(uc)
    db.commit()
    db.refresh(nuevo)

    pasos_snap = _generar_pasos_snapshot(db, nuevo.id)
    version = CasoPruebaVersion(
        caso_id=nuevo.id,
        nro_version=1,
        objetivo=nuevo.objetivo,
        porcentaje_aceptacion=nuevo.porcentaje_aceptacion,
        fecha=nuevo.fecha_creacion,
        pasos_snapshot=pasos_snap
    )
    db.add(version)
    db.commit()

    return nuevo

def get_caso_prueba(db: Session, caso_id: int) -> CasoPrueba:
    caso = db.query(CasoPrueba).filter(CasoPrueba.id == caso_id).first()
    if not caso:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Caso de prueba no encontrado"
        )
    return caso

def get_casos_por_modulo(db: Session, modulo_id: int):
    return (
        db.query(CasoPrueba)
        .filter(CasoPrueba.modulo_id == modulo_id)
        .order_by(CasoPrueba.nombre.asc())
        .all()
    )

def update_caso_prueba(db: Session, caso_id: int, data: CasoPruebaUpdate, current_user: Usuario) -> CasoPrueba:
    caso = get_caso_prueba(db, caso_id)
    _validar_estado(data.estado)
    _validar_porcentaje(data.porcentaje_aceptacion)

    if data.estado == "activo":
        _validar_pasos_existentes(db, caso_id)

    if data.nombre and data.nombre.lower() != caso.nombre.lower():
        existente = (
            db.query(CasoPrueba)
            .filter(
                CasoPrueba.modulo_id == caso.modulo_id,
                CasoPrueba.nombre.ilike(data.nombre),
                CasoPrueba.id != caso.id,
            )
            .first()
        )
        if existente:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Ya existe un caso de prueba con ese nombre en este módulo."
            )

    is_admin = any(ur.rol.nombre == "ADMINISTRADOR" for ur in getattr(current_user, "roles_relacion", []))
    if data.asignado_a_usuario_id is not None and data.asignado_a_usuario_id != caso.asignado_a_usuario_id:
        if not is_admin and data.asignado_a_usuario_id != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Solo un administrador puede asignar este caso de prueba a un tercero."
            )

    for campo, valor in data.dict(exclude_unset=True).items():
        setattr(caso, campo, valor)

    pasos_snap = _generar_pasos_snapshot(db, caso.id)
    caso.version_actual += 1
    db.commit()
    db.refresh(caso)

    version = CasoPruebaVersion(
        caso_id=caso.id,
        nro_version=caso.version_actual,
        objetivo=caso.objetivo,
        porcentaje_aceptacion=caso.porcentaje_aceptacion,
        fecha=datetime.utcnow(),
        pasos_snapshot=pasos_snap
    )
    db.add(version)
    db.commit()

    return caso

def delete_caso_prueba(db: Session, caso_id: int):
    caso = get_caso_prueba(db, caso_id)
    db.delete(caso)
    db.commit()
    return True

def clonar_caso_prueba(db: Session, caso_id: int, data: CasoPruebaClonar, current_user: Usuario) -> CasoPrueba:
    caso_orig = get_caso_prueba(db, caso_id)

    nuevo_nombre = (data.nombre or "").strip()
    if not nuevo_nombre:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="El nombre del nuevo caso es obligatorio."
        )

    target_modulo_id = data.modulo_id or caso_orig.modulo_id
    _validar_modulo(db, target_modulo_id)

    # Validar que no exista otro caso con el mismo nombre en el módulo destino
    existente = (
        db.query(CasoPrueba)
        .filter(
            CasoPrueba.modulo_id == target_modulo_id,
            CasoPrueba.nombre.ilike(nuevo_nombre)
        )
        .first()
    )
    if existente:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Ya existe un caso de prueba con el nombre '{nuevo_nombre}' en este módulo."
        )

    asignado_id = current_user.id if current_user else caso_orig.asignado_a_usuario_id

    # 1. Crear el caso de prueba clonado (con versión 1 y sin ejecuciones)
    clon = CasoPrueba(
        modulo_id=target_modulo_id,
        nombre=nuevo_nombre,
        objetivo=caso_orig.objetivo,
        descripcion=caso_orig.descripcion,
        precondiciones=caso_orig.precondiciones,
        postcondiciones=caso_orig.postcondiciones,
        usuario_prueba=caso_orig.usuario_prueba,
        perfil_prueba=caso_orig.perfil_prueba,
        estado=caso_orig.estado or "activo",
        porcentaje_aceptacion=caso_orig.porcentaje_aceptacion,
        asignado_a_usuario_id=asignado_id,
        version_actual=1,
    )
    db.add(clon)
    db.commit()
    db.refresh(clon)

    # 2. Asignar usuarios relacionados
    usuarios_ids = {u.usuario_id for u in caso_orig.usuarios_relacion}
    if asignado_id:
        usuarios_ids.add(asignado_id)
    if current_user:
        usuarios_ids.add(current_user.id)
    for uid in usuarios_ids:
        db.add(UsuarioCaso(usuario_id=uid, caso_id=clon.id))

    # 3. Clonar cada paso y sus aserciones / parámetros en orden estricto
    for paso_orig in sorted(caso_orig.pasos, key=lambda p: p.orden):
        paso_clon = Paso(
            caso_id=clon.id,
            nombre=paso_orig.nombre,
            tipo=paso_orig.tipo,
            api_id=paso_orig.api_id,
            orden=paso_orig.orden,
            descripcion=paso_orig.descripcion,
            url=getattr(paso_orig, "url", None),
            detalle_adicional=getattr(paso_orig, "detalle_adicional", None),
            parametros_json=paso_orig.parametros_json,
            extraccion_contexto=paso_orig.extraccion_contexto,
            codigo_fuente=paso_orig.codigo_fuente,
        )
        db.add(paso_clon)
        db.commit()
        db.refresh(paso_clon)

        # Clonar asserts
        for a_orig in sorted(paso_orig.asserts, key=lambda a: a.orden):
            a_clon = PasoAssert(
                paso_id=paso_clon.id,
                tipo=a_orig.tipo,
                expresion=a_orig.expresion,
                operador=a_orig.operador,
                valor_esperado=a_orig.valor_esperado,
                mensaje_error=a_orig.mensaje_error,
                responsable_nombre=getattr(a_orig, "responsable_nombre", None),
                responsable_telefono=getattr(a_orig, "responsable_telefono", None),
                orden=a_orig.orden,
            )
            db.add(a_clon)

        # Clonar parámetros si existieran
        for p_orig in paso_orig.parametros:
            p_clon = ObjetoParametro(
                paso_id=paso_clon.id,
                api_id=p_orig.api_id,
                tipo=p_orig.tipo,
                origen=p_orig.origen,
                nombre=p_orig.nombre,
                valor_entrada=p_orig.valor_entrada,
                valor_esperado=p_orig.valor_esperado,
            )
            db.add(p_clon)

        db.commit()

    # 4. Generar snapshot de la versión 1 inicial
    pasos_snap = _generar_pasos_snapshot(db, clon.id)
    version = CasoPruebaVersion(
        caso_id=clon.id,
        nro_version=1,
        objetivo=clon.objetivo,
        porcentaje_aceptacion=clon.porcentaje_aceptacion,
        fecha=clon.fecha_creacion,
        pasos_snapshot=pasos_snap
    )
    db.add(version)
    db.commit()
    db.refresh(clon)

    return clon


# ============================================================
# OBTENER CASOS FALLIDOS (DESARROLLADOR / QA)
# ============================================================
def get_casos_fallidos(
    db: Session,
    current_user: Usuario,
    solo_asignados: bool = True,
    proyecto_id: Optional[int] = None,
    modulo_id: Optional[int] = None
) -> List[Dict[str, Any]]:
    from models.ejecucion import Ejecucion
    from models.proyecto import Proyecto
    from sqlalchemy import func, or_

    # Subconsulta para obtener el ID de la última ejecución de cada caso
    subq = (
        db.query(Ejecucion.caso_id, func.max(Ejecucion.id).label("max_id"))
        .group_by(Ejecucion.caso_id)
        .subquery()
    )

    query = (
        db.query(CasoPrueba, Ejecucion)
        .join(subq, CasoPrueba.id == subq.c.caso_id)
        .join(Ejecucion, Ejecucion.id == subq.c.max_id)
        .join(Modulo, CasoPrueba.modulo_id == Modulo.id)
        .join(Proyecto, Modulo.proyecto_id == Proyecto.id)
        .filter(
            func.lower(Ejecucion.resultado_global).in_(
                ["fail", "error", "manual_error", "fallo_assert", "error_tecnico"]
            )
        )
    )

    # Roles del usuario
    roles_usuario = [r.nombre.upper() for r in current_user.roles] if current_user.roles else []
    es_admin = "ADMINISTRADOR" in roles_usuario

    # Si no es administrador o si se solicitó solo asignados, filtrar por casos asignados al usuario
    if not es_admin or solo_asignados:
        es_mio_cond = or_(
            CasoPrueba.asignado_a_usuario_id == current_user.id,
            CasoPrueba.usuarios_relacion.any(UsuarioCaso.usuario_id == current_user.id)
        )
        query = query.filter(es_mio_cond)

    if proyecto_id:
        query = query.filter(Modulo.proyecto_id == proyecto_id)
    if modulo_id:
        query = query.filter(CasoPrueba.modulo_id == modulo_id)

    query = query.order_by(Ejecucion.fecha.desc())
    rows = query.all()

    resultado = []
    for caso, ejec in rows:
        pasos_totales = len(ejec.pasos) if ejec.pasos else 0
        pasos_fallidos = sum(
            1 for ep in ejec.pasos
            if ep.tipo_resultado not in ("ok", "simulado", "manual_ok")
        ) if ejec.pasos else 0

        asignados = []
        if caso.asignado_a:
            asignados.append({
                "id": caso.asignado_a.id,
                "nombre": caso.asignado_a.nombre,
                "email": caso.asignado_a.email
            })
        for uc in caso.usuarios_relacion:
            if uc.usuario and uc.usuario.id not in [a["id"] for a in asignados]:
                asignados.append({
                    "id": uc.usuario.id,
                    "nombre": uc.usuario.nombre,
                    "email": uc.usuario.email
                })

        es_mio = any(a["id"] == current_user.id for a in asignados) or caso.asignado_a_usuario_id == current_user.id

        resultado.append({
            "id": caso.id,
            "nombre": caso.nombre,
            "objetivo": caso.objetivo,
            "descripcion": caso.descripcion,
            "estado": caso.estado,
            "modulo_id": caso.modulo_id,
            "modulo_nombre": caso.modulo.nombre if caso.modulo else "",
            "proyecto_id": caso.modulo.proyecto_id if caso.modulo else 0,
            "proyecto_nombre": caso.modulo.proyecto.nombre if (caso.modulo and caso.modulo.proyecto) else "",
            "porcentaje_aceptacion": caso.porcentaje_aceptacion,
            "ultima_ejecucion": {
                "id": ejec.id,
                "fecha": ejec.fecha,
                "resultado_global": ejec.resultado_global or "error",
                "estado": ejec.estado,
                "duracion_ms": ejec.duracion_ms,
                "usuario_nombre": ejec.usuario.nombre if ejec.usuario else "Tester",
                "porcentaje_aceptacion": ejec.porcentaje_aceptacion,
                "pasos_totales": pasos_totales,
                "pasos_fallidos": pasos_fallidos,
                "estado_resolucion": ejec.estado_resolucion,
                "comentario_resolucion": ejec.comentario_resolucion,
                "resuelto_por_nombre": ejec.resuelto_por.nombre if ejec.resuelto_por else None,
                "fecha_resolucion": ejec.fecha_resolucion,
            },
            "asignados": asignados,
            "es_mio": es_mio,
        })

    return resultado
