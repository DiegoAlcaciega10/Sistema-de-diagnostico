"""Grupos, estudiantes y entregas Java guardadas con su análisis QMOOD en PostgreSQL."""

from __future__ import annotations

import io
import zipfile

from fastapi.testclient import TestClient

from app.db import AbridorConexiones
from qmood_java_analyzer.main import AUTO_JAVA, MOTOR_JAVA, VEHICULO_JAVA
from tests.conftest import iniciar

GRUPO = {"nrc": "4521", "periodo": "2026-A", "asignatura": "Programación Orientada a Objetos"}


def _docente(cliente: TestClient, crear_cuenta, correo: str = "docente@espe.edu.ec") -> dict[str, str]:  # type: ignore[no-untyped-def]
    crear_cuenta(correo)
    return iniciar(cliente, correo)


def _crear_grupo(cliente: TestClient, cabeceras: dict[str, str], **cambios: str) -> dict[str, object]:
    respuesta = cliente.post("/api/grupos", headers=cabeceras, json={**GRUPO, **cambios})
    assert respuesta.status_code == 201, respuesta.text
    grupo: dict[str, object] = respuesta.json()
    return grupo


def _zip_vehiculos() -> bytes:
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as zf:
        zf.writestr("src/Vehiculo.java", VEHICULO_JAVA)
        zf.writestr("src/Auto.java", AUTO_JAVA)
        zf.writestr("src/Motor.java", MOTOR_JAVA)
    return buf.getvalue()


def test_crud_de_grupos_y_nrc_repetido(cliente: TestClient, crear_cuenta) -> None:  # type: ignore[no-untyped-def]
    docente = _docente(cliente, crear_cuenta)
    grupo = _crear_grupo(cliente, docente)
    assert grupo["total_estudiantes"] == 0 and grupo["docente_nombre"]
    assert cliente.post("/api/grupos", headers=docente, json=GRUPO).status_code == 409
    cambio = cliente.patch(f"/api/grupos/{grupo['id']}", headers=docente, json={"asignatura": "POO II"})
    assert cambio.status_code == 200 and cambio.json()["asignatura"] == "POO II"
    assert [g["id"] for g in cliente.get("/api/grupos", headers=docente).json()] == [grupo["id"]]
    assert cliente.delete(f"/api/grupos/{grupo['id']}", headers=docente).status_code == 204
    assert cliente.get("/api/grupos", headers=docente).json() == []


def test_cada_docente_ve_solo_sus_grupos_y_el_admin_todos(cliente: TestClient, crear_cuenta) -> None:  # type: ignore[no-untyped-def]
    ana = _docente(cliente, crear_cuenta, "ana@espe.edu.ec")
    luis = _docente(cliente, crear_cuenta, "luis@espe.edu.ec")
    grupo = _crear_grupo(cliente, ana)
    _crear_grupo(cliente, luis, nrc="4527")
    assert len(cliente.get("/api/grupos", headers=ana).json()) == 1
    # Luis no puede ver ni modificar el grupo de Ana (404: no se revela que existe).
    assert cliente.get(f"/api/grupos/{grupo['id']}/estudiantes", headers=luis).status_code == 404
    assert cliente.delete(f"/api/grupos/{grupo['id']}", headers=luis).status_code == 404

    crear_cuenta("admin@espe.edu.ec", rol="administrador")
    admin = iniciar(cliente, "admin@espe.edu.ec")
    assert len(cliente.get("/api/grupos", headers=admin).json()) == 2
    assert cliente.get(f"/api/grupos/{grupo['id']}/estudiantes", headers=admin).status_code == 200
    assert cliente.delete(f"/api/grupos/{grupo['id']}", headers=admin).status_code == 403
    assert cliente.post("/api/grupos", headers=admin, json={**GRUPO, "nrc": "9999"}).status_code == 403


