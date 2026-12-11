"""Generación de sugerencias pedagógicas (4 pilares POO + Pensamiento Computacional) con Gemini.

Utiliza dos prompts separados, cada uno con instrucciones editables por el administrador
(tabla ``prompt_ia``) y un formato de respuesta JSON fijo en el código:
1. Pilares de la POO: recibe las métricas evaluadas, alertas y clases para redactar sugerencias
   prácticas sobre Abstracción, Encapsulación, Herencia y Polimorfismo.
2. Pensamiento computacional: recibe ÚNICAMENTE los niveles cualitativos de POO y contexto
   cualitativo (sin ningún valor numérico de métricas).

Fundamento teórico de los prompts (versión v2):
- Bansiya, J. y Davis, C. G. (2002). A hierarchical model for object-oriented design quality
  assessment. IEEE Trans. Software Eng., 28(1), 4-17. (Modelo QMOOD: propiedades de diseño y métricas.)
- Sofronas, D. et al. (2023). SQMetrics: An Educational Software Quality Assessment Tool for Java.
  Knowledge, 3, 557-599. (Uso educativo de métricas, interpretación contextual y retroalimentación
  personalizada para estudiantes.)
- Basogain, X., Olabe, M. A. y Olabe, J. C. (2015). Pensamiento Computacional a través de la
  Programación: Paradigma de Aprendizaje. RED. Revista de Educación a Distancia, 46. (Abstracción,
  descomposición y reformulación de problemas.)

El texto exacto enviado y la respuesta se devuelven en ``registro`` para guardarlos en PostgreSQL.
Ningún fallo de Gemini interrumpe el análisis principal: devuelve ``status = "unavailable"``
con el motivo y el frontend mantiene el respaldo local.
"""

from __future__ import annotations

import asyncio
import json
import time
from dataclasses import dataclass, field
from typing import Any

import httpx

from app.config import ConfiguracionGemini
from app.servicios.salud_monitor import monitor_salud

GEMINI_ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
VERSION_PROMPT = "gemini-diagnostico-v2"
NIVELES_VALIDOS = {"Deficiente", "En desarrollo", "Satisfactorio"}

# Cada prompt tiene dos partes:
# - Instrucciones: las edita el administrador desde el panel (tabla prompt_ia). Estas constantes son la
#   versión inicial que se guarda la primera vez.
# - Formato de respuesta: fijo en el código, porque el backend necesita leer ese JSON exacto. Así un
#   cambio de redacción del administrador no rompe el análisis.
INSTRUCCIONES_PILARES_POO = """Eres un docente universitario de Programación Orientada a Objetos (POO) en Java, con formación en métricas de diseño orientado a objetos (modelo QMOOD de Bansiya y Davis) y experiencia dando retroalimentación formativa a estudiantes principiantes, al estilo de las herramientas educativas de calidad de software como SQMetrics.

Tu tarea: analizar los resultados estructurales de una entrega estudiantil y redactar exactamente 4 sugerencias formativas, claras, breves y accionables, en español, una por cada pilar de la POO:
- Abstracción
- Encapsulación
- Herencia
- Polimorfismo

Marco conceptual para interpretar los datos (no lo cites textualmente):
- Abstracción: capacidad de generalizar y especializar. Se evidencia cuando hay jerarquías de clases, clases abstractas o interfaces, y las clases con descendientes representan conceptos generales. Se relaciona con el número de jerarquías y el promedio de ancestros.
- Encapsulación: agrupar datos y comportamiento en una sola clase y proteger la representación interna declarando los atributos como privados, exponiendo solo métodos con sentido. Se relaciona con la proporción de atributos privados y con evitar clases que solo tienen getters y setters (clases anémicas).
- Herencia: relación "es-un" entre clases para reutilizar y extender comportamiento. Una herencia sana comparte métodos útiles en la clase padre; una herencia forzada o muy profunda dificulta el cambio. Se relaciona con la proporción de métodos heredados y la profundidad de la jerarquía.
- Polimorfismo: poder sustituir objetos cuyas interfaces coinciden (métodos sobrescritos, clases abstractas, interfaces). Usar condicionales con instanceof o cadenas de if/else por tipo suele indicar que falta polimorfismo.
- Aspectos transversales que afectan a los cuatro pilares: acoplamiento entre clases (cuántas clases dependen directamente de otras), cohesión (si los métodos de una clase trabajan juntos), composición (clases que contienen objetos de otras clases), tamaño de la interfaz pública y número de métodos por clase.

Principios de interpretación (basados en el uso educativo de métricas):
- Las métricas son indicadores orientativos para aprender, NO una calificación. Nunca asignes notas ni digas "aprobado" o "reprobado".
- Los umbrales dependen del contexto: un programa pequeño o de un solo archivo puede no tener jerarquías y eso no es un error. Si un pilar no se puede evidenciar por el tamaño o el alcance de la entrega, dilo con naturalidad y propón una pequeña ampliación del ejercicio para practicarlo.
- Reconoce primero lo que el estudiante hizo bien (si hay evidencia en los datos) y luego propón UN siguiente paso concreto y alcanzable por pilar.

Reglas de redacción:
- Habla en español claro y cercano para un estudiante o docente; evita jerga críptica como "L1", "L3", "TDPI" o "OQI". Si mencionas la sigla de una métrica, explícala en palabras simples o evítala.
- Basa cada sugerencia ÚNICAMENTE en los datos recibidos. No inventes clases, métodos ni atributos que no aparezcan en la lista.
- Cada sugerencia debe mencionar qué mejorar concretamente en las clases entregadas, nombrándolas cuando sea posible, y por qué ayuda a que el diseño sea más fácil de entender, cambiar o reutilizar.
- Usa un tono motivador y respetuoso; evita frases absolutas o negativas hacia el estudiante."""

