"""Pruebas unitarias para el analizador QMOOD Java y el endpoint /api/analizar."""

from __future__ import annotations

import io
import zipfile

import pytest
from fastapi.testclient import TestClient

from qmood_java_analyzer import ArchivoRechazado, JavaParser, QmoodEngine
from qmood_java_analyzer.java_parser import MAX_BYTES_POR_ARCHIVO, ParseBundle, SymbolEntry
from qmood_java_analyzer.main import AUTO_JAVA, MOTOR_JAVA, VEHICULO_JAVA
from qmood_java_analyzer.schemas import ClassExtraction, ClassMetrics
from tests.conftest import iniciar


def test_vehiculos_metricas_exactas() -> None:
    parser = JavaParser()
    bundle = parser.parse_in_memory(
        [
            ("Vehiculo.java", VEHICULO_JAVA),
            ("Auto.java", AUTO_JAVA),
            ("Motor.java", MOTOR_JAVA),
        ],
        source_name="vehiculos",
    )
    report = QmoodEngine().compute(bundle)

    by_name = {c.name: c for c in report.classes}
    assert set(by_name.keys()) == {"Vehiculo", "Auto", "Motor"}

    # Vehiculo: 2 campos no-constantes (marca protected, anio private), ignora RUEDAS_MINIMAS (static final)
    assert by_name["Vehiculo"].metrics.dam == 1.0
    assert by_name["Vehiculo"].metrics.nom == 3  # encender, getMarca, getAnio (excluye constructor y toString)
    assert by_name["Vehiculo"].metrics.cis == 2  # encender, getMarca
    assert by_name["Vehiculo"].metrics.nop == 1  # encender abstract

    # Auto: extends Vehiculo y referencia Motor -> DCC=2; MOA=2, MFA=2/(2+2)=0.5, NOP=1.
    assert by_name["Auto"].metrics.dcc == 2
    assert by_name["Auto"].metrics.moa == 2
    assert by_name["Auto"].metrics.mfa == 0.5
    assert by_name["Auto"].metrics.nop == 1

    # Proyecto
    assert report.l3.dsc == 3
    assert report.l3.noh == 1
    assert report.l3.ana == 0.3333


def test_antipatrones_anemic_y_instanceof_y_cam() -> None:
    codigo = """
    public class Registro {
        private String nombre;
        private int edad;

        public String getNombre() { return nombre; }
        public void setNombre(String n) { this.nombre = n; }
        public int getEdad() { return edad; }
        public void setEdad(int e) { this.edad = e; }
    }
    """
    inspector = """
    public class Inspector {
        public void revisar(Object o, String tag) {
            if (o instanceof Registro) {
                System.out.println(tag);
            }
        }
    }
    """
    parser = JavaParser()
    bundle = parser.parse_in_memory(
        [("Registro.java", codigo), ("Inspector.java", inspector)],
        source_name="antipatrones",
    )
    report = QmoodEngine().compute(bundle)
    by_name = {c.name: c for c in report.classes}

    assert by_name["Registro"].is_anemic is True
    # CAM de Registro: 4 métodos (0, 1, 0, 1 params), T=2 (String, int) -> 2 / (4 * 2) = 0.25
    assert by_name["Registro"].metrics.cam == 0.25
    assert by_name["Inspector"].uses_instanceof is True

    alert_ids = {a.id for a in report.alerts}
    assert "anemic-classes" in alert_ids
    assert "instanceof-dispatch" in alert_ids


def test_herencia_cuenta_en_dcc_mfa_y_no_vuelve_anemicos_a_contratos() -> None:
    codigo = """
    interface Pago { void procesar(); }
    abstract class PagoBase implements Pago { public String getId() { return "id"; } }
    class PagoTarjeta extends PagoBase { public void procesar() { } }
    """
    report = QmoodEngine().compute(
        JavaParser().parse_in_memory([("Pagos.java", codigo)], source_name="pagos")
    )
    by_name = {clase.name: clase for clase in report.classes}

    assert by_name["PagoBase"].metrics.dcc == 1  # implements Pago
    assert by_name["PagoTarjeta"].metrics.dcc == 1  # extends PagoBase
    assert by_name["PagoTarjeta"].metrics.mfa == 0.5  # getId heredado / (procesar + getId)
    assert by_name["Pago"].is_anemic is False
    assert by_name["PagoBase"].is_anemic is False