def test_subir_entrega_guarda_el_analisis(
    cliente: TestClient, crear_cuenta, abrir_conexion: AbridorConexiones  # type: ignore[no-untyped-def]
) -> None:
    docente = _docente(cliente, crear_cuenta)
    grupo = _crear_grupo(cliente, docente)
    respuesta = cliente.post(
        f"/api/grupos/{grupo['id']}/entregas",
        headers=docente,
        data={"estudiante": "  Camila   Ortega "},
        files={"archivo": ("vehiculos.zip", _zip_vehiculos(), "application/zip")},
    )
    assert respuesta.status_code == 201, respuesta.text
    estudiante = respuesta.json()
    assert estudiante["nombre"] == "Camila Ortega"
    reporte = estudiante["ultimo_analisis"]["reporte"]
    assert reporte["l3"]["dsc"] == 3 and len(reporte["pillars"]) == 4

    # Una segunda entrega del mismo estudiante (sin distinguir mayúsculas) no lo duplica.
    otra = cliente.post(
        f"/api/grupos/{grupo['id']}/entregas",
        headers=docente,
        data={"estudiante": "camila ortega"},
        files={"archivo": ("Motor.java", MOTOR_JAVA.encode(), "text/plain")},
    )
    assert otra.status_code == 201 and otra.json()["id"] == estudiante["id"]
    lista = cliente.get(f"/api/grupos/{grupo['id']}/estudiantes", headers=docente).json()
    assert len(lista) == 1 and lista[0]["ultimo_analisis"]["nombre_archivo"] == "Motor.java"

    entrega_zip = estudiante["ultimo_analisis"]["entrega_id"]
    archivos = cliente.get(f"/api/entregas/{entrega_zip}/archivos", headers=docente).json()
    assert {a["ruta"] for a in archivos} == {"src/Vehiculo.java", "src/Auto.java", "src/Motor.java"}

    conexion = abrir_conexion()
    try:
        filas = conexion.execute(
            "SELECT (SELECT count(*) FROM metrica_l3) AS l3, (SELECT count(*) FROM resultado_pilar) AS pilares,"
            " (SELECT count(*) FROM dimension_pc) AS pc, (SELECT count(*) FROM clase_analizada) AS clases"
        ).fetchone()
    finally:
        conexion.close()
    assert filas == {"l3": 22, "pilares": 8, "pc": 6, "clases": 4}


def test_entregas_rechazadas(cliente: TestClient, crear_cuenta) -> None:  # type: ignore[no-untyped-def]
    docente = _docente(cliente, crear_cuenta)
    grupo = _crear_grupo(cliente, docente)
    url = f"/api/grupos/{grupo['id']}/entregas"
    py = cliente.post(url, headers=docente, data={"estudiante": "Ana"}, files={"archivo": ("a.py", b"x = 1")})
    assert py.status_code == 422
    vacio = cliente.post(url, headers=docente, data={"estudiante": "Ana"}, files={"archivo": ("A.java", b"")})
    assert vacio.status_code == 422
    grande = cliente.post(
        url, headers=docente, data={"estudiante": "Ana"}, files={"archivo": ("A.java", b"/" * (1024 * 1024 + 1))}
    )
    assert grande.status_code == 413
    roto = cliente.post(url, headers=docente, data={"estudiante": "Ana"}, files={"archivo": ("p.zip", b"no zip")})
    assert roto.status_code == 422 and "ZIP" in roto.json()["detail"]
    sin_sesion = cliente.post(url, data={"estudiante": "Ana"}, files={"archivo": ("A.java", MOTOR_JAVA.encode())})
    assert sin_sesion.status_code == 401


def test_docente_con_grupos_no_se_elimina(cliente: TestClient, crear_cuenta) -> None:  # type: ignore[no-untyped-def]
    docente_id = crear_cuenta("docente@espe.edu.ec")
    _crear_grupo(cliente, iniciar(cliente, "docente@espe.edu.ec"))
    crear_cuenta("admin@espe.edu.ec", rol="administrador")
    admin = iniciar(cliente, "admin@espe.edu.ec")
    respuesta = cliente.delete(f"/api/usuarios/{docente_id}", headers=admin)
    assert respuesta.status_code == 409
