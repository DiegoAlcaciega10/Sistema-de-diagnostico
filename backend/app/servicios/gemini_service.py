"""Generación de sugerencias pedagógicas (4 pilares POO + Pensamiento Computacional) con Gemini.

Utiliza dos prompts separados:
1. ``PROMPT_PILARES_POO``: recibe las métricas evaluadas, alertas y clases para redactar
   sugerencias prácticas sobre Abstracción, Encapsulación, Herencia y Polimorfismo.
2. ``PROMPT_PENSAMIENTO_COMPUTACIONAL``: recibe ÚNICAMENTE los niveles cualitativos de POO
   y contexto cualitativo (sin ningún valor numérico de métricas), según el requerimiento
   pedagógico del sistema.

Ningún fallo de Gemini interrumpe el análisis principal: devuelve ``status = "unavailable"``
con el motivo y el frontend mantiene el respaldo local.
"""

from __future__ import annotations

import asyncio
import json
from typing import Any

import httpx

from app.config import ConfiguracionGemini

GEMINI_ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
VERSION_PROMPT = "gemini-diagnostico-v1"
NIVELES_VALIDOS = {"Deficiente", "En desarrollo", "Satisfactorio"}

PROMPT_PILARES_POO = """Eres un docente universitario de Programación Orientada a Objetos en Java.
Analiza los resultados estructurales de una entrega estudiantil y redacta exactamente 4 sugerencias
formativas claras, breves y accionables en español — una por cada pilar de la POO:
- Abstracción
- Encapsulación
- Herencia
- Polimorfismo

Reglas:
- Habla en español claro y cercano para un estudiante o docente; evita jerga críptica como "L1", "L3", "TDPI" o "OQI".
- Cada sugerencia debe mencionar qué mejorar concretamente en las clases entregadas.
- Devuelve EXCLUSIVAMENTE un objeto JSON válido con esta estructura exacta:
{
  "suggestions": [
    {
      "id": "ia-abstraction",
      "pillar": "Abstracción",
      "title": "Título breve (máx. 8 palabras)",
      "detail": "Recomendación práctica en 2 o 3 oraciones claras.",
      "evidence_ref": "Clases o aspectos observados en el proyecto"
    }
  ]
}

Datos de la entrega evaluada:
"""

PROMPT_PENSAMIENTO_COMPUTACIONAL = """Eres un especialista en didáctica de la programación y Pensamiento Computacional.
Con base EXCLUSIVAMENTE en los niveles cualitativos alcanzados en los 4 pilares de la POO y la
organización general observada (sin usar ni inventar valores numéricos de métricas), estima de forma
interpretativa y formativa las 3 dimensiones de Pensamiento Computacional:
1. id: "decomposition", name: "Descomposición"
2. id: "ct_abstraction", name: "Abstracción PC"
3. id: "generalization", name: "Reformulación / Generalización"

Reglas:
- NO menciones números ni valores de métricas técnicas.
- Usa un tono orientativo y comprensible en español.
- El campo "level" debe ser exactamente uno de: "Deficiente", "En desarrollo" o "Satisfactorio".
- Devuelve EXCLUSIVAMENTE un objeto JSON válido con esta estructura exacta:
{
  "ct_dimensions": [
    {
      "id": "decomposition",
      "name": "Descomposición",
      "level": "En desarrollo",
      "evidence": "Explicación clara de 1 o 2 oraciones sobre cómo dividió el problema.",
      "reference": "Recomendación breve de mejora."
    }
  ]
}

Contexto cualitativo de la entrega (sin métricas numéricas):
"""


