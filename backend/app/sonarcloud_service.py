"""Integración con SonarQube Cloud como análisis estático complementario al motor QMOOD.

La función :func:`analyze_with_sonarcloud` ejecuta ``sonar-scanner`` sobre un directorio
temporal, espera al Compute Engine y devuelve métricas e issues ubicados por línea.
Ningún fallo de Sonar interrumpe el diagnóstico principal: se devuelve ``status``
``"unavailable"`` con el mensaje de error.
"""

from __future__ import annotations

import asyncio
import os
import re
import shutil
import subprocess
from pathlib import Path
from typing import Any

import httpx

from app.config import ConfiguracionSonar, resolver_ejecutable_scanner

METRICAS_SONAR = (
    "complexity",
    "cognitive_complexity",
    "code_smells",
    "sqale_index",
    "sqale_rating",
    "duplicated_lines_density",
    "bugs",
    "vulnerabilities",
    "security_hotspots",
    "ncloc",
)
MAX_INTENTOS_CE = 15
INTERVALO_CE = 1.5
TIMEOUT_HTTP = 30.0
TIMEOUT_SCANNER = 300
TAMANO_PAGINA_ISSUES = 500
MAX_PAGINAS_ISSUES = 20
PATRON_BRANCH = re.compile(r"[^A-Za-z0-9_.-]")


def _rama(eval_id: str) -> str:
    """Construye una rama válida y aislada por entrega."""
    limpio = PATRON_BRANCH.sub("-", eval_id.strip()) or "sin-id"
    return f"eval-{limpio}"


def _entero(valor: Any) -> int | None:
    if valor is None or valor == "":
        return None
    try:
        return int(float(valor))
    except (TypeError, ValueError):
        return None


def _flotante(valor: Any) -> float | None:
    if valor is None or valor == "":
        return None
    try:
        return float(valor)
    except (TypeError, ValueError):
        return None


def _ejecutar_scanner(config: ConfiguracionSonar, project_dir: str, branch: str) -> None:
    """Invoca ``sonar-scanner`` de forma síncrona; se ejecuta dentro de ``asyncio.to_thread``."""
    if not config.organization:
        raise RuntimeError("Falta SONAR_ORG: configure la clave de organización de SonarQube Cloud.")
    if not config.token:
        raise RuntimeError("Falta SONAR_TOKEN: configure el token de SonarQube Cloud.")

    proyecto = Path(project_dir)
    if not proyecto.is_dir():
        raise FileNotFoundError(f"No existe el directorio del proyecto: {project_dir}")

    scanner = resolver_ejecutable_scanner(config.scanner_bin)
    if not Path(scanner).is_file() and not shutil.which(scanner):
        raise FileNotFoundError(
            "No se encontró el ejecutable de SonarScanner. Configure SONAR_SCANNER_BIN "
            "con la carpeta o el archivo .bat, por ejemplo 'C:\\sonar-scanner\\bin' o "
            f"'C:\\sonar-scanner\\bin\\sonar-scanner.bat' (valor actual: {config.scanner_bin!r})."
        )

    argumentos = [
        f"-Dsonar.organization={config.organization}",
        f"-Dsonar.projectKey={config.project_key}",
        f"-Dsonar.branch.name={branch}",
        "-Dsonar.sources=.",
        "-Dsonar.java.binaries=.",
        f"-Dsonar.host.url={config.url}",
    ]
    comando = [scanner, *argumentos]
    if os.name == "nt" and scanner.lower().endswith((".bat", ".cmd")):
        comando = [os.environ.get("COMSPEC", "cmd.exe"), "/c", *comando]

    try:
        resultado = subprocess.run(
            comando,
            cwd=str(proyecto),
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=TIMEOUT_SCANNER,
            check=False,
            # El token viaja por variable de entorno (la lee sonar-scanner) y no en la línea de
            # comandos, donde quedaría visible en la lista de procesos del servidor.
            env={**os.environ, "SONAR_TOKEN": config.token},
        )
    except subprocess.TimeoutExpired as exc:
        raise RuntimeError(
            f"sonar-scanner excedió el tiempo máximo de {TIMEOUT_SCANNER} segundos."
        ) from exc

    if resultado.returncode != 0:
        detalle = (resultado.stderr or resultado.stdout or "sin salida").strip()
        raise RuntimeError(
            f"sonar-scanner terminó con código {resultado.returncode}: {detalle[-1500:]}"
        )


def _cabeceras(config: ConfiguracionSonar) -> dict[str, str]:
    return {"Authorization": f"Bearer {config.token}"}


