"""Esquemas Pydantic v2 para la extracción AST y el reporte QMOOD en Java."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Literal

from pydantic import BaseModel, Field


class FieldInfo(BaseModel):
    """Representa un atributo declarado dentro de una clase o interfaz Java."""

    name: str
    type_name: str
    referenced_types: list[str] = Field(default_factory=list)
    visibility: Literal["public", "protected", "private", "package"] = "package"
    is_static: bool = False
    is_final: bool = False


class MethodInfo(BaseModel):
    """Representa un método declarado en una clase o interfaz Java."""

    name: str
    return_type: str = "void"
    referenced_return_types: list[str] = Field(default_factory=list)
    param_types: list[str] = Field(default_factory=list)
    referenced_param_types: list[str] = Field(default_factory=list)
    visibility: Literal["public", "protected", "private", "package"] = "package"
    is_static: bool = False
    is_final: bool = False
    is_abstract: bool = False
    is_constructor: bool = False
    is_override: bool = False
    is_trivial_accessor: bool = False
    line_start: int = 0
    line_end: int = 0


class ClassMetrics(BaseModel):
    """Métricas QMOOD de Nivel 3 calculadas por clase."""

    dam: float = 0.0
    dcc: int = 0
    cam: float = 0.0
    moa: int = 0
    mfa: float = 0.0
    nop: int = 0
    cis: int = 0
    nom: int = 0


class ClassExtraction(BaseModel):
    """Resultado de la extracción AST en dos pasadas para una clase o interfaz."""

    name: str
    kind: Literal["class", "interface", "abstract_class"] = "class"
    file_path: str
    superclass: str | None = None
    super_interfaces: list[str] = Field(default_factory=list)
    fields: list[FieldInfo] = Field(default_factory=list)
    methods: list[MethodInfo] = Field(default_factory=list)
    source_code: str = ""
    metrics: ClassMetrics = Field(default_factory=ClassMetrics)
    is_anemic: bool = False
    uses_instanceof: bool = False
    instanceof_lines: list[int] = Field(default_factory=list)


class ProjectL3(BaseModel):
    """Las 11 métricas QMOOD de Nivel 3 agregadas a nivel de proyecto."""

    dsc: int = 0
    dam: float = 0.0
    dcc: float = 0.0
    cam: float = 0.0
    moa: float = 0.0
    mfa: float = 0.0
    nop: float = 0.0
    cis: float = 0.0
    nom: float = 0.0
    noh: int = 0
    ana: float = 0.0


class QualityL1(BaseModel):
    """Los 6 atributos de calidad de Nivel 1 de la matriz oficial QMOOD."""

    reutilizacion: float = 0.0
    flexibilidad: float = 0.0
    comprensibilidad: float = 0.0
    funcionalidad: float = 0.0
    extensibilidad: float = 0.0
    efectividad: float = 0.0


class GlobalIndices(BaseModel):
    """Índices compuestos globales del proyecto."""

    oqi: float = 0.0
    tdpi: float = 0.0


class PillarAlert(BaseModel):
    """Alerta pedagógica ante antipatrones o puntos ciegos detectados."""

    id: str
    severity: Literal["info", "warning", "critical"] = "warning"
    pillar: str
    title: str
    detail: str
    affected_classes: list[str] = Field(default_factory=list)


class PillarScore(BaseModel):
    """Evaluación normalizada (0 a 10) de un pilar de la POO."""

    id: Literal["abstraction", "encapsulation", "inheritance", "polymorphism"]
    name: str
    score: float = Field(ge=0.0, le=10.0)
    # «Sin evidencia» (modelo del Hito 3, sección 4.4): la entrega no usa la técnica; no es un error.
    level: Literal["Deficiente", "En desarrollo", "Satisfactorio", "Sin evidencia"]
    # Puntaje desde el que el pilar es Satisfactorio (umbral propio de cada pilar, escala 0-10).
    threshold: float = Field(default=7.0, ge=0.0, le=10.0)
    metrics_used: list[str] = Field(default_factory=list)
    l1_attributes: list[str] = Field(default_factory=list)
    alerts: list[PillarAlert] = Field(default_factory=list)


class CTDimension(BaseModel):
    """Evaluación normalizada (0 a 10) de una dimensión de Pensamiento Computacional."""

    id: Literal["decomposition", "ct_abstraction", "generalization"]
    name: str
    score: float = Field(ge=0.0, le=10.0)
    level: Literal["Deficiente", "En desarrollo", "Satisfactorio"]
    evidence: str
    reference: str


class SonarIssue(BaseModel):
    """Hallazgo abierto reportado por SonarQube Cloud, ubicado por archivo y línea."""

    rule: str = ""
    severity: str | None = None
    type: str | None = None
    message: str = ""
    file: str = ""
    line: int | None = None


class SonarMetrics(BaseModel):
    """Métricas estáticas seleccionadas del endpoint ``/api/measures/component``."""

    complexity: int | None = None
    cognitive_complexity: int | None = None
    code_smells: int | None = None
    sqale_index: int | None = None
    sqale_rating: str | None = None
    duplicated_lines_density: float | None = None
    bugs: int | None = None
    vulnerabilities: int | None = None
    security_hotspots: int | None = None
    ncloc: int | None = None


class SonarReport(BaseModel):
    """Resultado tolerante a fallos del análisis complementario con SonarQube Cloud."""

    status: Literal["ok", "unavailable"] = "ok"
    branch: str | None = None
    error: str | None = None
    metrics: SonarMetrics = Field(default_factory=SonarMetrics)
    issues: list[SonarIssue] = Field(default_factory=list)


class ProjectReport(BaseModel):
    """Reporte completo generado por el motor QMOOD."""

    source_name: str
    analyzed_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    total_files: int = 0
    parse_errors: list[str] = Field(default_factory=list)
    classes: list[ClassExtraction] = Field(default_factory=list)
    l3: ProjectL3 = Field(default_factory=ProjectL3)
    l3_normalized: dict[str, float] = Field(default_factory=dict)
    l1: QualityL1 = Field(default_factory=QualityL1)
    indices: GlobalIndices = Field(default_factory=GlobalIndices)
    pillars: list[PillarScore] = Field(default_factory=list)
    # Nivel global (Hito 3, sección 4.3): promedio de los 4 pilares en escala 0-10.
    overall_score: float = Field(default=0.0, ge=0.0, le=10.0)
    overall_level: Literal["Deficiente", "En desarrollo", "Satisfactorio"] = "Deficiente"
    # Valores de referencia del equipo usados para normalizar cada métrica L3.
    l3_references: dict[str, float] = Field(default_factory=dict)
    ct_dimensions: list[CTDimension] = Field(default_factory=list)
    alerts: list[PillarAlert] = Field(default_factory=list)
    sonar: SonarReport | None = None