def _construir_payload_pilares(reporte: dict[str, Any]) -> dict[str, Any]:
    """Prepara los datos de métricas y alertas para el prompt de los 4 pilares."""
    clases = [
        {
            "nombre": c.get("name"),
            "tipo": c.get("kind"),
            "hereda_de": c.get("superclass"),
            "interfaces": c.get("super_interfaces", []),
            "solo_getters_setters": c.get("is_anemic", False),
            "usa_instanceof": c.get("uses_instanceof", False),
        }
        for c in reporte.get("classes", [])
    ]
    return {
        "archivo": reporte.get("source_name", "entrega.java"),
        "metricas_proyecto": reporte.get("l3", {}),
        "atributos_calidad": reporte.get("l1", {}),
        "pilares": [
            {
                "nombre": p.get("name"),
                "puntaje_sobre_10": p.get("score"),
                "nivel": p.get("level"),
            }
            for p in reporte.get("pillars", [])
        ],
        "alertas": [
            {
                "titulo": a.get("title"),
                "detalle": a.get("detail"),
                "clases": a.get("affected_classes", []),
            }
            for a in reporte.get("alerts", [])
        ],
        "clases": clases,
    }


def _construir_payload_pc_sin_metricas(reporte: dict[str, Any]) -> dict[str, Any]:
    """Construye un contexto 100 % cualitativo para Pensamiento Computacional (cero métricas)."""
    niveles_poo = {
        str(p.get("name", p.get("id", ""))): str(p.get("level", "En desarrollo"))
        for p in reporte.get("pillars", [])
    }
    resumen_clases = [
        {
            "nombre": c.get("name"),
            "tipo": c.get("kind"),
            "hereda_de": c.get("superclass"),
            "interfaces": c.get("super_interfaces", []),
            "solo_getters_setters": bool(c.get("is_anemic", False)),
            "usa_instanceof": bool(c.get("uses_instanceof", False)),
        }
        for c in reporte.get("classes", [])
    ]
    alertas_cualitativas = [str(a.get("title", "")) for a in reporte.get("alerts", []) if a.get("title")]
    return {
        "archivo": reporte.get("source_name", "entrega.java"),
        "niveles_pilares_poo": niveles_poo,
        "alertas_observadas": alertas_cualitativas,
        "estructura_clases": resumen_clases,
    }


RETRY_STATUS_CODES = {429, 500, 502, 503, 504}
FALLBACK_MODELS = (
    "gemini-3.5-flash-lite",
    "gemini-3.5-flash",
    "gemini-flash-lite-latest",
    "gemini-flash-latest",
)
MAX_REINTENTOS = 2


async def _llamar_gemini_json(
    client: httpx.AsyncClient,
    config: ConfiguracionGemini,
    prompt_text: str,
) -> dict[str, Any]:
    """Invoca Gemini exigiendo JSON estructurado con reintentos y respaldo entre modelos."""
    modelos_a_probar = [config.model] + [m for m in FALLBACK_MODELS if m != config.model]
    body = {
        "contents": [{"role": "user", "parts": [{"text": prompt_text}]}],
        "generationConfig": {
            "responseMimeType": "application/json",
            "temperature": 0.4,
        },
    }

    resp: httpx.Response | None = None
    for modelo in modelos_a_probar:
        url = GEMINI_ENDPOINT.format(model=modelo)
        for intento in range(MAX_REINTENTOS):
            resp = await client.post(url, params={"key": config.api_key}, json=body)
            if resp.status_code < 400:
                break
            if resp.status_code in RETRY_STATUS_CODES and intento < MAX_REINTENTOS - 1:
                await asyncio.sleep(1.0)
                continue
            break
        if resp is not None and resp.status_code < 400:
            break
        if resp is not None and resp.status_code not in (*RETRY_STATUS_CODES, 404):
            break

    assert resp is not None
    if resp.status_code == 503:
        raise RuntimeError(
            "Los servidores de Gemini están temporalmente saturados (alta demanda). Intenta de nuevo en unos segundos."
        )
    if resp.status_code == 429:
        raise RuntimeError(
            "Se alcanzó el límite temporal de solicitudes de la API de Gemini. Espera un momento e intenta de nuevo."
        )
    if resp.status_code >= 400:
        raise RuntimeError(f"Gemini respondió HTTP {resp.status_code}: {resp.text[:300]}")

    data = resp.json()
    candidatos = data.get("candidates") or []
    if not candidatos:
        raise RuntimeError("Gemini no devolvió candidatos en la respuesta.")
    partes = (candidatos[0].get("content") or {}).get("parts") or []
    texto = "".join(str(p.get("text", "")) for p in partes).strip()
    if not texto:
        raise RuntimeError("Gemini devolvió una respuesta vacía.")
    return json.loads(texto)


