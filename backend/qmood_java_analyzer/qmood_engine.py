"""Motor de cálculo QMOOD (Bansiya & Davis, 2002; Sofronas et al., 2023).

Calcula las 11 métricas L3, los 6 atributos L1 mediante matriz L12 en
``pandas``/``numpy``, los índices globales (OQI, TDPI), los 4 pilares de la
POO y las 3 dimensiones de Pensamiento Computacional con alertas pedagógicas.
"""

from __future__ import annotations

from decimal import ROUND_HALF_UP, Decimal
from typing import Literal

import numpy as np
import pandas as pd

from .java_parser import ParseBundle, SymbolEntry
from .schemas import (
    CTDimension,
    ClassExtraction,
    GlobalIndices,
    PillarAlert,
    PillarScore,
    ProjectL3,
    ProjectReport,
    QualityL1,
)

DEFAULT_REFERENCES: dict[str, float] = {
    "dsc": 24.0,
    "dam": 1.0,
    "dcc": 8.0,
    "cam": 1.0,
    "moa": 5.0,
    "mfa": 1.0,
    "nop": 8.0,
    "cis": 18.0,
    "nom": 26.0,
    "noh": 6.0,
    "ana": 4.0,
}

INVERTED_L3 = {"dcc", "nom"}

L3_ORDER = ["dsc", "dam", "dcc", "cam", "moa", "mfa", "nop", "cis", "nom", "noh", "ana"]

# Matriz oficial L12 de Bansiya & Davis (2002) / SQMetrics (2023)
L12_MATRIX = pd.DataFrame(
    {
        "dsc": [0.50, 0.00, -0.33, 0.22, 0.00, 0.00],
        "dam": [0.00, 0.25, 0.33, 0.00, 0.00, 0.20],
        "dcc": [-0.25, -0.25, -0.33, 0.00, -0.50, 0.00],
        "cam": [0.25, 0.00, 0.33, 0.12, 0.00, 0.00],
        "moa": [0.00, 0.50, 0.00, 0.00, 0.00, 0.20],
        "mfa": [0.00, 0.00, 0.00, 0.00, 0.50, 0.20],
        "nop": [0.00, 0.50, -0.33, 0.22, 0.50, 0.20],
        "cis": [0.50, 0.00, 0.00, 0.22, 0.00, 0.00],
        "nom": [0.00, 0.00, -0.33, 0.00, 0.00, 0.00],
        "noh": [0.00, 0.00, 0.00, 0.22, 0.00, 0.00],
        "ana": [0.00, 0.00, -0.33, 0.00, 0.50, 0.20],
    },
    index=[
        "reutilizacion",
        "flexibilidad",
        "comprensibilidad",
        "funcionalidad",
        "extensibilidad",
        "efectividad",
    ],
)

PILLAR_CONFIG: list[dict[str, object]] = [
    {
        "id": "abstraction",
        "name": "Abstracción",
        "metrics": ["ana", "cam"],
        "l1": ["comprensibilidad", "funcionalidad"],
    },
    {
        "id": "encapsulation",
        "name": "Encapsulación",
        "metrics": ["dam"],
        "l1": ["flexibilidad", "comprensibilidad"],
    },
    {
        "id": "inheritance",
        "name": "Herencia",
        "metrics": ["mfa", "noh"],
        "l1": ["reutilizacion", "extensibilidad"],
    },
    {
        "id": "polymorphism",
        "name": "Polimorfismo",
        "metrics": ["nop"],
        "l1": ["extensibilidad", "efectividad"],
    },
]


# Umbrales del modelo diagnóstico del Hito 3 (sección 4.3), llevados a escala 0-10:
# (desde Satisfactorio, desde En desarrollo). Por debajo del segundo es Deficiente.
PILLAR_THRESHOLDS: dict[str, tuple[float, float]] = {
    "abstraction": (6.5, 5.0),
    "encapsulation": (7.0, 5.5),
    "inheritance": (6.0, 4.5),
    "polymorphism": (5.8, 4.3),
}
# Nivel global: promedio de los 4 pilares (Satisfactorio desde 7.5, En desarrollo desde 5.5).
GLOBAL_THRESHOLDS: tuple[float, float] = (7.5, 5.5)


def _redondear(valor: float) -> float:
    """Redondeo a 2 decimales «hacia arriba en el 5», igual que PostgreSQL (migración 006)."""
    return float(Decimal(str(valor)).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP))


