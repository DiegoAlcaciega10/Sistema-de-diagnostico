"""Rutas de la API: salud, autenticación, cuentas, grupos, estudiantes y análisis QMOOD de entregas Java."""

from __future__ import annotations

import time
from datetime import datetime, timezone
from typing import Annotated, Any

from fastapi import APIRouter, File, Form, Query, Response, UploadFile, status
from fastapi.responses import JSONResponse

from app.api.dependencias import AdministradorDep, ConexionDep, ConfigDep, UsuarioActualDep
from app.api.esquemas import (
    ArchivoFuente,
    CambiosGrupo,
    CambiosUsuario,
    Estudiante,
    Grupo,
    InicioSesion,
    NuevoGrupo,
    NuevaVersionPrompt,
    NuevoUsuario,
    PromptIA,
    Salud,
    Sesion,
    Usuario,
)
from app.db import Fila
from app.servicios import analisis, autenticacion, grupos, prompts_ia, usuarios
from app.servicios.errores import ErrorServicio
from app.servicios.salud_monitor import monitor_salud

router = APIRouter(prefix="/api")


@router.get("/salud", response_model=Salud, tags=["sistema"])
def salud(conexion: ConexionDep, config: ConfigDep) -> Salud | JSONResponse:
    """Comprueba el estado de la API, PostgreSQL y la disponibilidad de integraciones."""
    ahora = datetime.now(timezone.utc)
    gemini_ok = bool(config.gemini.api_key)
    sonar_ok = bool(config.sonar.token and config.sonar.organization)
    inicio = time.perf_counter()
    try:
        conexion.execute("SELECT 1")
    except Exception:  # noqa: BLE001 - el chequeo informa el estado sin propagar el error.
        punto = monitor_salud.registrar_muestra(
            base_datos=False,
            latencia_bd_ms=None,
            gemini_configurado=gemini_ok,
            sonar_configurado=sonar_ok,
        )
        contenido = Salud(
            estado="degradado",
            api=True,
            base_datos=False,
            latencia_bd_ms=None,
            gemini_configurado=gemini_ok,
            sonar_configurado=sonar_ok,
            estado_num=0,
            bd_num=0,
            gemini_num=punto["gemini_num"],
            sonar_num=punto["sonar_num"],
            latencia_api_ms=punto["latencia_api_ms"],
            latencia_max_ms=punto["latencia_max_ms"],
            latencia_gemini_ms=punto["latencia_gemini_ms"],
            latencia_sonar_ms=punto["latencia_sonar_ms"],
            memoria_mb=punto["memoria_mb"],
            cpu_pct=punto["cpu_pct"],
            peticiones_total=punto["peticiones_total"],
            errores_http=punto["errores_http"],
            errores_gemini=punto["errores_gemini"],
            errores_sonar=punto["errores_sonar"],
            uptime_min=punto["uptime_min"],
            verificado_en=ahora,
        ).model_dump(mode="json")
        return JSONResponse(contenido, status_code=status.HTTP_503_SERVICE_UNAVAILABLE)

    latencia_ms = round((time.perf_counter() - inicio) * 1000, 2)
    punto = monitor_salud.registrar_muestra(
        base_datos=True,
        latencia_bd_ms=latencia_ms,
        gemini_configurado=gemini_ok,
        sonar_configurado=sonar_ok,
    )
    return Salud(
        estado="ok",
        api=True,
        base_datos=True,
        latencia_bd_ms=latencia_ms,
        gemini_configurado=gemini_ok,
        sonar_configurado=sonar_ok,
        estado_num=1,
        bd_num=1,
        gemini_num=punto["gemini_num"],
        sonar_num=punto["sonar_num"],
        latencia_api_ms=punto["latencia_api_ms"],
        latencia_max_ms=punto["latencia_max_ms"],
        latencia_gemini_ms=punto["latencia_gemini_ms"],
        latencia_sonar_ms=punto["latencia_sonar_ms"],
        memoria_mb=punto["memoria_mb"],
        cpu_pct=punto["cpu_pct"],
        peticiones_total=punto["peticiones_total"],
        errores_http=punto["errores_http"],
        errores_gemini=punto["errores_gemini"],
        errores_sonar=punto["errores_sonar"],
        uptime_min=punto["uptime_min"],
        verificado_en=ahora,
    )


@router.get("/salud/historial", tags=["sistema"])
def salud_historial(conexion: ConexionDep, config: ConfigDep) -> list[dict[str, Any]]:
    """Devuelve la serie temporal de salud del sistema para las gráficas de Grafana."""
    salud(conexion, config)
    return monitor_salud.historial()


@router.post("/auth/login", response_model=Sesion, tags=["autenticación"])
def iniciar_sesion(entrada: InicioSesion, conexion: ConexionDep, config: ConfigDep) -> dict[str, object]:
    sesion, usuario = autenticacion.iniciar_sesion(conexion, config, entrada.correo, entrada.contrasena)
    return {"token": sesion.token, "expira_en": sesion.expira_en, "usuario": usuario}