def _normalizar_sugerencias(raw: Any) -> list[dict[str, str]]:
    if not isinstance(raw, list):
        return []
    salida: list[dict[str, str]] = []
    for idx, item in enumerate(raw):
        if not isinstance(item, dict):
            continue
        titulo = str(item.get("title") or "").strip()
        detalle = str(item.get("detail") or "").strip()
        if not titulo or not detalle:
            continue
        salida.append(
            {
                "id": str(item.get("id") or f"ia-sug-{idx + 1}"),
                "pillar": str(item.get("pillar") or "General"),
                "title": titulo,
                "detail": detalle,
                "evidence_ref": str(item.get("evidence_ref") or ""),
            }
        )
    return salida


def _normalizar_ct(raw: Any, existentes: list[dict[str, Any]]) -> list[dict[str, Any]]:
    if not isinstance(raw, list):
        return []
    puntajes_previos = {str(d.get("id")): d.get("score", 5.0) for d in existentes if isinstance(d, dict)}
    orden_ids = ("decomposition", "ct_abstraction", "generalization")
    salida: list[dict[str, Any]] = []
    for idx, item in enumerate(raw):
        if not isinstance(item, dict):
            continue
        dim_id = str(item.get("id") or (orden_ids[idx] if idx < len(orden_ids) else f"ct-{idx}"))
        nivel = str(item.get("level") or "En desarrollo").strip()
        if nivel not in NIVELES_VALIDOS:
            nivel = "En desarrollo"
        salida.append(
            {
                "id": dim_id,
                "name": str(item.get("name") or dim_id),
                "score": float(puntajes_previos.get(dim_id, 5.0)),
                "level": nivel,
                "evidence": str(item.get("evidence") or "").strip(),
                "reference": str(item.get("reference") or "").strip(),
            }
        )
    return salida


async def generar_feedback_ia_async(
    reporte: dict[str, Any],
    config: ConfiguracionGemini,
) -> dict[str, Any]:
    """Ejecuta ambos prompts en paralelo con Gemini y devuelve el bloque ``ai_feedback``."""
    if not config.api_key:
        return {
            "status": "unavailable",
            "model": config.model,
            "prompt_version": VERSION_PROMPT,
            "error": "Falta GEMINI_API_KEY en backend/.env.",
            "suggestions": [],
            "ct_dimensions": [],
        }

    prompt_pilares = PROMPT_PILARES_POO + json.dumps(
        _construir_payload_pilares(reporte), ensure_ascii=False, indent=2
    )
    prompt_pc = PROMPT_PENSAMIENTO_COMPUTACIONAL + json.dumps(
        _construir_payload_pc_sin_metricas(reporte), ensure_ascii=False, indent=2
    )

    try:
        async with httpx.AsyncClient(timeout=config.timeout_segundos) as client:
            res_pilares, res_pc = await asyncio.gather(
                _llamar_gemini_json(client, config, prompt_pilares),
                _llamar_gemini_json(client, config, prompt_pc),
            )
        sugerencias = _normalizar_sugerencias(res_pilares.get("suggestions"))
        ct_dims = _normalizar_ct(res_pc.get("ct_dimensions"), reporte.get("ct_dimensions", []))
        return {
            "status": "ok",
            "model": config.model,
            "prompt_version": VERSION_PROMPT,
            "error": None,
            "suggestions": sugerencias,
            "ct_dimensions": ct_dims,
        }
    except Exception as exc:  # noqa: BLE001 - nunca interrumpe el diagnóstico principal
        return {
            "status": "unavailable",
            "model": config.model,
            "prompt_version": VERSION_PROMPT,
            "error": str(exc),
            "suggestions": [],
            "ct_dimensions": [],
        }


def generar_feedback_ia(reporte: dict[str, Any], config: ConfiguracionGemini) -> dict[str, Any]:
    """Envoltorio síncrono para rutas síncronas de FastAPI."""
    return asyncio.run(generar_feedback_ia_async(reporte, config))
