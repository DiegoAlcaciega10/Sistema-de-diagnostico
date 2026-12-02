"""Guarda una entrega Java con su código fuente y el resultado del motor QMOOD."""

from __future__ import annotations

import json
from typing import Any

from app.db import Conexion, Fila


def guardar_entrega(
    conexion: Conexion,
    estudiante_id: int,
    nombre_archivo: str,
    tipo: str,
    tamano_bytes: int,
    hash_sha256: str,
    subida_por: int,
    archivos: list[tuple[str, str]],
) -> int:
    fila = conexion.execute(
        "INSERT INTO entrega (estudiante_id, nombre_archivo, tipo, tamano_bytes, hash_sha256, subida_por) "
        "VALUES (%s, %s, %s, %s, %s, %s) RETURNING id",
        [estudiante_id, nombre_archivo, tipo, tamano_bytes, hash_sha256, subida_por],
    ).fetchone()
    assert fila is not None
    entrega_id = int(fila["id"])
    for ruta, contenido in archivos:
        conexion.execute(
            "INSERT INTO archivo_fuente (entrega_id, ruta, contenido, lineas) VALUES (%s, %s, %s, %s) "
            "ON CONFLICT (entrega_id, ruta) DO NOTHING",
            [entrega_id, ruta[:500], contenido, contenido.count("\n") + 1],
        )
    return entrega_id


def guardar_analisis(conexion: Conexion, entrega_id: int, version_motor: str, reporte: dict[str, Any]) -> Fila:
    """Guarda el reporte completo y copia sus valores principales a las tablas de consulta."""
    indices = reporte["indices"]
    fila = conexion.execute(
        "INSERT INTO analisis (entrega_id, version_motor, total_archivos, total_clases, oqi, tdpi, reporte) "
        "VALUES (%s, %s, %s, %s, %s, %s, %s::jsonb) RETURNING id, creado_en",
        [
            entrega_id,
            version_motor,
            reporte["total_files"],
            len(reporte["classes"]),
            indices["oqi"],
            indices["tdpi"],
            json.dumps(reporte, ensure_ascii=False),
        ],
    ).fetchone()
    assert fila is not None
    analisis_id = int(fila["id"])

    normalizadas = reporte.get("l3_normalized", {})
    for codigo, valor in reporte["l3"].items():
        conexion.execute(
            "INSERT INTO metrica_l3 (analisis_id, codigo, valor, valor_normalizado) VALUES (%s, %s, %s, %s)",
            [analisis_id, codigo, valor, normalizadas.get(codigo)],
        )
    for atributo, valor in reporte["l1"].items():
        conexion.execute(
            "INSERT INTO atributo_l1 (analisis_id, atributo, valor) VALUES (%s, %s, %s)",
            [analisis_id, atributo, valor],
        )
    for clase in reporte["classes"]:
        m = clase["metrics"]
        conexion.execute(
            "INSERT INTO clase_analizada (analisis_id, nombre, tipo, ruta, superclase, dam, dcc, cam, moa, mfa,"
            " nop, cis, nom, es_anemica, usa_instanceof) "
            "VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)",
            [
                analisis_id, clase["name"], clase["kind"], clase["file_path"][:500], clase.get("superclass"),
                m["dam"], m["dcc"], m["cam"], m["moa"], m["mfa"], m["nop"], m["cis"], m["nom"],
                clase["is_anemic"], clase["uses_instanceof"],
            ],
        )
    for pilar in reporte["pillars"]:
        conexion.execute(
            "INSERT INTO resultado_pilar (analisis_id, pilar, puntaje, nivel) VALUES (%s, %s, %s, %s)",
            [analisis_id, pilar["id"], pilar["score"], pilar["level"]],
        )
    for alerta in reporte["alerts"]:
        conexion.execute(
            "INSERT INTO alerta (analisis_id, codigo, pilar, severidad, titulo, detalle, clases) "
            "VALUES (%s, %s, %s, %s, %s, %s, %s)",
            [analisis_id, alerta["id"], alerta["pillar"], alerta["severity"], alerta["title"],
             alerta["detail"], alerta["affected_classes"]],
        )
    for dimension in reporte["ct_dimensions"]:
        conexion.execute(
            "INSERT INTO dimension_pc (analisis_id, dimension, puntaje, nivel, evidencia) VALUES (%s, %s, %s, %s, %s)",
            [analisis_id, dimension["id"], dimension["score"], dimension["level"], dimension["evidence"]],
        )
    return {"id": analisis_id, "creado_en": fila["creado_en"]}


def archivos_de_entrega(conexion: Conexion, entrega_id: int) -> list[Fila]:
    return conexion.execute(
        "SELECT ruta, contenido, lineas FROM archivo_fuente WHERE entrega_id = %s ORDER BY ruta", [entrega_id]
    ).fetchall()


def grupo_de_entrega(conexion: Conexion, entrega_id: int) -> int | None:
    fila = conexion.execute(
        "SELECT e.grupo_id FROM entrega en JOIN estudiante e ON e.id = en.estudiante_id WHERE en.id = %s",
        [entrega_id],
    ).fetchone()
    return None if fila is None else int(fila["grupo_id"])
