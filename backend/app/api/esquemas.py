"""Modelos de entrada y salida de la API."""

from __future__ import annotations

from datetime import datetime
from typing import Any, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field

PATRON_CORREO = r"^[^@\s]+@[^@\s]+\.[^@\s]+$"
Rol = Literal["administrador", "docente"]


class _Entrada(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class InicioSesion(_Entrada):
    correo: str = Field(min_length=3, max_length=254, pattern=PATRON_CORREO)
    contrasena: str = Field(min_length=1, max_length=200)


class NuevoUsuario(_Entrada):
    nombre: str = Field(min_length=1, max_length=120)
    correo: str = Field(min_length=3, max_length=254, pattern=PATRON_CORREO)
    contrasena: str = Field(min_length=10, max_length=200)
    rol: Rol
    activo: bool = True


class CambiosUsuario(_Entrada):
    nombre: Optional[str] = Field(default=None, min_length=1, max_length=120)
    correo: Optional[str] = Field(default=None, min_length=3, max_length=254, pattern=PATRON_CORREO)
    rol: Optional[Rol] = None
    activo: Optional[bool] = None
    contrasena: Optional[str] = Field(default=None, min_length=10, max_length=200)


class Usuario(BaseModel):
    id: int
    nombre: str
    correo: str
    rol: Rol
    activo: bool
    creado_en: datetime


class Sesion(BaseModel):
    token: str
    tipo: Literal["Bearer"] = "Bearer"
    expira_en: datetime
    usuario: Usuario


class Salud(BaseModel):
    estado: Literal["ok", "degradado"]
    base_datos: bool


PATRON_NRC = r"^[A-Za-z0-9]{1,10}$"
PATRON_PERIODO = r"^[0-9]{4}-[A-Z0-9]{1,4}$"


class NuevoGrupo(_Entrada):
    nrc: str = Field(pattern=PATRON_NRC)
    periodo: str = Field(pattern=PATRON_PERIODO)
    asignatura: str = Field(min_length=1, max_length=150)


class CambiosGrupo(_Entrada):
    nrc: Optional[str] = Field(default=None, pattern=PATRON_NRC)
    periodo: Optional[str] = Field(default=None, pattern=PATRON_PERIODO)
    asignatura: Optional[str] = Field(default=None, min_length=1, max_length=150)


class Grupo(BaseModel):
    id: int
    nrc: str
    periodo: str
    asignatura: str
    docente_id: int
    docente_nombre: str
    total_estudiantes: int
    creado_en: datetime


class UltimoAnalisis(BaseModel):
    id: int
    entrega_id: int
    nombre_archivo: str
    analizado_en: datetime
    reporte: dict[str, Any]


class Estudiante(BaseModel):
    id: int
    grupo_id: int
    nombre: str
    correo: Optional[str]
    ultimo_analisis: Optional[UltimoAnalisis]


class ArchivoFuente(BaseModel):
    ruta: str
    contenido: str
    lineas: int
