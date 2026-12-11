"""Prompts de IA administrables: el administrador redacta las instrucciones y el sistema guarda versiones.

Solo se editan las instrucciones. El formato JSON de la respuesta lo agrega siempre el backend
(``gemini_service``), así que se muestra al administrador pero no se puede cambiar.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any

from app.db import Conexion, Fila
from app.repositorios import prompts_ia as repo
from app.servicios import gemini_service as gemini
from app.servicios.errores import ErrorServicio

MIN_CARACTERES = 20
MAX_CARACTERES = 8000


@dataclass(frozen=True)
class Definicion:
    clave: str
    nombre: str
    descripcion: str
    instrucciones_iniciales: str
    formato_respuesta: str
    encabezado_datos: str


DEFINICIONES: dict[str, Definicion] = {
    "pilares_poo": Definicion(
        clave="pilares_poo",
        nombre="Sugerencias por pilar de la POO",
        descripcion=(
            "Recibe las métricas, los niveles de los 4 pilares, las alertas y las clases de la entrega, "
            "y redacta una sugerencia por pilar."
        ),
        instrucciones_iniciales=gemini.INSTRUCCIONES_PILARES_POO,
        formato_respuesta=gemini.FORMATO_PILARES_POO,
        encabezado_datos=gemini.ENCABEZADO_DATOS_PILARES,
    ),
    "pensamiento_computacional": Definicion(
        clave="pensamiento_computacional",
        nombre="Pensamiento computacional",
        descripcion=(
            "Recibe solo niveles cualitativos y la estructura de clases (sin métricas numéricas) y estima "
            "las 3 dimensiones de pensamiento computacional."
        ),
        instrucciones_iniciales=gemini.INSTRUCCIONES_PENSAMIENTO_COMPUTACIONAL,
        formato_respuesta=gemini.FORMATO_PENSAMIENTO_COMPUTACIONAL,
        encabezado_datos=gemini.ENCABEZADO_DATOS_PC,
    ),
}


NOTA_ACTUALIZACION = "Actualización del sistema"
NOTA_RESTABLECIDO = "Prompt del sistema restablecido por el administrador"


def asegurar_iniciales(conexion: Conexion) -> None:
    """Deja disponibles los prompts del sistema (los del código) según la regla acordada:

    - La primera vez se guardan como versión 1.
    - Si la versión activa es del sistema (nadie la editó) y el código trae un texto nuevo, ese texto se
      guarda una sola vez como versión nueva activa, con la nota «Actualización del sistema».
    - Si el administrador editó el prompt (versión activa con autor), se respeta su versión.
    """
    for definicion in DEFINICIONES.values():
        repo.crear_inicial(conexion, definicion.clave, definicion.instrucciones_iniciales)
        activa = repo.activo(conexion, definicion.clave)
        if activa is None or activa["creado_por"] is not None:
            continue
        texto = definicion.instrucciones_iniciales.strip()
        if activa["instrucciones"].strip() == texto:
            continue
        # Solo si ese texto nunca se guardó: así, si el administrador vuelve a una versión anterior
        # desde el historial, no se le reemplaza en cada reinicio.
        if repo.buscar_por_texto(conexion, definicion.clave, texto) is None:
            with conexion.transaction():
                repo.crear_version(conexion, definicion.clave, texto, NOTA_ACTUALIZACION, None)


def _version(fila: Fila) -> dict[str, Any]:
    return {
        "id": fila["id"],
        "version": fila["version"],
        "instrucciones": fila["instrucciones"],
        "nota": fila["nota"],
        "activo": fila["activo"],
        "creado_en": fila["creado_en"],
        "creado_por": fila["creado_por_nombre"],
    }


def _detalle(conexion: Conexion, definicion: Definicion) -> dict[str, Any]:
    versiones = [_version(fila) for fila in repo.versiones(conexion, definicion.clave)]
    activa = next((v for v in versiones if v["activo"]), None)
    return {
        "clave": definicion.clave,
        "nombre": definicion.nombre,
        "descripcion": definicion.descripcion,
        "formato_respuesta": definicion.formato_respuesta,
        "encabezado_datos": definicion.encabezado_datos,
        "activa": activa,
        "versiones": versiones,
        "texto_sistema": definicion.instrucciones_iniciales.strip(),
        "usa_texto_sistema": bool(activa) and activa["instrucciones"].strip() == definicion.instrucciones_iniciales.strip(),
    }


def _definicion(clave: str) -> Definicion:
    definicion = DEFINICIONES.get(clave)
    if definicion is None:
        raise ErrorServicio(404, "El prompt no existe.")
    return definicion


def listar(conexion: Conexion) -> list[dict[str, Any]]:
    asegurar_iniciales(conexion)
    return [_detalle(conexion, definicion) for definicion in DEFINICIONES.values()]


def guardar_version(
    conexion: Conexion, usuario: Fila, clave: str, instrucciones: str, nota: str | None = None
) -> dict[str, Any]:
    """Guarda las instrucciones como versión nueva y la deja activa para los próximos análisis."""
    definicion = _definicion(clave)
    texto = instrucciones.strip()
    if not MIN_CARACTERES <= len(texto) <= MAX_CARACTERES:
        raise ErrorServicio(
            422, f"Las instrucciones deben tener entre {MIN_CARACTERES} y {MAX_CARACTERES} caracteres."
        )
    nota_limpia = (nota or "").strip()[:300] or None
    asegurar_iniciales(conexion)
    activa = repo.activo(conexion, clave)
    if activa is not None and activa["instrucciones"].strip() == texto:
        raise ErrorServicio(409, "Las instrucciones son iguales a la versión activa; no hay cambios que guardar.")
    with conexion.transaction():
        repo.crear_version(conexion, clave, texto, nota_limpia, int(usuario["id"]))
    return _detalle(conexion, definicion)


def activar_version(conexion: Conexion, clave: str, prompt_id: int) -> dict[str, Any]:
    """Vuelve a dejar activa una versión anterior (por ejemplo, para deshacer un cambio)."""
    definicion = _definicion(clave)
    fila = repo.buscar(conexion, prompt_id)
    if fila is None or fila["clave"] != clave:
        raise ErrorServicio(404, "La versión del prompt no existe.")
    with conexion.transaction():
        repo.activar(conexion, clave, prompt_id)
    return _detalle(conexion, definicion)


def usar_texto_sistema(conexion: Conexion, clave: str) -> dict[str, Any]:
    """Botón «Usar prompt del sistema»: activa el texto que trae el código para esa clave.

    Si ese texto ya existe como versión, se reactiva; si no, se guarda como versión nueva del sistema.
    La versión anterior del administrador queda en el historial.
    """
    definicion = _definicion(clave)
    asegurar_iniciales(conexion)
    texto = definicion.instrucciones_iniciales.strip()
    existente = repo.buscar_por_texto(conexion, clave, texto)
    with conexion.transaction():
        if existente is not None:
            repo.activar(conexion, clave, int(existente["id"]))
        else:
            repo.crear_version(conexion, clave, texto, NOTA_RESTABLECIDO, None)
    return _detalle(conexion, definicion)


def prompts_para_analisis(conexion: Conexion) -> gemini.PromptsIA:
    """Instrucciones activas que se usan al consultar a Gemini en un análisis."""
    asegurar_iniciales(conexion)
    elegidos: dict[str, gemini.PromptIA] = {}
    for clave, definicion in DEFINICIONES.items():
        fila = repo.activo(conexion, clave)
        if fila is None:
            elegidos[clave] = gemini.PromptIA(definicion.instrucciones_iniciales)
        else:
            elegidos[clave] = gemini.PromptIA(fila["instrucciones"], int(fila["id"]), int(fila["version"]))
    return gemini.PromptsIA(pilares=elegidos["pilares_poo"], pensamiento=elegidos["pensamiento_computacional"])
