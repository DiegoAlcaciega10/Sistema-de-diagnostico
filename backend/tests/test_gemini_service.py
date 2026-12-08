"""Pruebas unitarias para el servicio de sugerencias con Google Gemini."""

from __future__ import annotations

import json
from typing import Any

import httpx

from app.config import ConfiguracionGemini
from app.servicios import gemini_service


def _reporte_ejemplo() -> dict[str, Any]:
    return {
        "source_name": "Vehiculos.zip",
        "l3": {"dsc": 3, "dam": 1.0, "dcc": 0.33, "cam": 0.0, "moa": 0.67, "mfa": 0.17, "nop": 0.67, "cis": 2.0, "nom": 2.33, "noh": 1, "ana": 0.33},
        "l1": {"reutilizacion": 2.4, "flexibilidad": 0.8, "comprensibilidad": -1.8, "funcionalidad": 1.5, "extensibilidad": 0.4, "efectividad": 0.5},
        "pillars": [
            {"id": "abstraction", "name": "Abstracción", "score": 3.5, "level": "Deficiente"},
            {"id": "encapsulation", "name": "Encapsulación", "score": 7.8, "level": "Satisfactorio"},
            {"id": "inheritance", "name": "Herencia", "score": 5.2, "level": "En desarrollo"},
            {"id": "polymorphism", "name": "Polimorfismo", "score": 4.8, "level": "En desarrollo"},
        ],
        "alerts": [
            {"id": "anemic-classes", "title": "Encapsulación superficial", "detail": "Solo getters/setters", "affected_classes": ["Motor"]},
        ],
        "classes": [
            {"name": "Vehiculo", "kind": "abstract_class", "superclass": None, "super_interfaces": [], "is_anemic": False, "uses_instanceof": False},
            {"name": "Auto", "kind": "class", "superclass": "Vehiculo", "super_interfaces": [], "is_anemic": False, "uses_instanceof": False},
        ],
        "ct_dimensions": [
            {"id": "decomposition", "name": "Descomposición", "score": 4.0, "level": "En desarrollo", "evidence": "", "reference": ""},
            {"id": "ct_abstraction", "name": "Abstracción PC", "score": 5.0, "level": "En desarrollo", "evidence": "", "reference": ""},
            {"id": "generalization", "name": "Reformulación / Generalización", "score": 3.0, "level": "Deficiente", "evidence": "", "reference": ""},
        ],
    }


def test_payload_pensamiento_computacional_no_incluye_metricas_numericas() -> None:
    payload = gemini_service._construir_payload_pc_sin_metricas(_reporte_ejemplo())
    serializado = json.dumps(payload, ensure_ascii=False)

    assert "niveles_pilares_poo" in payload
    assert payload["niveles_pilares_poo"]["Encapsulación"] == "Satisfactorio"
    assert "l3" not in payload
    assert "l1" not in payload
    assert "score" not in serializado
    assert "2.33" not in serializado
    assert "0.67" not in serializado


def test_gemini_sin_api_key_devuelve_unavailable() -> None:
    res = gemini_service.generar_feedback_ia(_reporte_ejemplo(), ConfiguracionGemini(api_key=""))
    assert res["status"] == "unavailable"
    assert res["suggestions"] == []


def test_gemini_genera_sugerencias_y_ct_con_mock(monkeypatch: Any) -> None:
    respuestas = [
        {
            "candidates": [
                {
                    "content": {
                        "parts": [
                            {
                                "text": json.dumps(
                                    {
                                        "suggestions": [
                                            {
                                                "id": "ia-abstraction",
                                                "pillar": "Abstracción",
                                                "title": "Separar responsabilidades en Vehiculo",
                                                "detail": "Define métodos de comportamiento real en Vehiculo.",
                                                "evidence_ref": "Vehiculo, Auto",
                                            }
                                        ]
                                    }
                                )
                            }
                        ]
                    }
                }
            ]
        },
        {
            "candidates": [
                {
                    "content": {
                        "parts": [
                            {
                                "text": json.dumps(
                                    {
                                        "ct_dimensions": [
                                            {
                                                "id": "decomposition",
                                                "name": "Descomposición",
                                                "level": "En desarrollo",
                                                "evidence": "Divide el problema en Vehiculo y Auto.",
                                                "reference": "Separar responsabilidades adicionales.",
                                            }
                                        ]
                                    }
                                )
                            }
                        ]
                    }
                }
            ]
        },
    ]
    indice = {"i": 0}

    class FakeClient:
        def __init__(self, *args: Any, **kwargs: Any) -> None:
            pass

        async def __aenter__(self) -> FakeClient:
            return self

        async def __aexit__(self, *args: Any) -> None:
            return None

        async def post(self, *args: Any, **kwargs: Any) -> httpx.Response:
            payload = respuestas[indice["i"]]
            indice["i"] += 1
            return httpx.Response(200, json=payload)

    monkeypatch.setattr(gemini_service.httpx, "AsyncClient", FakeClient)

    res = gemini_service.generar_feedback_ia(
        _reporte_ejemplo(),
        ConfiguracionGemini(api_key="clave-falsa-test", model="gemini-3.5-flash-lite"),
    )
    assert res["status"] == "ok"
    assert len(res["suggestions"]) == 1
    assert res["suggestions"][0]["pillar"] == "Abstracción"
    assert len(res["ct_dimensions"]) == 1
    assert res["ct_dimensions"][0]["level"] == "En desarrollo"


