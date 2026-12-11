"""Prompts de IA editables por el administrador y guardado de la consulta a Gemini (migración 005)."""

from __future__ import annotations

from collections.abc import Iterator
from typing import Any

import pytest
from fastapi.testclient import TestClient

from app.config import Configuracion, ConfiguracionGemini
from app.db import AbridorConexiones
from app.main import crear_app
from app.servicios import gemini_service
from qmood_java_analyzer.main import AUTO_JAVA
from tests.conftest import SECRETO_PRUEBAS, URL_PRUEBAS, iniciar

NUEVAS_INSTRUCCIONES = (
    "Eres un tutor de POO en Java. Redacta una sugerencia breve por pilar, en español sencillo y sin siglas."
)


def test_admin_gestiona_versiones_de_prompts(cliente: TestClient, crear_cuenta) -> None:  # type: ignore[no-untyped-def]
    crear_cuenta("admin@espe.edu.ec", rol="administrador")
    crear_cuenta("docente@espe.edu.ec")
    admin = iniciar(cliente, "admin@espe.edu.ec")
    docente = iniciar(cliente, "docente@espe.edu.ec")

    assert cliente.get("/api/prompts-ia", headers=docente).status_code == 403
    prompts = cliente.get("/api/prompts-ia", headers=admin).json()
    assert [p["clave"] for p in prompts] == ["pilares_poo", "pensamiento_computacional"]
    pilares = prompts[0]
    assert pilares["activa"]["version"] == 1 and len(pilares["versiones"]) == 1
    assert '"suggestions"' in pilares["formato_respuesta"]

    nueva = cliente.post(
        "/api/prompts-ia/pilares_poo/versiones",
        headers=admin,
        json={"instrucciones": NUEVAS_INSTRUCCIONES, "nota": "Lenguaje más simple"},
    )
    assert nueva.status_code == 201, nueva.text
    cuerpo = nueva.json()
    assert cuerpo["activa"]["version"] == 2 and cuerpo["activa"]["nota"] == "Lenguaje más simple"
    assert cuerpo["activa"]["creado_por"] == "Usuario de prueba"
    assert [v["activo"] for v in cuerpo["versiones"]] == [True, False]

    repetida = cliente.post(
        "/api/prompts-ia/pilares_poo/versiones", headers=admin, json={"instrucciones": NUEVAS_INSTRUCCIONES}
    )
    assert repetida.status_code == 409
    corta = cliente.post("/api/prompts-ia/pilares_poo/versiones", headers=admin, json={"instrucciones": "corto"})
    assert corta.status_code == 422
    assert cliente.post("/api/prompts-ia/otro/versiones", headers=admin, json={"instrucciones": NUEVAS_INSTRUCCIONES}).status_code == 404
    assert cliente.post(
        "/api/prompts-ia/pilares_poo/versiones", headers=docente, json={"instrucciones": NUEVAS_INSTRUCCIONES}
    ).status_code == 403

    version_1 = cuerpo["versiones"][1]["id"]
    restaurada = cliente.post(f"/api/prompts-ia/pilares_poo/versiones/{version_1}/activar", headers=admin)
    assert restaurada.status_code == 200 and restaurada.json()["activa"]["version"] == 1
    otra_clave = cliente.post(f"/api/prompts-ia/pensamiento_computacional/versiones/{version_1}/activar", headers=admin)
    assert otra_clave.status_code == 404


@pytest.fixture
def cliente_con_gemini(cliente: TestClient, abrir_conexion: AbridorConexiones) -> Iterator[TestClient]:
    """Igual que ``cliente`` (base limpia) pero con una clave de Gemini configurada."""
    config = Configuracion(
        url_base_datos=URL_PRUEBAS,
        secreto_jwt=SECRETO_PRUEBAS,
        gemini=ConfiguracionGemini(api_key="clave-falsa-pruebas"),
    )
    with TestClient(crear_app(config, abrir_conexion)) as cliente_http:
        yield cliente_http