@router.post("/auth/logout", status_code=status.HTTP_204_NO_CONTENT, tags=["autenticación"])
def cerrar_sesion(usuario: UsuarioActualDep, conexion: ConexionDep) -> Response:
    """Revoca la sesión del token: deja de aceptarse aunque todavía no haya vencido."""
    autenticacion.cerrar_sesion(conexion, usuario)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/auth/renovar", response_model=Sesion, tags=["autenticación"])
def renovar_sesion(usuario: UsuarioActualDep, conexion: ConexionDep, config: ConfigDep) -> dict[str, object]:
    """Reemplaza la sesión vigente por una nueva con otro plazo de vencimiento."""
    sesion = autenticacion.renovar_sesion(conexion, config, usuario)
    return {"token": sesion.token, "expira_en": sesion.expira_en, "usuario": usuario}


@router.get("/auth/sesion", response_model=Usuario, tags=["autenticación"])
def sesion_actual(usuario: UsuarioActualDep) -> Fila:
    """Devuelve el usuario del token; el frontend lo usa para restaurar la sesión."""
    return usuario


@router.get("/usuarios", response_model=list[Usuario], tags=["usuarios"])
def listar_usuarios(_: AdministradorDep, conexion: ConexionDep) -> list[Fila]:
    return usuarios.listar(conexion)


@router.post(
    "/usuarios", response_model=Usuario, status_code=status.HTTP_201_CREATED, tags=["usuarios"]
)
def crear_usuario(entrada: NuevoUsuario, _: AdministradorDep, conexion: ConexionDep) -> Fila:
    return usuarios.crear(
        conexion, entrada.nombre, entrada.correo, entrada.contrasena, entrada.rol, entrada.activo
    )


@router.patch("/usuarios/{usuario_id}", response_model=Usuario, tags=["usuarios"])
def actualizar_usuario(
    usuario_id: int, entrada: CambiosUsuario, administrador: AdministradorDep, conexion: ConexionDep
) -> Fila:
    return usuarios.actualizar(
        conexion, administrador, usuario_id, entrada.model_dump(exclude_none=True)
    )