def test_referencia_plataforma_pagos_ecuaciones_oficiales() -> None:
    """Valida el caso de referencia sin depender de una base de datos ni del compilador Java."""
    metrics = [
        ClassMetrics(dam=0, dcc=0, cam=0.5, moa=0, mfa=0, nop=2, cis=2, nom=2),
        ClassMetrics(dam=1, dcc=1, cam=0.3333, moa=0, mfa=0.25, nop=1, cis=2, nom=3),
        ClassMetrics(dam=1, dcc=1, cam=0.5, moa=0, mfa=0.6, nop=1, cis=2, nom=2),
        ClassMetrics(dam=1, dcc=1, cam=0.5, moa=0, mfa=0.6, nop=1, cis=2, nom=2),
        ClassMetrics(dam=1, dcc=2, cam=0.5, moa=2, mfa=0, nop=0, cis=2, nom=2),
    ]
    names = ["MetodoPago", "PagoBase", "PagoTarjeta", "PagoTransferencia", "PlataformaPagos"]
    classes = [
        ClassExtraction(name=name, file_path="PlataformaPagos.java", metrics=metric)
        for name, metric in zip(names, metrics)
    ]
    symbols = {
        "MetodoPago": SymbolEntry("MetodoPago", "interface", "PlataformaPagos.java"),
        "PagoBase": SymbolEntry(
            "PagoBase", "abstract_class", "PlataformaPagos.java", super_interfaces=["MetodoPago"]
        ),
        "PagoTarjeta": SymbolEntry("PagoTarjeta", "class", "PlataformaPagos.java", superclass="PagoBase"),
        "PagoTransferencia": SymbolEntry(
            "PagoTransferencia", "class", "PlataformaPagos.java", superclass="PagoBase"
        ),
        "PlataformaPagos": SymbolEntry("PlataformaPagos", "class", "PlataformaPagos.java"),
    }
    report = QmoodEngine().compute(ParseBundle("PlataformaPagos.java", 1, [], classes, symbols))

    assert report.l3.model_dump() == {
        "dsc": 5, "dam": 0.8, "dcc": 1.0, "cam": 0.4667, "moa": 0.4,
        "mfa": 0.29, "nop": 1.0, "cis": 2.0, "nom": 2.2, "noh": 1, "ana": 1.0,
    }
    assert round(report.indices.oqi, 2) == 4.44
    assert round(report.indices.tdpi, 2) == 4.29
    assert [pillar.score for pillar in report.pillars] == [3.58, 8.0, 2.28, 1.25]
    assert [dimension.score for dimension in report.ct_dimensions] == [4.12, 4.47, 1.94]
    assert report.alerts == []


def test_zip_ignora_directorios_y_tests_y_soporta_latin1() -> None:
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as zf:
        zf.writestr("src/Main.java", "public class Main { private int x; }".encode("latin-1"))
        zf.writestr("src/MainTest.java", "public class MainTest { }")
        zf.writestr("target/Main.java", "public class TargetIgnored { }")
        zf.writestr("build/Main.java", "public class BuildIgnored { }")
        zf.writestr("bin/Main.java", "public class BinIgnored { }")
        zf.writestr(".git/Main.java", "public class GitIgnored { }")

    parser = JavaParser()
    bundle = parser.parse_zip_bytes(buf.getvalue(), source_name="proyecto.zip")
    assert [c.name for c in bundle.classes] == ["Main"]


def test_zip_rechaza_archivos_demasiado_grandes() -> None:
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as zf:
        # 2 MB de espacios se comprimen a unos pocos KB: es el patrón de una «bomba ZIP».
        zf.writestr("src/Grande.java", " " * (MAX_BYTES_POR_ARCHIVO + 10))
    with pytest.raises(ArchivoRechazado):
        JavaParser().parse_zip_bytes(buf.getvalue())


def test_zip_invalido() -> None:
    with pytest.raises(ArchivoRechazado):
        JavaParser().parse_zip_bytes(b"esto no es un zip")


def test_endpoint_analizar_requiere_sesion(cliente: TestClient, crear_cuenta) -> None:  # type: ignore[no-untyped-def]
    archivo = {"archivo": ("Motor.java", MOTOR_JAVA.encode("utf-8"), "text/plain")}
    assert cliente.post("/api/analizar", files=archivo).status_code == 401

    crear_cuenta("docente@espe.edu.ec")
    cabeceras = iniciar(cliente, "docente@espe.edu.ec")
    response = cliente.post("/api/analizar", headers=cabeceras, files=archivo)
    assert response.status_code == 200, response.text
    data = response.json()
    assert data["l3"]["dsc"] == 1
    assert data["classes"][0]["name"] == "Motor"
