"""Configuración del backend, leída de variables de entorno o del archivo ``backend/.env``."""

from __future__ import annotations

import os
import shutil
from dataclasses import dataclass, field
from pathlib import Path

RAIZ_BACKEND = Path(__file__).resolve().parents[1]
LONGITUD_MINIMA_SECRETO = 32


NOMBRES_SCANNER = (
    "sonar-scanner.bat",
    "sonar-scanner.cmd",
    "sonar-scanner.exe",
    "sonar-scanner",
)


def resolver_ejecutable_scanner(nombre: str = "sonar-scanner") -> str:
    """Resuelve ``sonar-scanner`` desde un ejecutable, una carpeta ``bin`` o el PATH.

    En Windows acepta tanto ``C:\\sonar-scanner\\bin`` como
    ``C:\\sonar-scanner\\bin\\sonar-scanner.bat`` o el nombre ``sonar-scanner``.
    """
    nombre = (nombre or "sonar-scanner").strip()
    ruta = Path(nombre).expanduser()

    if ruta.is_file():
        return str(ruta)

    candidatos: list[Path] = []
    if ruta.is_dir():
        candidatos.extend(ruta / candidato for candidato in NOMBRES_SCANNER)
    elif ruta.is_absolute() or len(ruta.parts) > 1:
        if ruta.suffix:
            candidatos.append(ruta)
        else:
            candidatos.extend(Path(f"{ruta}{sufijo}") for sufijo in (".bat", ".cmd", ".exe"))
            candidatos.append(ruta)
    else:
        nombres = [nombre]
        if os.name == "nt" and not nombre.lower().endswith((".bat", ".cmd", ".exe")):
            nombres.extend(f"{nombre}{sufijo}" for sufijo in (".bat", ".cmd", ".exe"))
        for candidato in nombres:
            encontrado = shutil.which(candidato)
            if encontrado:
                return encontrado
        return nombre

    for candidato in candidatos:
        if candidato.is_file():
            return str(candidato)
        encontrado = shutil.which(str(candidato))
        if encontrado:
            return encontrado
    return nombre


class ErrorConfiguracion(RuntimeError):
    """Falta una variable obligatoria o tiene un valor no válido."""


def cargar_archivo_env(ruta: Path = RAIZ_BACKEND / ".env") -> None:
    """Carga líneas ``CLAVE=valor`` de ``.env`` sin sobrescribir variables ya definidas."""
    if not ruta.is_file():
        return
    for linea in ruta.read_text(encoding="utf-8").splitlines():
        linea = linea.strip()
        if not linea or linea.startswith("#") or "=" not in linea:
            continue
        clave, valor = (parte.strip() for parte in linea.split("=", 1))
        if len(valor) >= 2 and valor[0] == valor[-1] and valor[0] in "\"'":
            valor = valor[1:-1]
        os.environ.setdefault(clave, valor)


@dataclass(frozen=True)
class ConfiguracionSonar:
    """Parámetros de integración con SonarQube Cloud."""

    url: str = "https://sonarcloud.io"
    token: str = ""
    organization: str = ""
    project_key: str = "evaluador-poo-java"
    scanner_bin: str = "sonar-scanner"

    @classmethod
    def desde_entorno(cls) -> ConfiguracionSonar:
        url = os.environ.get("SONARCLOUD_URL", "https://sonarcloud.io").strip()
        url = url or "https://sonarcloud.io"
        token = os.environ.get("SONAR_TOKEN", "").strip()
        organization = os.environ.get("SONAR_ORG", "").strip()
        project_key = os.environ.get("SONAR_PROJECT_KEY", "evaluador-poo-java").strip()
        scanner = os.environ.get("SONAR_SCANNER_BIN", "sonar-scanner").strip() or "sonar-scanner"
        return cls(
            url=url.rstrip("/"),
            token=token,
            organization=organization,
            project_key=project_key or "evaluador-poo-java",
            scanner_bin=resolver_ejecutable_scanner(scanner),
        )


@dataclass(frozen=True)
class ConfiguracionGemini:
    """Parámetros de integración con Google Gemini para sugerencias pedagógicas."""

    api_key: str = ""
    model: str = "gemini-3.5-flash-lite"
    timeout_segundos: float = 30.0

    @classmethod
    def desde_entorno(cls) -> ConfiguracionGemini:
        api_key = os.environ.get("GEMINI_API_KEY", "").strip()
        model = os.environ.get("GEMINI_MODEL", "gemini-3.5-flash-lite").strip() or "gemini-3.5-flash-lite"
        return cls(api_key=api_key, model=model)


@dataclass(frozen=True)
class Configuracion:
    url_base_datos: str
    secreto_jwt: str
    minutos_validez_token: int = 480
    origenes_cors: tuple[str, ...] = ("http://localhost:5173",)
    sonar: ConfiguracionSonar = field(default_factory=ConfiguracionSonar)
    gemini: ConfiguracionGemini = field(default_factory=ConfiguracionGemini)

    @classmethod
    def desde_entorno(cls) -> Configuracion:
        url = os.environ.get("DATABASE_URL", "").strip()
        if not url:
            raise ErrorConfiguracion("Falta DATABASE_URL")
        secreto = os.environ.get("JWT_SECRETO", "")
        if len(secreto) < LONGITUD_MINIMA_SECRETO:
            raise ErrorConfiguracion(
                f"JWT_SECRETO debe tener al menos {LONGITUD_MINIMA_SECRETO} caracteres"
            )
        minutos = os.environ.get("JWT_MINUTOS_VALIDEZ", "480").strip()
        if not minutos.isdigit() or int(minutos) <= 0:
            raise ErrorConfiguracion("JWT_MINUTOS_VALIDEZ debe ser un entero positivo")
        origenes = tuple(
            origen.strip()
            for origen in os.environ.get("ORIGENES_CORS", "http://localhost:5173").split(",")
            if origen.strip()
        )
        return cls(
            url_base_datos=url,
            secreto_jwt=secreto,
            minutos_validez_token=int(minutos),
            origenes_cors=origenes,
            sonar=ConfiguracionSonar.desde_entorno(),
            gemini=ConfiguracionGemini.desde_entorno(),
        )