@router.delete(
    "/usuarios/{usuario_id}", status_code=status.HTTP_204_NO_CONTENT, tags=["usuarios"]
)
def eliminar_usuario(usuario_id: int, administrador: AdministradorDep, conexion: ConexionDep) -> Response:
    """Elimina una cuenta sin información asociada. No se puede eliminar la propia cuenta."""
    usuarios.eliminar(conexion, administrador, usuario_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# --- Grupos y estudiantes --------------------------------------------------------------------


@router.get("/grupos", response_model=list[Grupo], tags=["grupos"])
def listar_grupos(usuario: UsuarioActualDep, conexion: ConexionDep) -> list[Fila]:
    """El docente ve sus grupos; el administrador, todos (supervisión)."""
    return grupos.listar(conexion, usuario)


@router.post("/grupos", response_model=Grupo, status_code=status.HTTP_201_CREATED, tags=["grupos"])
def crear_grupo(entrada: NuevoGrupo, usuario: UsuarioActualDep, conexion: ConexionDep) -> Fila:
    return grupos.crear(conexion, usuario, entrada.nrc, entrada.periodo, entrada.asignatura)


@router.patch("/grupos/{grupo_id}", response_model=Grupo, tags=["grupos"])
def actualizar_grupo(
    grupo_id: int, entrada: CambiosGrupo, usuario: UsuarioActualDep, conexion: ConexionDep
) -> Fila:
    return grupos.actualizar(conexion, usuario, grupo_id, entrada.model_dump(exclude_none=True))


@router.delete("/grupos/{grupo_id}", status_code=status.HTTP_204_NO_CONTENT, tags=["grupos"])
def eliminar_grupo(grupo_id: int, usuario: UsuarioActualDep, conexion: ConexionDep) -> Response:
    """Elimina el grupo con sus estudiantes, entregas y análisis."""
    grupos.eliminar(conexion, usuario, grupo_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/grupos/{grupo_id}/estudiantes", response_model=list[Estudiante], tags=["grupos"])
def listar_estudiantes(grupo_id: int, usuario: UsuarioActualDep, conexion: ConexionDep) -> list[dict[str, Any]]:
    """Estudiantes del grupo con el reporte QMOOD de su entrega más reciente."""
    return grupos.estudiantes(conexion, usuario, grupo_id)


@router.delete("/estudiantes/{estudiante_id}", status_code=status.HTTP_204_NO_CONTENT, tags=["grupos"])
def eliminar_estudiante(estudiante_id: int, usuario: UsuarioActualDep, conexion: ConexionDep) -> Response:
    grupos.eliminar_estudiante(conexion, usuario, estudiante_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# --- Análisis QMOOD de entregas Java ---------------------------------------------------------


def _leer_carga(archivo: UploadFile) -> tuple[str, bytes]:
    """Lee el archivo subido sin pasar del límite de su tipo (.java 1 MB, .zip 10 MB)."""
    nombre = (archivo.filename or "").strip()
    if not nombre:
        raise ErrorServicio(422, "El archivo no tiene nombre.")
    limite = analisis.limite_de_bytes(nombre)  # valida la extensión
    contenido = archivo.file.read(limite + 1)
    return nombre, contenido


@router.post(
    "/grupos/{grupo_id}/entregas", response_model=Estudiante, status_code=status.HTTP_201_CREATED, tags=["análisis"]
)
def subir_entrega(
    grupo_id: int,
    usuario: UsuarioActualDep,
    conexion: ConexionDep,
    archivo: Annotated[UploadFile, File(description="Archivo .java o proyecto .zip")],
    estudiante: Annotated[str, Form(min_length=1, max_length=150, description="Nombre completo del estudiante")],
    config: ConfigDep,
    include_sonar: Annotated[bool, Query(description="Complementa el análisis con SonarQube Cloud")] = False,
) -> dict[str, Any]:
    """Analiza la entrega con QMOOD (y SonarQube Cloud si se pide) y la guarda en PostgreSQL.

    Si el estudiante no existe en el grupo se crea. El código no se compila ni se ejecuta.
    Si SonarQube Cloud falla o no está configurado, el resultado QMOOD se guarda igual y el
    bloque ``sonar`` del reporte indica ``unavailable`` con el motivo.
    """
    nombre, contenido = _leer_carga(archivo)
    sonar = config.sonar if include_sonar else None
    gemini = config.gemini if config.gemini.api_key else None
    return analisis.analizar_y_guardar(conexion, usuario, grupo_id, estudiante, nombre, contenido, sonar, gemini)


@router.get("/entregas/{entrega_id}/archivos", response_model=list[ArchivoFuente], tags=["análisis"])
def archivos_de_entrega(entrega_id: int, usuario: UsuarioActualDep, conexion: ConexionDep) -> list[Fila]:
    """Código fuente de la entrega, para revisar las evidencias del análisis."""
    return analisis.archivos_de_entrega(conexion, usuario, entrega_id)


@router.post("/analizar", tags=["análisis"])
def analizar_sin_guardar(
    _: UsuarioActualDep,
    conexion: ConexionDep,
    config: ConfigDep,
    archivo: Annotated[UploadFile, File(description="Archivo .java o proyecto .zip")],
    include_sonar: Annotated[bool, Query(description="Complementa el análisis con SonarQube Cloud")] = False,
) -> dict[str, Any]:
    """Devuelve el reporte QMOOD de un archivo sin guardarlo (vista previa). Requiere sesión."""
    nombre, contenido = _leer_carga(archivo)
    gemini = config.gemini if config.gemini.api_key else None
    prompts = prompts_ia.prompts_para_analisis(conexion) if gemini is not None else None
    return analisis.analizar(nombre, contenido, config.sonar if include_sonar else None, gemini, prompts).reporte


@router.get("/prompts-ia", response_model=list[PromptIA], tags=["prompts de IA"])
def listar_prompts_ia(_: AdministradorDep, conexion: ConexionDep) -> list[dict[str, Any]]:
    """Prompts de Gemini con su versión activa y su historial (solo administrador)."""
    return prompts_ia.listar(conexion)


@router.post(
    "/prompts-ia/{clave}/versiones",
    response_model=PromptIA,
    status_code=status.HTTP_201_CREATED,
    tags=["prompts de IA"],
)
def guardar_version_prompt(
    clave: str, entrada: NuevaVersionPrompt, usuario: AdministradorDep, conexion: ConexionDep
) -> dict[str, Any]:
    """Guarda nuevas instrucciones como versión activa; se usan desde el siguiente análisis."""
    return prompts_ia.guardar_version(conexion, usuario, clave, entrada.instrucciones, entrada.nota)


@router.post("/prompts-ia/{clave}/sistema", response_model=PromptIA, tags=["prompts de IA"])
def usar_prompt_del_sistema(clave: str, _: AdministradorDep, conexion: ConexionDep) -> dict[str, Any]:
    """Vuelve a usar el prompt que trae el sistema; la versión del administrador queda en el historial."""
    return prompts_ia.usar_texto_sistema(conexion, clave)


@router.post("/prompts-ia/{clave}/versiones/{prompt_id}/activar", response_model=PromptIA, tags=["prompts de IA"])
def activar_version_prompt(clave: str, prompt_id: int, _: AdministradorDep, conexion: ConexionDep) -> dict[str, Any]:
    """Vuelve a usar una versión anterior del prompt."""
    return prompts_ia.activar_version(conexion, clave, prompt_id)
