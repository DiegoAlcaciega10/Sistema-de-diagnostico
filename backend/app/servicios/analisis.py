"""Análisis QMOOD de entregas Java (.java o .zip).

El código del estudiante solo se lee y se recorre con tree-sitter: nunca se compila ni se ejecuta.
Opcionalmente se complementa con SonarQube Cloud: los .java ya validados se escriben en una
carpeta temporal que se borra al terminar, y se analizan con ``sonar-scanner``.
"""

from __future__ import annotations

import asyncio
import hashlib
import io
import tempfile
import time
import uuid
import zipfile
from dataclasses import dataclass
from pathlib import Path, PurePosixPath
from typing import Any

from app.config import ConfiguracionGemini, ConfiguracionSonar
from app.db import Conexion, Fila
from app.repositorios import analisis as repo_analisis
from app.repositorios import grupos as repo_grupos
from app.servicios import grupos as servicio_grupos
from app.servicios import prompts_ia as servicio_prompts
from app.servicios.errores import ErrorServicio
from app.servicios.gemini_service import PromptsIA

# 1.1: puntajes por pilar y correcciones del parser de Diego (02/12/2026) + SonarQube Cloud opcional.
# 1.2: umbrales por pilar y nivel global del modelo del Hito 3, y nivel «Sin evidencia» (11/12/2026).
VERSION_MOTOR = "qmood-java-1.2"
MAX_BYTES_JAVA = 1 * 1024 * 1024  # un archivo .java de una práctica pesa unos pocos KB
MAX_BYTES_ZIP = 10 * 1024 * 1024  # el ZIP comprimido; el contenido se limita además en el parser


@dataclass
class Resultado:
    reporte: dict[str, Any]
    tipo: str
    archivos: list[tuple[str, str]]
    # Consulta a Gemini completa (incluye el texto exacto enviado) para guardarla en retroalimentacion_ia.
    ia: dict[str, Any] | None = None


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


def _ruta_segura(ruta: str) -> Path | None:
    """Ruta relativa sin «..» ni unidades, para escribir dentro de la carpeta temporal."""
    partes = [p for p in PurePosixPath(ruta.replace("\\", "/")).parts if p not in ("", ".", "..", "/")]
    partes = [p for p in partes if ":" not in p]
    return Path(*partes) if partes else None


def analizar_con_sonar(archivos: list[tuple[str, str]], config: ConfiguracionSonar) -> dict[str, Any]:
    """Escribe solo los .java validados en una carpeta temporal y los analiza con SonarQube Cloud.

    Nunca lanza excepciones: si algo falla devuelve ``status = "unavailable"`` con el motivo.
    """
    from app.sonarcloud_service import analyze_with_sonarcloud

    with tempfile.TemporaryDirectory(prefix="qmood-sonar-") as temporal:
        raiz = Path(temporal)
        for ruta, texto in archivos:
            relativa = _ruta_segura(ruta)
            if relativa is None:
                continue
            destino = raiz / relativa
            destino.parent.mkdir(parents=True, exist_ok=True)
            destino.write_text(texto, encoding="utf-8")
        # Se ejecuta en el hilo de la petición (ruta síncrona de FastAPI), sin bucle de eventos activo.
        return asyncio.run(analyze_with_sonarcloud(str(raiz), uuid.uuid4().hex[:12], config))


def analizar(
    nombre: str,
    contenido: bytes,
    sonar: ConfiguracionSonar | None = None,
    gemini: ConfiguracionGemini | None = None,
    prompts: PromptsIA | None = None,
) -> Resultado:
    """Valida la entrega y ejecuta el parser, QMOOD, Gemini (si hay clave) y SonarCloud opcional.

    El pensamiento computacional del motor se conserva en ``ct_dimensions``; el estimado por la IA
    queda aparte en ``ai_feedback.ct_dimensions`` (se guardan los dos).
    """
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
    ia: dict[str, Any] | None = None
    if gemini is not None:
        from app.servicios.gemini_service import generar_feedback_ia

        feedback = generar_feedback_ia(reporte, gemini, prompts)
        registro = feedback.pop("registro", None) or {}
        reporte["ai_feedback"] = feedback
        ia = {**feedback, **registro}
    if sonar is not None:
        from app.servicios.salud_monitor import monitor_salud

        inicio_sonar = time.perf_counter()
        resultado_sonar = analizar_con_sonar(archivos, sonar)
        reporte["sonar"] = resultado_sonar
        if sonar.token and sonar.organization:
            duracion_sonar_ms = (time.perf_counter() - inicio_sonar) * 1000.0
            monitor_salud.registrar_sonar(
                ok=resultado_sonar.get("status") == "ok",
                duracion_ms=duracion_sonar_ms,
            )
    return Resultado(reporte=reporte, tipo=tipo, archivos=archivos, ia=ia)


def analizar_y_guardar(
    conexion: Conexion,
    usuario: Fila,
    grupo_id: int,
    nombre_estudiante: str,
    nombre_archivo: str,
    contenido: bytes,
    sonar: ConfiguracionSonar | None = None,
    gemini: ConfiguracionGemini | None = None,
) -> dict[str, Any]:
    """Analiza la entrega y la guarda con su resultado para el estudiante (se crea si no existe)."""
    servicio_grupos.grupo_visible(conexion, usuario, grupo_id, para_modificar=True)
    nombre_estudiante = " ".join(nombre_estudiante.split())
    if not nombre_estudiante:
        raise ErrorServicio(422, "Indique el nombre del estudiante.")
    prompts = servicio_prompts.prompts_para_analisis(conexion) if gemini is not None else None
    resultado = analizar(nombre_archivo, contenido, sonar, gemini, prompts)  # fuera de la transacción: puede tardar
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
        analisis = repo_analisis.guardar_analisis(
            conexion, entrega_id, VERSION_MOTOR, resultado.reporte, ia=resultado.ia
        )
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
