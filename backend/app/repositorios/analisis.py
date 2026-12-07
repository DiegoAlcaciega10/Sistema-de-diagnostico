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
    if reporte.get("sonar"):
        guardar_sonar(conexion, analisis_id, reporte["sonar"])
    return {"id": analisis_id, "creado_en": fila["creado_en"]}


def guardar_sonar(conexion: Conexion, analisis_id: int, sonar: dict[str, Any]) -> None:
    """Copia el bloque ``sonar`` del reporte a sus tablas (migración 004)."""
    m = sonar.get("metrics") or {}
    conexion.execute(
        "INSERT INTO sonar_resultado (analisis_id, estado, rama, error, complejidad, complejidad_cognitiva,"
        " olores_codigo, deuda_minutos, calificacion_deuda, duplicacion_porcentaje, bugs, vulnerabilidades,"
        " puntos_sensibles, lineas_codigo) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)",
        [
            analisis_id, sonar.get("status", "unavailable"), sonar.get("branch"), sonar.get("error"),
            m.get("complexity"), m.get("cognitive_complexity"), m.get("code_smells"), m.get("sqale_index"),
            m.get("sqale_rating"), m.get("duplicated_lines_density"), m.get("bugs"), m.get("vulnerabilities"),
            m.get("security_hotspots"), m.get("ncloc"),
        ],
    )
    for issue in sonar.get("issues") or []:
        linea = issue.get("line")
        conexion.execute(
            "INSERT INTO sonar_issue (analisis_id, regla, severidad, tipo, mensaje, archivo, linea)"
            " VALUES (%s, %s, %s, %s, %s, %s, %s)",
            [analisis_id, (issue.get("rule") or "")[:120], issue.get("severity"), issue.get("type"),
             issue.get("message") or "", (issue.get("file") or "")[:500],
             linea if isinstance(linea, int) and linea > 0 else None],
        )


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
