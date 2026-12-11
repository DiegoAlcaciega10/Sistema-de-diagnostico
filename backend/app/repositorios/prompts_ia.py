"""Versiones de los prompts de IA editadas por el administrador (tabla prompt_ia, migración 005)."""

from __future__ import annotations

from app.db import Conexion, Fila

_COLUMNAS = (
    "p.id, p.clave, p.version, p.instrucciones, p.nota, p.activo, p.creado_en, p.creado_por,"
    " u.nombre AS creado_por_nombre"
)


def crear_inicial(conexion: Conexion, clave: str, instrucciones: str) -> None:
    """Guarda la versión 1 activa si la clave todavía no tiene versiones (no hace nada si ya existe)."""
    conexion.execute(
        "INSERT INTO prompt_ia (clave, version, instrucciones, nota, activo) "
        "SELECT %s, 1, %s, 'Versión inicial del sistema', true "
        "WHERE NOT EXISTS (SELECT 1 FROM prompt_ia WHERE clave = %s) "
        "ON CONFLICT DO NOTHING",
        [clave, instrucciones, clave],
    )


def activo(conexion: Conexion, clave: str) -> Fila | None:
    fila: Fila | None = conexion.execute(
        f"SELECT {_COLUMNAS} FROM prompt_ia p LEFT JOIN usuario u ON u.id = p.creado_por "
        "WHERE p.clave = %s AND p.activo",
        [clave],
    ).fetchone()
    return fila


def versiones(conexion: Conexion, clave: str) -> list[Fila]:
    filas: list[Fila] = conexion.execute(
        f"SELECT {_COLUMNAS} FROM prompt_ia p LEFT JOIN usuario u ON u.id = p.creado_por "
        "WHERE p.clave = %s ORDER BY p.version DESC",
        [clave],
    ).fetchall()
    return filas


def buscar(conexion: Conexion, prompt_id: int) -> Fila | None:
    fila: Fila | None = conexion.execute(
        "SELECT id, clave, version FROM prompt_ia WHERE id = %s", [prompt_id]
    ).fetchone()
    return fila


def crear_version(
    conexion: Conexion, clave: str, instrucciones: str, nota: str | None, usuario_id: int | None
) -> int:
    """Crea la siguiente versión y la deja activa. Debe llamarse dentro de una transacción.

    ``usuario_id`` None marca la versión como del sistema (texto que trae el código).
    """
    # El bloqueo evita que dos guardados simultáneos calculen el mismo número de versión.
    conexion.execute("SELECT pg_advisory_xact_lock(hashtext(%s))", [f"prompt_ia:{clave}"])
    conexion.execute("UPDATE prompt_ia SET activo = false WHERE clave = %s AND activo", [clave])
    fila = conexion.execute(
        "INSERT INTO prompt_ia (clave, version, instrucciones, nota, activo, creado_por) "
        "SELECT %s, coalesce(max(version), 0) + 1, %s, %s, true, %s FROM prompt_ia WHERE clave = %s "
        "RETURNING id",
        [clave, instrucciones, nota, usuario_id, clave],
    ).fetchone()
    assert fila is not None
    return int(fila["id"])


def activar(conexion: Conexion, clave: str, prompt_id: int) -> None:
    """Deja activa una versión existente. Debe llamarse dentro de una transacción."""
    conexion.execute("SELECT pg_advisory_xact_lock(hashtext(%s))", [f"prompt_ia:{clave}"])
    conexion.execute("UPDATE prompt_ia SET activo = false WHERE clave = %s AND activo", [clave])
    conexion.execute("UPDATE prompt_ia SET activo = true WHERE id = %s", [prompt_id])


def buscar_por_texto(conexion: Conexion, clave: str, instrucciones: str) -> Fila | None:
    """Versión más reciente de la clave cuyo texto coincide exactamente (sin espacios extremos)."""
    fila: Fila | None = conexion.execute(
        "SELECT id, version, activo, creado_por FROM prompt_ia WHERE clave = %s AND btrim(instrucciones) = btrim(%s)"
        " ORDER BY version DESC LIMIT 1",
        [clave, instrucciones],
    ).fetchone()
    return fila