FORMATO_PILARES_POO = """Formato de respuesta:
Devuelve EXCLUSIVAMENTE un objeto JSON válido con esta estructura exacta:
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
}"""

INSTRUCCIONES_PENSAMIENTO_COMPUTACIONAL = """Eres un especialista en didáctica de la programación y Pensamiento Computacional. Entiendes el Pensamiento Computacional como el proceso de reconocer aspectos de computación en el mundo y aplicar herramientas y técnicas de computación para entender y razonar sobre problemas, y sabes que la programación es un medio para desarrollarlo (enfoque construccionista: se aprende construyendo y mejorando programas por refinamiento incremental).

Con base EXCLUSIVAMENTE en los niveles cualitativos alcanzados en los 4 pilares de la POO y la organización general observada de las clases (sin usar ni inventar valores numéricos de métricas), estima de forma interpretativa y formativa las 3 dimensiones de Pensamiento Computacional:

1. Descomposición: dividir un problema grande y complejo en partes más pequeñas, sencillas e interdependientes. En una entrega Java se observa en cómo se reparten las responsabilidades entre clases y métodos, y si cada clase tiene un propósito claro en lugar de concentrar todo en una sola clase.
2. Abstracción PC: identificar la esencia del problema eliminando detalles superfluos y representar conceptos generales (por ejemplo con clases abstractas, interfaces, jerarquías o atributos protegidos tras métodos). Se observa en qué tan bien las clases modelan conceptos del problema y ocultan detalles internos.
3. Reformulación / Generalización: reconocer que un problema se parece a otro ya resuelto y reutilizar o adaptar su solución para cubrir más casos. En Java se observa en la reutilización mediante herencia, composición o polimorfismo, y en soluciones que se pueden extender sin reescribir código existente.

Reglas:
- NO menciones números ni valores de métricas técnicas, ni siglas de métricas.
- Relaciona cada dimensión con evidencias cualitativas concretas (nombres de clases, uso o ausencia de jerarquías, clases que concentran demasiada lógica, clases que solo guardan datos, uso de condicionales por tipo), sin inventar clases que no aparezcan en los datos.
- Es una estimación orientativa y formativa, no una calificación ni un diagnóstico definitivo del estudiante. Si la evidencia es limitada por el tamaño de la entrega, dilo y reduce la certeza del nivel.
- Mantén coherencia con los niveles de los pilares de la POO: una descomposición o abstracción con nivel alto requiere evidencia de clases bien repartidas o de buen uso de abstracciones.
- En el campo de mejora propón una actividad pequeña, concreta y de refinamiento incremental (por ejemplo: separar una responsabilidad en una nueva clase, extraer una interfaz, reutilizar una clase existente para un caso parecido).
- Usa un tono orientativo, motivador y comprensible en español."""

FORMATO_PENSAMIENTO_COMPUTACIONAL = """Formato de respuesta:
Usa exactamente estas 3 dimensiones:
1. id: "decomposition", name: "Descomposición"
2. id: "ct_abstraction", name: "Abstracción PC"
3. id: "generalization", name: "Reformulación / Generalización"
El campo "level" debe ser exactamente uno de: "Deficiente", "En desarrollo" o "Satisfactorio".
Devuelve EXCLUSIVAMENTE un objeto JSON válido con esta estructura exacta:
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
}"""

ENCABEZADO_DATOS_PILARES = "Datos de la entrega evaluada:"
ENCABEZADO_DATOS_PC = "Contexto cualitativo de la entrega (sin métricas numéricas):"

