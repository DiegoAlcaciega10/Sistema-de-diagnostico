"""Grupos NRC y estudiantes.

El docente gestiona solo sus grupos. El administrador puede consultar todos (supervisión), pero no
los modifica: los grupos pertenecen al docente que los creó.
"""

from __future__ import annotations

from typing import Any

from app.db import Conexion, Fila
from app.repositorios import grupos
from app.servicios.errores import ErrorServicio

MENSAJE_GRUPO_REPETIDO = "Ya existe un grupo con ese NRC en el período indicado."
_VIOLACION_UNICA = "23505"


def _es_admin(usuario: Fila) -> bool:
    return bool(usuario["rol"] == "administrador")


def grupo_visible(conexion: Conexion, usuario: Fila, grupo_id: int, para_modificar: bool = False) -> Fila:
    """Devuelve el grupo si el usuario puede verlo (o modificarlo). Si no, responde 404.

    Se responde 404 y no 403 para no revelar que existe un grupo de otro docente.
    """
    grupo = grupos.buscar(conexion, grupo_id)
    if grupo is None or (grupo["docente_id"] != usuario["id"] and not _es_admin(usuario)):
        raise ErrorServicio(404, "El grupo no existe.")
    if para_modificar and grupo["docente_id"] != usuario["id"]:
        raise ErrorServicio(403, "Solo el docente del grupo puede modificarlo.")
    return grupo


def listar(conexion: Conexion, usuario: Fila) -> list[Fila]:
    return grupos.listar(conexion, None if _es_admin(usuario) else int(usuario["id"]))


def crear(conexion: Conexion, usuario: Fila, nrc: str, periodo: str, asignatura: str) -> Fila:
    if usuario["rol"] != "docente":
        raise ErrorServicio(403, "Solo los docentes crean grupos.")
    grupo_id = grupos.crear(conexion, int(usuario["id"]), nrc, periodo, asignatura)
    if grupo_id is None:
        raise ErrorServicio(409, MENSAJE_GRUPO_REPETIDO)
    grupo = grupos.buscar(conexion, grupo_id)
    assert grupo is not None
    return grupo


def actualizar(conexion: Conexion, usuario: Fila, grupo_id: int, cambios: dict[str, Any]) -> Fila:
    grupo_visible(conexion, usuario, grupo_id, para_modificar=True)
    try:
        grupos.actualizar(conexion, grupo_id, cambios)
    except Exception as exc:
        if getattr(exc, "sqlstate", None) == _VIOLACION_UNICA:
            raise ErrorServicio(409, MENSAJE_GRUPO_REPETIDO) from exc
        raise
    grupo = grupos.buscar(conexion, grupo_id)
    assert grupo is not None
    return grupo


def eliminar(conexion: Conexion, usuario: Fila, grupo_id: int) -> None:
    grupo_visible(conexion, usuario, grupo_id, para_modificar=True)
    grupos.eliminar(conexion, grupo_id)


def estudiantes(conexion: Conexion, usuario: Fila, grupo_id: int) -> list[dict[str, Any]]:
    """Estudiantes del grupo, cada uno con su análisis más reciente si lo tiene."""
    grupo_visible(conexion, usuario, grupo_id)
    resultado = []
    for fila in grupos.estudiantes_con_ultimo_analisis(conexion, grupo_id):
        ultimo = None
        if fila["analisis_id"] is not None:
            ultimo = {
                "id": fila["analisis_id"],
                "entrega_id": fila["entrega_id"],
                "nombre_archivo": fila["nombre_archivo"],
                "analizado_en": fila["analizado_en"],
                "reporte": fila["reporte"],
            }
        resultado.append(
            {"id": fila["id"], "grupo_id": fila["grupo_id"], "nombre": fila["nombre"],
             "correo": fila["correo"], "ultimo_analisis": ultimo}
        )
    return resultado


def eliminar_estudiante(conexion: Conexion, usuario: Fila, estudiante_id: int) -> None:
    estudiante = grupos.buscar_estudiante(conexion, estudiante_id)
    if estudiante is None:
        raise ErrorServicio(404, "El estudiante no existe.")
    grupo_visible(conexion, usuario, int(estudiante["grupo_id"]), para_modificar=True)
    grupos.eliminar_estudiante(conexion, estudiante_id)