def test_entrega_guarda_prompt_exacto_sugerencias_y_ambos_pensamientos(
    cliente_con_gemini: TestClient, crear_cuenta, abrir_conexion: AbridorConexiones, monkeypatch: Any  # type: ignore[no-untyped-def]
) -> None:
    enviados: list[str] = []

    async def gemini_falso(_client: Any, _config: Any, texto: str) -> tuple[dict[str, Any], str]:
        enviados.append(texto)
        if '"suggestions"' in texto:
            return {"suggestions": [
                {"id": "ia-abstraction", "pillar": "Abstracción", "title": "Definir contratos", "detail": "Use una interfaz.", "evidence_ref": "Auto"},
                {"pillar": "Encapsulación", "title": "", "detail": "Sin título: se descarta."},
            ]}, "gemini-prueba"
        return {"ct_dimensions": [
            {"id": "decomposition", "level": "Satisfactorio", "evidence": "Divide bien.", "reference": "Siga así."},
            {"id": "otra-cosa", "name": "Abstracción PC", "level": "Excelente", "evidence": "Nombre reconocido."},
        ]}, "gemini-prueba"

    monkeypatch.setattr(gemini_service, "_llamar_gemini_json", gemini_falso)

    crear_cuenta("admin@espe.edu.ec", rol="administrador")
    crear_cuenta("docente@espe.edu.ec")
    admin = iniciar(cliente_con_gemini, "admin@espe.edu.ec")
    docente = iniciar(cliente_con_gemini, "docente@espe.edu.ec")
    cambio = cliente_con_gemini.post(
        "/api/prompts-ia/pilares_poo/versiones", headers=admin, json={"instrucciones": NUEVAS_INSTRUCCIONES}
    )
    assert cambio.status_code == 201
    grupo = cliente_con_gemini.post(
        "/api/grupos", headers=docente, json={"nrc": "4521", "periodo": "2026-A", "asignatura": "POO"}
    ).json()

    respuesta = cliente_con_gemini.post(
        f"/api/grupos/{grupo['id']}/entregas",
        headers=docente,
        data={"estudiante": "Camila Ortega"},
        files={"archivo": ("Auto.java", AUTO_JAVA.encode(), "text/plain")},
    )
    assert respuesta.status_code == 201, respuesta.text
    reporte = respuesta.json()["ultimo_analisis"]["reporte"]
    # El motor conserva su pensamiento computacional; el de la IA queda aparte.
    assert all(d["score"] is not None for d in reporte["ct_dimensions"])
    assert [d["id"] for d in reporte["ai_feedback"]["ct_dimensions"]] == ["decomposition", "ct_abstraction"]
    assert "registro" not in reporte["ai_feedback"] and "prompt_pilares_texto" not in reporte["ai_feedback"]
    assert reporte["ai_feedback"]["prompt_version"].endswith("pilares v2 · pc v1")

    analisis_id = respuesta.json()["ultimo_analisis"]["id"]
    conexion = abrir_conexion()
    try:
        retro = conexion.execute(
            "SELECT r.estado, r.modelo, r.prompt_pilares_texto, r.prompt_pc_texto, r.respuesta_pilares,"
            " p.version AS version_pilares FROM retroalimentacion_ia r"
            " JOIN prompt_ia p ON p.id = r.prompt_pilares_id WHERE r.analisis_id = %s",
            [analisis_id],
        ).fetchone()
        sugerencias = conexion.execute(
            "SELECT orden, pilar, titulo FROM sugerencia_ia WHERE analisis_id = %s ORDER BY orden", [analisis_id]
        ).fetchall()
        pc = conexion.execute(
            "SELECT origen, dimension, puntaje IS NULL AS sin_puntaje, nivel FROM dimension_pc"
            " WHERE analisis_id = %s ORDER BY origen, dimension",
            [analisis_id],
        ).fetchall()
    finally:
        conexion.close()

    assert retro is not None and retro["estado"] == "ok" and retro["modelo"] == "gemini-prueba"
    assert retro["version_pilares"] == 2
    assert retro["prompt_pilares_texto"] == enviados[0] or retro["prompt_pilares_texto"] == enviados[1]
    assert retro["prompt_pilares_texto"].startswith(NUEVAS_INSTRUCCIONES)
    assert '"ct_dimensions"' in retro["prompt_pc_texto"]
    assert retro["respuesta_pilares"]["suggestions"][0]["title"] == "Definir contratos"
    assert sugerencias == [{"orden": 1, "pilar": "Abstracción", "titulo": "Definir contratos"}]
    assert [(f["origen"], f["sin_puntaje"]) for f in pc] == [("ia", True)] * 2 + [("motor", False)] * 3
    assert {f["nivel"] for f in pc if f["origen"] == "ia"} == {"Satisfactorio", "En desarrollo"}