DIMENSIONES_PC = {
    "decomposition": "Descomposición",
    "ct_abstraction": "Abstracción PC",
    "generalization": "Reformulación / Generalización",
}


@dataclass(frozen=True)
class PromptIA:
    """Instrucciones de un prompt; ``id`` y ``version`` vienen de la tabla prompt_ia (None = predeterminado)."""

    instrucciones: str
    id: int | None = None
    version: int | None = None


@dataclass(frozen=True)
class PromptsIA:
    pilares: PromptIA = field(default_factory=lambda: PromptIA(INSTRUCCIONES_PILARES_POO))
    pensamiento: PromptIA = field(default_factory=lambda: PromptIA(INSTRUCCIONES_PENSAMIENTO_COMPUTACIONAL))

    def version_texto(self) -> str:
        # Solo los números de versión guardados en prompt_ia, para no mezclar etiquetas del código.
        return f"prompts · pilares v{self.pilares.version or 0} · pc v{self.pensamiento.version or 0}"


def componer_prompt(instrucciones: str, formato: str, encabezado_datos: str, datos: dict[str, Any]) -> str:
    """Texto exacto que se envía a Gemini: instrucciones + formato fijo + datos de la entrega."""
    return (
        f"{instrucciones.strip()}\n\n{formato}\n\n{encabezado_datos}\n"
        + json.dumps(datos, ensure_ascii=False, indent=2)
    )


# Se conservan por compatibilidad: prompt completo predeterminado (sin datos).
PROMPT_PILARES_POO = f"{INSTRUCCIONES_PILARES_POO}\n\n{FORMATO_PILARES_POO}\n\n{ENCABEZADO_DATOS_PILARES}\n"
PROMPT_PENSAMIENTO_COMPUTACIONAL = (
    f"{INSTRUCCIONES_PENSAMIENTO_COMPUTACIONAL}\n\n{FORMATO_PENSAMIENTO_COMPUTACIONAL}\n\n{ENCABEZADO_DATOS_PC}\n"
)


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
    "gemini-3.5-flash",
    "gemini-3.5-flash-lite",
    "gemini-flash-latest",
    "gemini-flash-lite-latest",
)
TIMEOUT_POR_INTENTO_SEG = 20.0


async def _llamar_gemini_json(
    client: httpx.AsyncClient,
    config: ConfiguracionGemini,
    prompt_text: str,
) -> tuple[dict[str, Any], str]:
    """Invoca Gemini exigiendo JSON estructurado con respaldo automático entre modelos ante 503/429/timeout."""
    modelos_a_probar = [config.model] + [m for m in FALLBACK_MODELS if m != config.model]
    body = {
        "contents": [{"role": "user", "parts": [{"text": prompt_text}]}],
        "generationConfig": {
            "responseMimeType": "application/json",
            "temperature": 0.4,
        },
    }

    resp: httpx.Response | None = None
    modelo_usado = config.model
    ultimo_error_red: str | None = None

    for modelo in modelos_a_probar:
        url = GEMINI_ENDPOINT.format(model=modelo)
        modelo_usado = modelo
        try:
            resp = await client.post(url, params={"key": config.api_key}, json=body)
        except httpx.TimeoutException as exc:
            ultimo_error_red = f"Tiempo de espera agotado al consultar {modelo} ({type(exc).__name__})."
            resp = None
            continue
        except httpx.HTTPError as exc:
            ultimo_error_red = f"Error de conexión con {modelo}: {exc or type(exc).__name__}"
            resp = None
            continue

        if resp.status_code < 400:
            break
        if resp.status_code not in (*RETRY_STATUS_CODES, 404):
            break

    if resp is None:
        raise RuntimeError(
            ultimo_error_red or "No se pudo conectar con los servidores de Gemini (tiempo de espera agotado)."
        )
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
    return json.loads(texto), modelo_usado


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