def _classify_with(
    score: float, thresholds: tuple[float, float]
) -> Literal["Deficiente", "En desarrollo", "Satisfactorio"]:
    satisfactorio, desarrollo = thresholds
    if score >= satisfactorio:
        return "Satisfactorio"
    if score >= desarrollo:
        return "En desarrollo"
    return "Deficiente"


def _classify_level(score: float) -> Literal["Deficiente", "En desarrollo", "Satisfactorio"]:
    """Niveles de pensamiento computacional (0-10): el Hito 3 no define umbrales, se usan 7 y 4."""
    if score >= 7.0:
        return "Satisfactorio"
    if score >= 4.0:
        return "En desarrollo"
    return "Deficiente"


class QmoodEngine:
    """Calcula métricas QMOOD, índices globales y diagnóstico pedagógico."""

    def __init__(self, references: dict[str, float] | None = None) -> None:
        self.references = {**DEFAULT_REFERENCES, **(references or {})}

    def compute(self, bundle: ParseBundle) -> ProjectReport:
        """Ejecuta el cálculo completo QMOOD a partir del resultado del parser."""
        classes = bundle.classes
        symbol_table = bundle.symbol_table

        l3 = self._compute_l3(classes, symbol_table)
        l1 = self._compute_l1(l3)
        l3_norm = self._normalize_l3(l3)

        oqi = round(
            l1.reutilizacion
            + l1.flexibilidad
            + l1.comprensibilidad
            + l1.funcionalidad
            + l1.extensibilidad
            + l1.efectividad,
            4,
        )
        tdpi = round(float(sum(l3_norm.values())), 4)
        indices = GlobalIndices(oqi=oqi, tdpi=tdpi)

        alerts = self._generate_alerts(classes, l3)
        pillars = self._evaluate_pillars(l3_norm, alerts, l3)
        ct_dimensions = self._evaluate_ct(l3_norm, l3)
        overall_score = _redondear(float(np.mean([p.score for p in pillars]))) if pillars else 0.0

        return ProjectReport(
            source_name=bundle.source_name,
            total_files=bundle.total_files,
            parse_errors=bundle.parse_errors,
            classes=classes,
            l3=l3,
            l3_normalized=l3_norm,
            l1=l1,
            indices=indices,
            pillars=pillars,
            overall_score=overall_score,
            overall_level=_classify_with(overall_score, GLOBAL_THRESHOLDS),
            l3_references={k: float(self.references[k]) for k in L3_ORDER},
            ct_dimensions=ct_dimensions,
            alerts=alerts,
        )

    def _compute_l3(
        self,
        classes: list[ClassExtraction],
        symbol_table: dict[str, SymbolEntry],
    ) -> ProjectL3:
        """Calcula las 11 métricas de Nivel 3 (proyecto + promedios de clase)."""
        dsc = len(symbol_table)
        if dsc == 0 or not classes:
            return ProjectL3()

        df = pd.DataFrame([c.metrics.model_dump() for c in classes])
        means = df.mean(numeric_only=True)
        sums = df.sum(numeric_only=True)

        noh = self._compute_noh(symbol_table)
        ana = self._compute_ana(symbol_table, dsc)

        # SQMetrics (p. 19, Tabla 8): NOP, CIS y NOM se agregan por suma; el resto por promedio.
        return ProjectL3(
            dsc=dsc,
            dam=round(float(means["dam"]), 4),
            dcc=round(float(means["dcc"]), 4),
            cam=round(float(means["cam"]), 4),
            moa=round(float(means["moa"]), 4),
            mfa=round(float(means["mfa"]), 4),
            nop=round(float(sums["nop"]), 4),
            cis=round(float(sums["cis"]), 4),
            nom=round(float(sums["nom"]), 4),
            noh=noh,
            ana=ana,
        )

    def _parents_in_project(
        self,
        name: str,
        symbol_table: dict[str, SymbolEntry],
    ) -> list[str]:
        """Obtiene los padres directos (superclase o interfaces) dentro del proyecto."""
        entry = symbol_table[name]
        parents: list[str] = []
        if entry.superclass and entry.superclass in symbol_table:
            parents.append(entry.superclass)
        for iface in entry.super_interfaces:
            if iface in symbol_table and iface not in parents:
                parents.append(iface)
        return parents

    def _compute_noh(self, symbol_table: dict[str, SymbolEntry]) -> int:
        """Número de clases/interfaces raíz con al menos un descendiente directo."""
        children_count: dict[str, int] = {name: 0 for name in symbol_table}
        has_parent: dict[str, bool] = {}

        for name in symbol_table:
            parents = self._parents_in_project(name, symbol_table)
            has_parent[name] = len(parents) > 0
            for p in parents:
                children_count[p] += 1

        return sum(
            1 for name in symbol_table if not has_parent[name] and children_count[name] > 0
        )

    def _compute_ana(self, symbol_table: dict[str, SymbolEntry], dsc: int) -> float:
        """Promedio de ancestros (DIT) dividido entre DSC (SQMetrics p. 10, 13 y Tabla 3).

        En Java toda clase hereda implícitamente de ``java.lang.Object`` (DIT base = 1);
        las interfaces sin superinterfaces en el proyecto tienen base 0.
        """
        if dsc == 0:
            return 0.0

        def avg_ancestors_for(node: str, visiting: set[str]) -> float:
            parents = [p for p in self._parents_in_project(node, symbol_table) if p not in visiting]
            if not parents:
                return 0.0 if symbol_table[node].kind == "interface" else 1.0
            path_lengths = [1.0 + avg_ancestors_for(p, visiting | {node}) for p in parents]
            return float(np.mean(path_lengths))

        total = sum(avg_ancestors_for(name, set()) for name in symbol_table)
        return round(total / dsc, 4)

    def _compute_l1(self, l3: ProjectL3) -> QualityL1:
        """Multiplica el vector L3 por la matriz oficial L12."""
        l3_dict = l3.model_dump()
        vector = np.array([float(l3_dict[col]) for col in L3_ORDER], dtype=float)
        scores = L12_MATRIX[L3_ORDER].to_numpy(dtype=float) @ vector
        names = list(L12_MATRIX.index)
        mapped = {name: round(float(val), 4) for name, val in zip(names, scores)}
        return QualityL1(**mapped)

    def _normalize_l3(self, l3: ProjectL3) -> dict[str, float]:
        """Normaliza cada métrica L3 al rango [0, 1] respecto a su valor de referencia."""
        l3_dict = l3.model_dump()
        normalized: dict[str, float] = {}
        for metric_id in L3_ORDER:
            ref = self.references.get(metric_id, 1.0)
            ratio = float(np.clip(float(l3_dict[metric_id]) / ref, 0.0, 1.0)) if ref > 0 else 0.0
            if metric_id in INVERTED_L3:
                ratio = 1.0 - ratio
            normalized[metric_id] = round(ratio, 4)
        return normalized

    def _generate_alerts(
        self,
        classes: list[ClassExtraction],
        l3: ProjectL3,
    ) -> list[PillarAlert]:
        """Detecta antipatrones y puntos ciegos pedagógicos."""
        alerts: list[PillarAlert] = []

        anemic = [c.name for c in classes if c.is_anemic]
        if anemic:
            alerts.append(
                PillarAlert(
                    id="anemic-classes",
                    severity="warning",
                    pillar="encapsulation",
                    title="Encapsulación superficial (clases anémicas)",
                    detail=(
                        "El 100 % de los métodos propios son getters o setters triviales de una "
                        "sola sentencia sin lógica de dominio ni validación de invariantes."
                    ),
                    affected_classes=anemic,
                )
            )

        instanceof_classes = [c.name for c in classes if c.uses_instanceof]
        if instanceof_classes:
            alerts.append(
                PillarAlert(
                    id="instanceof-dispatch",
                    severity="critical" if l3.nop == 0 else "warning",
                    pillar="polymorphism",
                    title="Uso de instanceof en lugar de despacho polimórfico",
                    detail=(
                        "Se detectaron verificaciones explícitas de tipo con instanceof; "
                        "conviene delegar el comportamiento mediante métodos polimórficos."
                    ),
                    affected_classes=instanceof_classes,
                )
            )

        high_dcc = [c.name for c in classes if c.metrics.dcc > self.references["dcc"]]
        if high_dcc:
            alerts.append(
                PillarAlert(
                    id="high-coupling",
                    severity="warning",
                    pillar="encapsulation",
                    title="Acoplamiento directo elevado (DCC)",
                    detail=(
                        f"Supera el umbral de referencia ({self.references['dcc']}), "
                        "reduciendo flexibilidad y comprensibilidad."
                    ),
                    affected_classes=high_dcc,
                )
            )

        if l3.dsc > 1 and l3.nop == 0 and not instanceof_classes:
            alerts.append(
                PillarAlert(
                    id="no-polymorphism",
                    severity="info",
                    pillar="polymorphism",
                    title="Sin métodos polimórficos detectados (NOP = 0)",
                    detail=(
                        "No se encontraron interfaces, métodos abstractos ni sobrescrituras "
                        "en la jerarquía del proyecto."
                    ),
                    affected_classes=[],
                )
            )

        return alerts

    def _evaluate_pillars(
        self,
        l3_norm: dict[str, float],
        alerts: list[PillarAlert],
        l3: ProjectL3 | None = None,
    ) -> list[PillarScore]:
        """Calcula puntaje (0-10) y nivel de cada pilar con los umbrales propios del Hito 3.

        «Sin evidencia» (Hito 3, sección 4.4): Herencia sin métodos heredados ni jerarquías
        (MFA = 0 y NOH = 0) o Polimorfismo sin métodos polimórficos (NOP = 0) y sin ``instanceof``.
        El puntaje sigue siendo 0 y cuenta así en el promedio global, pero no se presenta como error.
        """
        pillars: list[PillarScore] = []
        for cfg in PILLAR_CONFIG:
            pid = str(cfg["id"])
            metrics_used = list(cfg["metrics"])  # type: ignore[arg-type]
            l1_attrs = list(cfg["l1"])  # type: ignore[arg-type]
            raw_avg = float(np.mean([l3_norm[m] for m in metrics_used]))
            score = round(float(np.clip(raw_avg * 10.0, 0.0, 10.0)), 2)
            pillar_alerts = [a for a in alerts if a.pillar == pid]
            if pid == "encapsulation" and any(a.id == "anemic-classes" for a in pillar_alerts):
                score = round(score * 0.5, 2)
            if pid == "polymorphism" and (
                l3_norm["nop"] == 0.0 or any(a.id == "instanceof-dispatch" for a in pillar_alerts)
            ):
                score = 0.0
            umbrales = PILLAR_THRESHOLDS[pid]
            level: str = _classify_with(score, umbrales)
            usa_instanceof = any(a.id == "instanceof-dispatch" for a in pillar_alerts)
            if l3 is not None and pid == "inheritance" and l3.mfa == 0 and l3.noh == 0:
                level = "Sin evidencia"
            if l3 is not None and pid == "polymorphism" and l3.nop == 0 and not usa_instanceof:
                level = "Sin evidencia"
            pillars.append(
                PillarScore(
                    id=pid,  # type: ignore[arg-type]
                    name=str(cfg["name"]),
                    score=score,
                    level=level,  # type: ignore[arg-type]
                    threshold=umbrales[0],
                    metrics_used=metrics_used,
                    l1_attributes=l1_attrs,
                    alerts=pillar_alerts,
                )
            )
        return pillars

    def _evaluate_ct(
        self,
        l3_norm: dict[str, float],
        l3: ProjectL3,
    ) -> list[CTDimension]:
        """Evalúa las 3 dimensiones de Pensamiento Computacional en escala 0-10."""
        decomp_score = round(
            float(np.mean([l3_norm["dsc"], l3_norm["cis"], l3_norm["nom"]]) * 10.0), 2
        )
        abs_score = round(
            float(np.mean([l3_norm["ana"], l3_norm["mfa"], l3_norm["dam"]]) * 10.0), 2
        )
        gen_score = round(
            float(np.mean([l3_norm["nop"], l3_norm["mfa"], l3_norm["noh"]]) * 10.0), 2
        )

        return [
            CTDimension(
                id="decomposition",
                name="Descomposición",
                score=decomp_score,
                level=_classify_level(decomp_score),
                evidence=f"DSC={l3.dsc} clases, CIS promedio={l3.cis}, NOM promedio={l3.nom}.",
                reference="Separación modular de responsabilidades en clases e interfaces.",
            ),
            CTDimension(
                id="ct_abstraction",
                name="Abstracción PC",
                score=abs_score,
                level=_classify_level(abs_score),
                evidence=f"DAM={l3.dam}, MFA={l3.mfa}, ANA={l3.ana}.",
                reference="Ocultamiento de estado interno y generalización de contratos.",
            ),
            CTDimension(
                id="generalization",
                name="Reformulación / Generalización",
                score=gen_score,
                level=_classify_level(gen_score),
                evidence=f"NOP={l3.nop}, NOH={l3.noh}, MFA={l3.mfa}.",
                reference="Reutilización jerárquica y despacho polimórfico extensible.",
            ),
        ]
