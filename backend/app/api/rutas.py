"""Rutas de la API: salud, autenticación y gestión de cuentas."""

from __future__ import annotations

import io
import tempfile
import uuid
import zipfile
from pathlib import Path

from fastapi import APIRouter, File, HTTPException, Query, Response, UploadFile, status
from fastapi.responses import JSONResponse

from app.api.dependencias import AdministradorDep, ConexionDep, ConfigDep, UsuarioActualDep
from app.api.esquemas import CambiosUsuario, InicioSesion, NuevoUsuario, Salud, Sesion, Usuario
from app.config import Configuracion
from app.db import Fila
from app.schemas import ProjectReport, SonarReport
from app.servicios import autenticacion, usuarios
from app.sonarcloud_service import analyze_with_sonarcloud
from qmood_java_analyzer import JavaParser, QmoodEngine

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


def _extraer_entrada(directorio: Path, nombre: str, contenido: bytes) -> None:
    """Escribe el archivo subido en el directorio temporal, expandiendo ZIP sin path traversal."""
    nombre_seguro = Path(nombre).name or "proyecto.java"
    if nombre_seguro.lower().endswith(".zip"):
        with zipfile.ZipFile(io.BytesIO(contenido)) as zf:
            raiz = directorio.resolve()
            for info in zf.infolist():
                if info.is_dir():
                    continue
                destino = (directorio / info.filename).resolve()
                if raiz not in destino.parents:
                    continue
                destino.parent.mkdir(parents=True, exist_ok=True)
                destino.write_bytes(zf.read(info))
        return
    (directorio / nombre_seguro).write_bytes(contenido)


async def _analizar_entrada(
    archivo: UploadFile,
    config: Configuracion,
    include_sonar: bool,
) -> ProjectReport:
    """Calcula QMOOD de inmediato y, opcionalmente, complementa con SonarQube Cloud."""
    nombre = archivo.filename or "proyecto.java"
    contenido = await archivo.read()
    if not contenido:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="El archivo enviado está vacío.",
        )
    if not nombre.lower().endswith((".java", ".zip")):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Formato no soportado. Sube un archivo .java o .zip.",
        )

    with tempfile.TemporaryDirectory(prefix="qmood-") as temporal:
        directorio = Path(temporal)
        try:
            _extraer_entrada(directorio, nombre, contenido)
        except zipfile.BadZipFile as exc:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"No se pudo leer el archivo ZIP: {exc}",
            ) from exc

        try:
            bundle = JavaParser().parse_source(directorio)
        except Exception as exc:  # noqa: BLE001
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"No se pudo analizar el código Java: {exc}",
            ) from exc

        reporte = QmoodEngine().compute(bundle)

        if include_sonar:
            resultado = await analyze_with_sonarcloud(
                str(directorio), uuid.uuid4().hex[:12], config.sonar
            )
            reporte.sonar = SonarReport.model_validate(resultado)

        return reporte


@router.post("/analizar", response_model=ProjectReport, tags=["análisis"])
async def analizar_codigo_java(
    config: ConfigDep,
    archivo: UploadFile = File(...),
    include_sonar: bool = Query(False, description="Complementa el reporte con SonarQube Cloud."),
) -> ProjectReport:
    """Analiza un archivo .java o proyecto .zip y devuelve el reporte QMOOD."""
    return await _analizar_entrada(archivo, config, include_sonar)


@router.post("/v1/analyze", response_model=ProjectReport, tags=["analysis"])
async def analizar_codigo_java_v1(
    config: ConfigDep,
    archivo: UploadFile = File(...),
    include_sonar: bool = Query(True, description="Complementa el reporte con SonarQube Cloud."),
) -> ProjectReport:
    """Endpoint v1: QMOOD inmediato más SonarQube Cloud opcional sobre un directorio temporal."""
    return await _analizar_entrada(archivo, config, include_sonar)


@router.post("/v1/evaluations", response_model=ProjectReport, tags=["analysis"])
async def crear_evaluacion_efimera(
    config: ConfigDep,
    archivo: UploadFile = File(...),
    include_sonar: bool = Query(True, description="Complementa el reporte con SonarQube Cloud."),
) -> ProjectReport:
    """Evalúa sin persistencia; no crea entregas ni escribe resultados en una base de datos."""
    return await _analizar_entrada(archivo, config, include_sonar)


@router.get("/v1/evaluations/{entrega_id}", tags=["analysis"])
def obtener_evaluacion_efimera(entrega_id: str) -> None:
    """La recuperación se habilitará cuando el proyecto incorpore persistencia."""
    raise HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail="Las evaluaciones son efimeras y no se guardan todavia.",
    )