def test_gemini_no_disponible_tambien_se_guarda(
    cliente_con_gemini: TestClient, crear_cuenta, abrir_conexion: AbridorConexiones, monkeypatch: Any  # type: ignore[no-untyped-def]
) -> None:
    async def gemini_caido(*_args: Any) -> tuple[dict[str, Any], str]:
        raise RuntimeError("Servidores saturados")

    monkeypatch.setattr(gemini_service, "_llamar_gemini_json", gemini_caido)
    crear_cuenta("docente@espe.edu.ec")
    docente = iniciar(cliente_con_gemini, "docente@espe.edu.ec")
    grupo = cliente_con_gemini.post(
        "/api/grupos", headers=docente, json={"nrc": "4521", "periodo": "2026-A", "asignatura": "POO"}
    ).json()
    respuesta = cliente_con_gemini.post(
        f"/api/grupos/{grupo['id']}/entregas",
        headers=docente,
        data={"estudiante": "Luis Pérez"},
        files={"archivo": ("Auto.java", AUTO_JAVA.encode(), "text/plain")},
    )
    assert respuesta.status_code == 201, respuesta.text
    assert respuesta.json()["ultimo_analisis"]["reporte"]["ai_feedback"]["status"] == "unavailable"
    conexion = abrir_conexion()
    try:
        fila = conexion.execute(
            "SELECT estado, error, prompt_pilares_texto IS NOT NULL AS con_texto,"
            " (SELECT count(*) FROM dimension_pc WHERE origen = 'ia') AS pc_ia FROM retroalimentacion_ia"
        ).fetchone()
    finally:
        conexion.close()
    assert fila == {"estado": "unavailable", "error": "Servidores saturados", "con_texto": True, "pc_ia": 0}


def test_normalizar_ct_reconoce_ids_y_descarta_repetidos() -> None:
    dims = gemini_service._normalizar_ct(
        [
            {"id": "generalization", "level": "Deficiente"},
            {"name": "descomposición", "level": "Satisfactorio"},
            {"id": "generalization", "level": "Satisfactorio"},
            "texto suelto",
        ]
    )
    assert [(d["id"], d["level"], d["score"]) for d in dims] == [
        ("decomposition", "Satisfactorio", None),
        ("generalization", "Deficiente", None),
    ]


def test_prompt_del_sistema_por_defecto_y_boton(cliente: TestClient, crear_cuenta, abrir_conexion: AbridorConexiones) -> None:  # type: ignore[no-untyped-def]
    from app.servicios import prompts_ia

    crear_cuenta("admin@espe.edu.ec", rol="administrador")
    admin = iniciar(cliente, "admin@espe.edu.ec")
    # Simula una base que guardó un texto anterior del sistema (antes de actualizar el código).
    conexion = abrir_conexion()
    try:
        conexion.execute(
            "INSERT INTO prompt_ia (clave, version, instrucciones, nota, activo) VALUES "
            "('pilares_poo', 1, 'Texto anterior del sistema para pilares de la POO.', 'Versión inicial del sistema', true)"
        )
    finally:
        conexion.close()

    pilares = cliente.get("/api/prompts-ia", headers=admin).json()[0]
    # El texto nuevo del código se aplica solo, una vez, porque nadie había editado el prompt.
    assert pilares["activa"]["version"] == 2 and pilares["activa"]["nota"] == prompts_ia.NOTA_ACTUALIZACION
    assert pilares["usa_texto_sistema"] is True and pilares["activa"]["creado_por"] is None

    # El administrador edita: su versión se respeta aunque se vuelva a consultar.
    cliente.post("/api/prompts-ia/pilares_poo/versiones", headers=admin, json={"instrucciones": NUEVAS_INSTRUCCIONES})
    pilares = cliente.get("/api/prompts-ia", headers=admin).json()[0]
    assert pilares["activa"]["version"] == 3 and pilares["usa_texto_sistema"] is False

    # Botón «Usar prompt del sistema»: reactiva la versión del sistema existente (no crea otra).
    sistema = cliente.post("/api/prompts-ia/pilares_poo/sistema", headers=admin)
    assert sistema.status_code == 200, sistema.text
    assert sistema.json()["activa"]["version"] == 2 and sistema.json()["usa_texto_sistema"] is True
    assert len(sistema.json()["versiones"]) == 3
    # Si vuelve a una versión anterior del sistema desde el historial, no se le reemplaza.
    v1 = next(v["id"] for v in sistema.json()["versiones"] if v["version"] == 1)
    cliente.post(f"/api/prompts-ia/pilares_poo/versiones/{v1}/activar", headers=admin)
    assert cliente.get("/api/prompts-ia", headers=admin).json()[0]["activa"]["version"] == 1
    assert cliente.post("/api/prompts-ia/otro/sistema", headers=admin).status_code == 404
