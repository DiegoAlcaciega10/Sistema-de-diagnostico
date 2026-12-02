"""Análisis QMOOD de entregas Java (.java o .zip).

El código del estudiante solo se lee y se recorre con tree-sitter: nunca se compila ni se ejecuta.
"""

from __future__ import annotations

import hashlib
import io
import zipfile
from dataclasses import dataclass
from pathlib import PurePosixPath
from typing import Any

from app.db import Conexion, Fila
from app.repositorios import analisis as repo_analisis
from app.repositorios import grupos as repo_grupos
from app.servicios import grupos as servicio_grupos
from app.servicios.errores import ErrorServicio

VERSION_MOTOR = "qmood-java-1.0"
MAX_BYTES_JAVA = 1 * 1024 * 1024  # un archivo .java de una práctica pesa unos pocos KB
MAX_BYTES_ZIP = 10 * 1024 * 1024  # el ZIP comprimido; el contenido se limita además en el parser


@dataclass
class Resultado:
    reporte: dict[str, Any]
    tipo: str
    archivos: list[tuple[str, str]]


def tipo_de_archivo(nombre: str) -> str:
    extension = PurePosixPath(nombre.replace("\\", "/")).suffix.lower()
    if extension not in (".java", ".zip"):
        raise ErrorServicio(422, f"{nombre}: formato no admitido. Suba un archivo .java o un proyecto .zip.")
    return extension[1:]


def limite_de_bytes(nombre: str) -> int:
    return MAX_BYTES_ZIP if tipo_de_archivo(nombre) == "zip" else MAX_BYTES_JAVA


def _leer_zip(contenido: bytes) -> list[tuple[str, bytes]]:
    from qmood_java_analyzer.java_parser import ArchivoRechazado, leer_java_del_zip

    try:
        zf = zipfile.ZipFile(io.BytesIO(contenido))
    except (zipfile.BadZipFile, ValueError) as exc:
        raise ArchivoRechazado("El archivo no es un ZIP válido o está dañado.") from exc
    with zf:
        crudos = leer_java_del_zip(zf)
    if not crudos:
        raise ArchivoRechazado("El ZIP no contiene archivos .java para analizar.")
    return crudos


def analizar(nombre: str, contenido: bytes) -> Resultado:
    """Valida la entrega y ejecuta el parser y el motor QMOOD."""
    # Importación diferida: tree-sitter solo se carga cuando hay algo que analizar.
    from qmood_java_analyzer import ArchivoRechazado, JavaParser, QmoodEngine
    from qmood_java_analyzer.java_parser import _decode_bytes

    tipo = tipo_de_archivo(nombre)
    if not contenido:
        raise ErrorServicio(422, f"{nombre}: el archivo está vacío.")
    if len(contenido) > limite_de_bytes(nombre):
        limite = "10 MB" if tipo == "zip" else "1 MB"
        raise ErrorServicio(413, f"{nombre}: supera el tamaño máximo de {limite}.")

    try:
        crudos = _leer_zip(contenido) if tipo == "zip" else [(nombre, contenido)]
    except ArchivoRechazado as exc:
        raise ErrorServicio(422, f"{nombre}: {exc}") from exc

    archivos = [(ruta, _decode_bytes(datos)) for ruta, datos in crudos]
    bundle = JavaParser().parse_in_memory(archivos, source_name=nombre)
    reporte = QmoodEngine().compute(bundle).model_dump(mode="json")
    return Resultado(reporte=reporte, tipo=tipo, archivos=archivos)


def analizar_y_guardar(
    conexion: Conexion, usuario: Fila, grupo_id: int, nombre_estudiante: str, nombre_archivo: str, contenido: bytes
) -> dict[str, Any]:
    """Analiza la entrega y la guarda con su resultado para el estudiante (se crea si no existe)."""
    servicio_grupos.grupo_visible(conexion, usuario, grupo_id, para_modificar=True)
    nombre_estudiante = " ".join(nombre_estudiante.split())
    if not nombre_estudiante:
        raise ErrorServicio(422, "Indique el nombre del estudiante.")
    resultado = analizar(nombre_archivo, contenido)  # fuera de la transacción: puede tardar
    with conexion.transaction():
        estudiante = repo_grupos.estudiante_por_nombre(conexion, grupo_id, nombre_estudiante)
        entrega_id = repo_analisis.guardar_entrega(
            conexion,
            int(estudiante["id"]),
            nombre_archivo,
            resultado.tipo,
            len(contenido),
            hashlib.sha256(contenido).hexdigest(),
            int(usuario["id"]),
            resultado.archivos,
        )
        analisis = repo_analisis.guardar_analisis(conexion, entrega_id, VERSION_MOTOR, resultado.reporte)
    return {
        "id": estudiante["id"],
        "grupo_id": grupo_id,
        "nombre": estudiante["nombre"],
        "correo": estudiante["correo"],
        "ultimo_analisis": {
            "id": analisis["id"],
            "entrega_id": entrega_id,
            "nombre_archivo": nombre_archivo,
            "analizado_en": analisis["creado_en"],
            "reporte": resultado.reporte,
        },
    }


def archivos_de_entrega(conexion: Conexion, usuario: Fila, entrega_id: int) -> list[Fila]:
    grupo_id = repo_analisis.grupo_de_entrega(conexion, entrega_id)
    if grupo_id is None:
        raise ErrorServicio(404, "La entrega no existe.")
    servicio_grupos.grupo_visible(conexion, usuario, grupo_id)
    return repo_analisis.archivos_de_entrega(conexion, entrega_id)
