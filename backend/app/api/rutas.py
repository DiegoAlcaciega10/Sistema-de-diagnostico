"""Rutas de la API: salud, autenticación, cuentas, grupos, estudiantes y análisis QMOOD de entregas Java."""

from __future__ import annotations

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
    NuevoUsuario,
    Salud,
    Sesion,
    Usuario,
)
from app.db import Fila
from app.servicios import analisis, autenticacion, grupos, usuarios
from app.servicios.errores import ErrorServicio

router = APIRouter(prefix="/api")


@router.get("/salud", response_model=Salud, tags=["sistema"])
def salud(conexion: ConexionDep) -> Salud | JSONResponse:
    """Comprueba que el backend se comunica con PostgreSQL."""
    try:
        conexion.execute("SELECT 1")
    except Exception:  # noqa: BLE001 - el chequeo informa el estado sin propagar el error.
        contenido = Salud(estado="degradado", base_datos=False).model_dump()
        return JSONResponse(contenido, status_code=status.HTTP_503_SERVICE_UNAVAILABLE)
    return Salud(estado="ok", base_datos=True)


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
    config: ConfigDep,
    archivo: Annotated[UploadFile, File(description="Archivo .java o proyecto .zip")],
    include_sonar: Annotated[bool, Query(description="Complementa el análisis con SonarQube Cloud")] = False,
) -> dict[str, Any]:
    """Devuelve el reporte QMOOD de un archivo sin guardarlo (vista previa). Requiere sesión."""
    nombre, contenido = _leer_carga(archivo)
    gemini = config.gemini if config.gemini.api_key else None
    return analisis.analizar(nombre, contenido, config.sonar if include_sonar else None, gemini).reporte
