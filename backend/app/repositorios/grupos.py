"""Consultas SQL de grupos y estudiantes."""

from __future__ import annotations

from typing import Any

from app.db import Conexion, Fila

_COLUMNAS_GRUPO = """
    g.id, g.nrc, g.periodo, g.asignatura, g.docente_id, u.nombre AS docente_nombre, g.creado_en,
    (SELECT count(*) FROM estudiante e WHERE e.grupo_id = g.id) AS total_estudiantes
"""


def listar(conexion: Conexion, docente_id: int | None) -> list[Fila]:
    """Grupos del docente indicado, o todos si ``docente_id`` es ``None`` (administrador)."""
    return conexion.execute(
        f"SELECT {_COLUMNAS_GRUPO} FROM grupo g JOIN usuario u ON u.id = g.docente_id "
        "WHERE %s::bigint IS NULL OR g.docente_id = %s ORDER BY g.periodo DESC, g.nrc, g.id",
        [docente_id, docente_id],
    ).fetchall()


def buscar(conexion: Conexion, grupo_id: int) -> Fila | None:
    return conexion.execute(
        f"SELECT {_COLUMNAS_GRUPO} FROM grupo g JOIN usuario u ON u.id = g.docente_id WHERE g.id = %s",
        [grupo_id],
    ).fetchone()


def crear(conexion: Conexion, docente_id: int, nrc: str, periodo: str, asignatura: str) -> int | None:
    """Inserta el grupo. Devuelve ``None`` si ya existe ese NRC en el período."""
    fila = conexion.execute(
        "INSERT INTO grupo (docente_id, nrc, periodo, asignatura) VALUES (%s, %s, %s, %s) "
        "ON CONFLICT DO NOTHING RETURNING id",
        [docente_id, nrc, periodo, asignatura],
    ).fetchone()
    return None if fila is None else int(fila["id"])


def actualizar(conexion: Conexion, grupo_id: int, cambios: dict[str, Any]) -> None:
    columnas = [c for c in ("nrc", "periodo", "asignatura") if c in cambios]
    if not columnas:
        return
    asignaciones = ", ".join(f"{columna} = %s" for columna in columnas)
    conexion.execute(
        f"UPDATE grupo SET {asignaciones} WHERE id = %s", [*(cambios[c] for c in columnas), grupo_id]
    )


def eliminar(conexion: Conexion, grupo_id: int) -> bool:
    """Borra el grupo con sus estudiantes, entregas y análisis (ON DELETE CASCADE)."""
    return conexion.execute("DELETE FROM grupo WHERE id = %s RETURNING id", [grupo_id]).fetchone() is not None


def estudiante_por_nombre(conexion: Conexion, grupo_id: int, nombre: str) -> Fila:
    """Devuelve el estudiante del grupo con ese nombre (sin distinguir mayúsculas) o lo crea."""
    fila = conexion.execute(
        "INSERT INTO estudiante (grupo_id, nombre) VALUES (%s, %s) "
        "ON CONFLICT (grupo_id, lower(nombre)) DO UPDATE SET nombre = estudiante.nombre "
        "RETURNING id, grupo_id, nombre, correo",
        [grupo_id, nombre],
    ).fetchone()
    assert fila is not None
    return fila


def buscar_estudiante(conexion: Conexion, estudiante_id: int) -> Fila | None:
    return conexion.execute(
        "SELECT id, grupo_id, nombre, correo FROM estudiante WHERE id = %s", [estudiante_id]
    ).fetchone()


def eliminar_estudiante(conexion: Conexion, estudiante_id: int) -> None:
    conexion.execute("DELETE FROM estudiante WHERE id = %s", [estudiante_id])


def estudiantes_con_ultimo_analisis(conexion: Conexion, grupo_id: int) -> list[Fila]:
    """Estudiantes del grupo con su análisis más reciente (o sin análisis)."""
    return conexion.execute(
        """
        SELECT e.id, e.grupo_id, e.nombre, e.correo,
               ult.analisis_id, ult.entrega_id, ult.nombre_archivo, ult.analizado_en, ult.reporte
        FROM estudiante e
        LEFT JOIN LATERAL (
            SELECT a.id AS analisis_id, en.id AS entrega_id, en.nombre_archivo,
                   a.creado_en AS analizado_en, a.reporte
            FROM entrega en JOIN analisis a ON a.entrega_id = en.id
            WHERE en.estudiante_id = e.id
            ORDER BY a.creado_en DESC, a.id DESC
            LIMIT 1
        ) ult ON true
        WHERE e.grupo_id = %s
        ORDER BY e.nombre, e.id
        """,
        [grupo_id],
    ).fetchall()