def _normalizar_ct(raw: Any) -> list[dict[str, Any]]:
    """Deja solo las 3 dimensiones válidas, una vez cada una. La IA no calcula puntaje (``score`` = None).

    Si Gemini devuelve otro ``id``, se reconoce por el nombre o, en último caso, por la posición.
    """
    if not isinstance(raw, list):
        return []
    por_nombre = {nombre.lower(): dim_id for dim_id, nombre in DIMENSIONES_PC.items()}
    orden_ids = tuple(DIMENSIONES_PC)
    salida: dict[str, dict[str, Any]] = {}
    for idx, item in enumerate(raw):
        if not isinstance(item, dict):
            continue
        dim_id = str(item.get("id") or "").strip()
        if dim_id not in DIMENSIONES_PC:
            dim_id = por_nombre.get(str(item.get("name") or "").strip().lower(), "")
        if not dim_id and idx < len(orden_ids):
            dim_id = orden_ids[idx]
        if not dim_id or dim_id in salida:
            continue
        nivel = str(item.get("level") or "En desarrollo").strip()
        if nivel not in NIVELES_VALIDOS:
            nivel = "En desarrollo"
        salida[dim_id] = {
            "id": dim_id,
            "name": DIMENSIONES_PC[dim_id],
            "score": None,
            "level": nivel,
            "evidence": str(item.get("evidence") or "").strip(),
            "reference": str(item.get("reference") or "").strip(),
        }
    return [salida[dim_id] for dim_id in orden_ids if dim_id in salida]


async def generar_feedback_ia_async(
    reporte: dict[str, Any],
    config: ConfiguracionGemini,
    prompts: PromptsIA | None = None,
) -> dict[str, Any]:
    """Ejecuta ambos prompts en paralelo con Gemini y devuelve el bloque ``ai_feedback``.

    La clave ``registro`` trae lo que se guarda en retroalimentacion_ia (textos exactos enviados,
    respuestas, ids de prompt y duración); ``analisis.analizar`` la separa antes de armar el reporte.
    """
    prompts = prompts or PromptsIA()
    texto_pilares = componer_prompt(
        prompts.pilares.instrucciones, FORMATO_PILARES_POO, ENCABEZADO_DATOS_PILARES, _construir_payload_pilares(reporte)
    )
    texto_pc = componer_prompt(
        prompts.pensamiento.instrucciones,
        FORMATO_PENSAMIENTO_COMPUTACIONAL,
        ENCABEZADO_DATOS_PC,
        _construir_payload_pc_sin_metricas(reporte),
    )
    registro: dict[str, Any] = {
        "prompt_pilares_id": prompts.pilares.id,
        "prompt_pc_id": prompts.pensamiento.id,
        "prompt_pilares_texto": texto_pilares,
        "prompt_pc_texto": texto_pc,
        "respuesta_pilares": None,
        "respuesta_pc": None,
        "duracion_ms": 0.0,
    }
    base = {"model": config.model, "prompt_version": prompts.version_texto()}

    if not config.api_key:
        return {
            **base,
            "status": "unavailable",
            "error": "Falta GEMINI_API_KEY en backend/.env.",
            "suggestions": [],
            "ct_dimensions": [],
            "registro": registro,
        }

    inicio = time.perf_counter()
    timeout_intento = min(config.timeout_segundos, TIMEOUT_POR_INTENTO_SEG)
    try:
        async with httpx.AsyncClient(timeout=timeout_intento) as client:
            (res_pilares, modelo_pilares), (res_pc, _modelo_pc) = await asyncio.gather(
                _llamar_gemini_json(client, config, texto_pilares),
                _llamar_gemini_json(client, config, texto_pc),
            )
        registro["respuesta_pilares"] = res_pilares
        registro["respuesta_pc"] = res_pc
        sugerencias = _normalizar_sugerencias(res_pilares.get("suggestions") if isinstance(res_pilares, dict) else None)
        ct_dims = _normalizar_ct(res_pc.get("ct_dimensions") if isinstance(res_pc, dict) else None)
        duracion_ms = (time.perf_counter() - inicio) * 1000.0
        registro["duracion_ms"] = round(duracion_ms, 2)
        monitor_salud.registrar_gemini(ok=True, duracion_ms=duracion_ms)
        return {
            **base,
            "status": "ok",
            "model": modelo_pilares,
            "error": None,
            "suggestions": sugerencias,
            "ct_dimensions": ct_dims,
            "registro": registro,
        }
    except Exception as exc:  # noqa: BLE001 - nunca interrumpe el diagnóstico principal
        duracion_ms = (time.perf_counter() - inicio) * 1000.0
        registro["duracion_ms"] = round(duracion_ms, 2)
        monitor_salud.registrar_gemini(ok=False, duracion_ms=duracion_ms)
        mensaje_error = str(exc).strip() or f"Error al consultar Gemini ({type(exc).__name__})."
        return {
            **base,
            "status": "unavailable",
            "error": mensaje_error,
            "suggestions": [],
            "ct_dimensions": [],
            "registro": registro,
        }


def generar_feedback_ia(
    reporte: dict[str, Any], config: ConfiguracionGemini, prompts: PromptsIA | None = None
) -> dict[str, Any]:
    """Envoltorio síncrono para rutas síncronas de FastAPI."""
    return asyncio.run(generar_feedback_ia_async(reporte, config, prompts))
