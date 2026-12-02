"""Pruebas del servicio complementario de SonarQube Cloud."""

from __future__ import annotations

import asyncio

from fastapi.testclient import TestClient

import app.sonarcloud_service as servicio
from app.config import Configuracion, ConfiguracionSonar, resolver_ejecutable_scanner
from app.main import crear_app
from app.sonarcloud_service import _archivo_limpio, analyze_with_sonarcloud
from qmood_java_analyzer.main import MOTOR_JAVA


def config_pruebas(sonar: ConfiguracionSonar | None = None) -> Configuracion:
    return Configuracion(
        url_base_datos="postgresql://invalida",
        secreto_jwt="secreto-pruebas-1234567890-123456",
        sonar=sonar or ConfiguracionSonar(),
    )


def test_sin_organizacion_devuelve_resultado_controlado() -> None:
    resultado = asyncio.run(
        analyze_with_sonarcloud(".", "demo", ConfiguracionSonar(token="token"))
    )

    assert resultado == {
        "status": "unavailable",
        "error": resultado["error"],
        "metrics": {},
        "issues": [],
    }
    assert "SONAR_ORG" in resultado["error"]


def test_flujo_completo_mapea_metricas_e_issues(monkeypatch) -> None:  # type: ignore[no-untyped-def]
    monkeypatch.setattr(servicio, "_ejecutar_scanner", lambda *_args: None)

    async def esperar(*_args):  # type: ignore[no-untyped-def]
        return None

    async def metricas(*_args):  # type: ignore[no-untyped-def]
        return {
            "complexity": 12,
            "cognitive_complexity": 7,
            "code_smells": 3,
            "sqale_index": 45,
            "sqale_rating": "B",
            "duplicated_lines_density": 1.5,
            "bugs": 1,
            "vulnerabilities": 2,
            "security_hotspots": 1,
            "ncloc": 120,
        }

    async def issues(*_args):  # type: ignore[no-untyped-def]
        return [
            {
                "rule": "java:S100",
                "severity": "MINOR",
                "type": "CODE_SMELL",
                "message": "Renombra el método.",
                "file": "src/Motor.java",
                "line": 7,
            }
        ]

    monkeypatch.setattr(servicio, "_esperar_compute_engine", esperar)
    monkeypatch.setattr(servicio, "_obtener_metricas", metricas)
    monkeypatch.setattr(servicio, "_obtener_issues", issues)

    resultado = asyncio.run(
        analyze_with_sonarcloud(
            ".",
            "entrega 42",
            ConfiguracionSonar(organization="org-demo", token="token"),
        )
    )

    assert resultado["status"] == "ok"
    assert resultado["branch"] == "eval-entrega-42"
    assert resultado["metrics"]["complexity"] == 12
    assert resultado["issues"][0]["line"] == 7


def test_archivo_limpio_quita_project_key() -> None:
    assert _archivo_limpio("evaluador-poo-java:src/Motor.java") == "src/Motor.java"
    assert _archivo_limpio("./src/Motor.java") == "src/Motor.java"


def test_resolver_scanner_acepta_carpeta_bin(tmp_path) -> None:  # type: ignore[no-untyped-def]
    carpeta = tmp_path / "sonar-scanner" / "bin"
    carpeta.mkdir(parents=True)
    ejecutable = carpeta / "sonar-scanner.bat"
    ejecutable.write_text("@echo off\n", encoding="utf-8")

    assert resolver_ejecutable_scanner(str(carpeta)) == str(ejecutable)


def test_endpoint_v1_analyze_incluye_sonar_por_defecto() -> None:
    client = TestClient(crear_app(config_pruebas()))
    response = client.post(
        "/api/v1/analyze",
        files={"archivo": ("Motor.java", MOTOR_JAVA.encode("utf-8"), "text/plain")},
    )

    assert response.status_code == 200
    datos = response.json()
    assert datos["l3"]["dsc"] == 1
    assert datos["sonar"]["status"] == "unavailable"


def test_endpoint_v1_analyze_puede_omitir_sonar() -> None:
    client = TestClient(crear_app(config_pruebas()))
    response = client.post(
        "/api/v1/analyze?include_sonar=false",
        files={"archivo": ("Motor.java", MOTOR_JAVA.encode("utf-8"), "text/plain")},
    )

    assert response.status_code == 200
    assert response.json()["sonar"] is None