async def _esperar_compute_engine(config: ConfiguracionSonar, branch: str) -> None:
    """Consulta ``/api/ce/component`` hasta que la cola esté vacía y el análisis sea SUCCESS."""
    url = f"{config.url}/api/ce/component"
    parametros = {"component": config.project_key, "branch": branch}

    async with httpx.AsyncClient(timeout=TIMEOUT_HTTP) as client:
        for _ in range(MAX_INTENTOS_CE):
            respuesta = await client.get(url, params=parametros, headers=_cabeceras(config))
            respuesta.raise_for_status()
            datos = respuesta.json()
            cola = datos.get("queue") or []
            actual = datos.get("current") or {}
            estado = str(actual.get("status") or "").upper()

            if estado in {"FAILED", "CANCELED"}:
                raise RuntimeError(f"SonarQube Cloud finalizó el análisis con estado {estado}.")
            if not cola and estado == "SUCCESS":
                return

            await asyncio.sleep(INTERVALO_CE)

    raise TimeoutError(
        "El Compute Engine de SonarQube Cloud no finalizó el análisis "
        f"tras {MAX_INTENTOS_CE} intentos."
    )


async def _obtener_metricas(config: ConfiguracionSonar, branch: str) -> dict[str, Any]:
    url = f"{config.url}/api/measures/component"
    parametros = {
        "component": config.project_key,
        "branch": branch,
        "metricKeys": ",".join(METRICAS_SONAR),
    }

    async with httpx.AsyncClient(timeout=TIMEOUT_HTTP) as client:
        respuesta = await client.get(url, params=parametros, headers=_cabeceras(config))
        respuesta.raise_for_status()
        datos = respuesta.json()

    medidas = {
        medida.get("metric"): medida.get("value")
        for medida in datos.get("component", {}).get("measures", [])
    }
    return {
        "complexity": _entero(medidas.get("complexity")),
        "cognitive_complexity": _entero(medidas.get("cognitive_complexity")),
        "code_smells": _entero(medidas.get("code_smells")),
        "sqale_index": _entero(medidas.get("sqale_index")),
        "sqale_rating": medidas.get("sqale_rating"),
        "duplicated_lines_density": _flotante(medidas.get("duplicated_lines_density")),
        "bugs": _entero(medidas.get("bugs")),
        "vulnerabilities": _entero(medidas.get("vulnerabilities")),
        "security_hotspots": _entero(medidas.get("security_hotspots")),
        "ncloc": _entero(medidas.get("ncloc")),
    }


def _archivo_limpio(component: str) -> str:
    """Convierte ``projectKey:src/Foo.java`` en ``src/Foo.java``."""
    ruta = component.split(":", 1)[1] if ":" in component else component
    return ruta[2:] if ruta.startswith("./") else ruta


def _mapear_issue(issue: dict[str, Any]) -> dict[str, Any]:
    return {
        "rule": issue.get("rule", ""),
        "severity": issue.get("severity"),
        "type": issue.get("type"),
        "message": issue.get("message", ""),
        "file": _archivo_limpio(issue.get("component", "")),
        "line": _entero(issue.get("line")),
    }


async def _obtener_issues(config: ConfiguracionSonar, branch: str) -> list[dict[str, Any]]:
    url = f"{config.url}/api/issues/search"
    parametros: dict[str, Any] = {
        "componentKeys": config.project_key,
        "branch": branch,
        "resolved": "false",
        "ps": TAMANO_PAGINA_ISSUES,
        "p": 1,
    }
    issues: list[dict[str, Any]] = []

    async with httpx.AsyncClient(timeout=TIMEOUT_HTTP) as client:
        for _ in range(MAX_PAGINAS_ISSUES):
            respuesta = await client.get(url, params=parametros, headers=_cabeceras(config))
            respuesta.raise_for_status()
            datos = respuesta.json()
            pagina = datos.get("issues") or []
            issues.extend(_mapear_issue(issue) for issue in pagina)

            total = _entero(datos.get("total")) or 0
            actual = _entero(datos.get("p")) or int(parametros["p"])
            tamano = _entero(datos.get("ps")) or TAMANO_PAGINA_ISSUES
            if not pagina or actual * tamano >= total:
                break
            parametros["p"] = actual + 1

    return issues


async def analyze_with_sonarcloud(
    project_dir: str,
    eval_id: str,
    config: ConfiguracionSonar | None = None,
) -> dict[str, Any]:
    """Ejecuta el flujo completo de SonarQube Cloud y devuelve un resultado controlado.

    Ante cualquier fallo (CLI, red, token o Compute Engine) retorna
    ``{"status": "unavailable", "error": ..., "metrics": {}, "issues": []}``.
    """
    try:
        ajustes = config or ConfiguracionSonar.desde_entorno()
        branch = _rama(eval_id)

        await asyncio.to_thread(_ejecutar_scanner, ajustes, project_dir, branch)
        await _esperar_compute_engine(ajustes, branch)
        metricas = await _obtener_metricas(ajustes, branch)
        issues = await _obtener_issues(ajustes, branch)

        return {
            "status": "ok",
            "branch": branch,
            "error": None,
            "metrics": metricas,
            "issues": issues,
        }
    except Exception as exc:  # noqa: BLE001 - la integración nunca debe tumbar el diagnóstico.
        return {
            "status": "unavailable",
            "error": str(exc),
            "metrics": {},
            "issues": [],
        }
