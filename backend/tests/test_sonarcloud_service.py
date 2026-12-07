"""Pruebas del servicio complementario de SonarQube Cloud."""

from __future__ import annotations

import asyncio

from pathlib import Path

from fastapi.testclient import TestClient

import app.sonarcloud_service as servicio
from app.config import Configuracion, ConfiguracionSonar, resolver_ejecutable_scanner
from app.sonarcloud_service import _archivo_limpio, analyze_with_sonarcloud
from qmood_java_analyzer.main import MOTOR_JAVA
from tests.conftest import iniciar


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


def test_token_no_va_en_la_linea_de_comandos(monkeypatch, tmp_path) -> None:  # type: ignore[no-untyped-def]
    llamadas = {}

    class Resultado:
        returncode = 0
        stdout = ""
        stderr = ""

    def ejecutar(comando, **kwargs):  # type: ignore[no-untyped-def]
        llamadas["comando"] = comando
        llamadas["env"] = kwargs.get("env") or {}
        return Resultado()

    escaner = tmp_path / "sonar-scanner"
    escaner.write_text("", encoding="utf-8")
    monkeypatch.setattr(servicio.subprocess, "run", ejecutar)
    config = ConfiguracionSonar(token="token-secreto", organization="org", scanner_bin=str(escaner))
    servicio._ejecutar_scanner(config, str(tmp_path), "eval-1")
    assert not any("token-secreto" in parte for parte in llamadas["comando"])
    assert llamadas["env"]["SONAR_TOKEN"] == "token-secreto"


def _sonar_simulado(estado: str = "ok"):  # type: ignore[no-untyped-def]
    async def analizar(project_dir: str, eval_id: str, config=None):  # type: ignore[no-untyped-def]
        archivos = sorted(p.name for p in Path(project_dir).rglob("*.java"))
        return {
            "status": estado,
            "branch": f"eval-{eval_id}",
            "error": None if estado == "ok" else "Falta SONAR_ORG",
            "metrics": {"code_smells": 2, "bugs": 0, "cognitive_complexity": 3} if estado == "ok" else {},
            "issues": [
                {"rule": "java:S106", "severity": "MAJOR", "type": "CODE_SMELL", "message": "x", "file": a, "line": 3}
                for a in archivos
            ] if estado == "ok" else [],
        }

    return analizar


def test_analizar_con_sonar_requiere_sesion_y_se_puede_omitir(
    cliente: TestClient, crear_cuenta, monkeypatch  # type: ignore[no-untyped-def]
) -> None:
    monkeypatch.setattr(servicio, "analyze_with_sonarcloud", _sonar_simulado())
    archivo = {"archivo": ("Motor.java", MOTOR_JAVA.encode("utf-8"), "text/plain")}
    assert cliente.post("/api/analizar?include_sonar=true", files=archivo).status_code == 401

    crear_cuenta("docente@espe.edu.ec")
    cabeceras = iniciar(cliente, "docente@espe.edu.ec")
    con_sonar = cliente.post("/api/analizar?include_sonar=true", headers=cabeceras, files=archivo).json()
    assert con_sonar["sonar"]["status"] == "ok"
    assert con_sonar["sonar"]["issues"][0]["file"] == "Motor.java"
    sin_sonar = cliente.post("/api/analizar", headers=cabeceras, files=archivo).json()
    assert sin_sonar["sonar"] is None


def test_entrega_guarda_resultado_de_sonar(
    cliente: TestClient, crear_cuenta, abrir_conexion, monkeypatch  # type: ignore[no-untyped-def]
) -> None:
    monkeypatch.setattr(servicio, "analyze_with_sonarcloud", _sonar_simulado())
    crear_cuenta("docente@espe.edu.ec")
    cabeceras = iniciar(cliente, "docente@espe.edu.ec")
    grupo = cliente.post(
        "/api/grupos", headers=cabeceras, json={"nrc": "4521", "periodo": "2026-A", "asignatura": "POO"}
    ).json()
    respuesta = cliente.post(
        f"/api/grupos/{grupo['id']}/entregas?include_sonar=true",
        headers=cabeceras,
        data={"estudiante": "Ana Pérez"},
        files={"archivo": ("Motor.java", MOTOR_JAVA.encode("utf-8"), "text/plain")},
    )
    assert respuesta.status_code == 201, respuesta.text
    assert respuesta.json()["ultimo_analisis"]["reporte"]["sonar"]["status"] == "ok"
    conexion = abrir_conexion()
    try:
        fila = conexion.execute(
            "SELECT r.estado, r.olores_codigo, (SELECT count(*) FROM sonar_issue) AS issues FROM sonar_resultado r"
        ).fetchone()
    finally:
        conexion.close()
    assert fila == {"estado": "ok", "olores_codigo": 2, "issues": 1}


def test_sonar_no_disponible_no_impide_guardar(
    cliente: TestClient, crear_cuenta, monkeypatch  # type: ignore[no-untyped-def]
) -> None:
    monkeypatch.setattr(servicio, "analyze_with_sonarcloud", _sonar_simulado("unavailable"))
    crear_cuenta("docente@espe.edu.ec")
    cabeceras = iniciar(cliente, "docente@espe.edu.ec")
    grupo = cliente.post(
        "/api/grupos", headers=cabeceras, json={"nrc": "4522", "periodo": "2026-A", "asignatura": "POO"}
    ).json()
    respuesta = cliente.post(
        f"/api/grupos/{grupo['id']}/entregas?include_sonar=true",
        headers=cabeceras,
        data={"estudiante": "Luis Mora"},
        files={"archivo": ("Motor.java", MOTOR_JAVA.encode("utf-8"), "text/plain")},
    )
    assert respuesta.status_code == 201
    sonar = respuesta.json()["ultimo_analisis"]["reporte"]["sonar"]
    assert sonar["status"] == "unavailable" and "SONAR_ORG" in sonar["error"]