def test_gemini_fallback_ante_timeout_y_reporte_en_monitor_salud(monkeypatch: Any) -> None:
    from app.servicios.salud_monitor import monitor_salud

    llamadas: list[str] = []

    class FakeTimeoutThenOkClient:
        def __init__(self, *args: Any, **kwargs: Any) -> None:
            pass

        async def __aenter__(self) -> FakeTimeoutThenOkClient:
            return self

        async def __aexit__(self, *args: Any) -> None:
            return None

        async def post(self, url: str, *args: Any, **kwargs: Any) -> httpx.Response:
            llamadas.append(url)
            if "gemini-3.5-flash-lite" in url:
                raise httpx.ReadTimeout("")
            payload = (
                {"suggestions": [{"id": "ia-1", "pillar": "Abstracción", "title": "Mejorar", "detail": "Detalle"}]}
                if "pilares" in json.dumps(kwargs.get("json", {})).lower()
                else {"ct_dimensions": [{"id": "decomposition", "name": "Descomposición", "level": "En desarrollo", "evidence": "Bien", "reference": "Seguir"}]}
            )
            return httpx.Response(200, json={"candidates": [{"content": {"parts": [{"text": json.dumps(payload)}]}}]})

    monkeypatch.setattr(gemini_service.httpx, "AsyncClient", FakeTimeoutThenOkClient)
    res = gemini_service.generar_feedback_ia(
        _reporte_ejemplo(),
        ConfiguracionGemini(api_key="clave-falsa-test", model="gemini-3.5-flash-lite"),
    )
    assert res["status"] == "ok"
    assert res["model"] == "gemini-3.5-flash"
    assert any("gemini-3.5-flash-lite" in u for u in llamadas)
    assert any("gemini-3.5-flash:" in u for u in llamadas)

    punto_ok = monitor_salud.registrar_muestra(
        base_datos=True, latencia_bd_ms=1.0, gemini_configurado=True, sonar_configurado=True
    )
    assert punto_ok["gemini_num"] == 1


def test_gemini_fallo_total_refleja_en_monitor_salud(monkeypatch: Any) -> None:
    from app.servicios.salud_monitor import monitor_salud

    class FakeAlwaysTimeoutClient:
        def __init__(self, *args: Any, **kwargs: Any) -> None:
            pass

        async def __aenter__(self) -> FakeAlwaysTimeoutClient:
            return self

        async def __aexit__(self, *args: Any) -> None:
            return None

        async def post(self, url: str, *args: Any, **kwargs: Any) -> httpx.Response:
            raise httpx.ReadTimeout("")

    monkeypatch.setattr(gemini_service.httpx, "AsyncClient", FakeAlwaysTimeoutClient)
    errores_antes = monitor_salud.registrar_muestra(
        base_datos=True, latencia_bd_ms=1.0, gemini_configurado=True, sonar_configurado=True
    )["errores_gemini"]

    res = gemini_service.generar_feedback_ia(
        _reporte_ejemplo(),
        ConfiguracionGemini(api_key="clave-falsa-test", model="gemini-3.5-flash-lite"),
    )
    assert res["status"] == "unavailable"
    assert res["error"]  # nunca vacío

    punto_fail = monitor_salud.registrar_muestra(
        base_datos=True, latencia_bd_ms=1.0, gemini_configurado=True, sonar_configurado=True
    )
    assert punto_fail["gemini_num"] == 0
    assert punto_fail["errores_gemini"] == errores_antes + 1
