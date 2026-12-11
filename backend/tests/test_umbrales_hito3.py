"""Umbrales por pilar, nivel global y «Sin evidencia» del modelo del Hito 3 (motor qmood-java-1.2)."""

from __future__ import annotations

from qmood_java_analyzer.qmood_engine import QmoodEngine, _classify_with, GLOBAL_THRESHOLDS, PILLAR_THRESHOLDS
from qmood_java_analyzer.schemas import PillarAlert, ProjectL3

L3_NORM_BASE = {"dsc": 0.5, "dam": 0.65, "dcc": 0.5, "cam": 0.6, "moa": 0.5, "mfa": 0.6, "nop": 0.6, "cis": 0.5,
                "nom": 0.5, "noh": 0.6, "ana": 0.7}


def _niveles(l3_norm: dict[str, float], l3: ProjectL3, alertas: list[PillarAlert] | None = None) -> dict[str, tuple[float, str, float]]:
    pilares = QmoodEngine()._evaluate_pillars(l3_norm, alertas or [], l3)
    return {p.id: (p.score, p.level, p.threshold) for p in pilares}


def test_cada_pilar_usa_su_umbral() -> None:
    niveles = _niveles(L3_NORM_BASE, ProjectL3(dsc=2, mfa=0.5, noh=1, nop=2))
    # Abstracción (ANA .7 + CAM .6)/2 = 6.5 -> Satisfactorio con umbral 6.5
    assert niveles["abstraction"] == (6.5, "Satisfactorio", 6.5)
    # Encapsulación DAM .65 = 6.5 -> En desarrollo (Satisfactorio desde 7.0)
    assert niveles["encapsulation"] == (6.5, "En desarrollo", 7.0)
    # Herencia 6.0 -> Satisfactorio (umbral 6.0); Polimorfismo 6.0 -> Satisfactorio (umbral 5.8)
    assert niveles["inheritance"][1:] == ("Satisfactorio", 6.0)
    assert niveles["polymorphism"][1:] == ("Satisfactorio", 5.8)
    assert _classify_with(4.29, PILLAR_THRESHOLDS["polymorphism"]) == "Deficiente"
    assert _classify_with(4.3, PILLAR_THRESHOLDS["polymorphism"]) == "En desarrollo"


def test_sin_evidencia_en_herencia_y_polimorfismo() -> None:
    norm = {**L3_NORM_BASE, "mfa": 0.0, "noh": 0.0, "nop": 0.0}
    niveles = _niveles(norm, ProjectL3(dsc=1, mfa=0, noh=0, nop=0))
    assert niveles["inheritance"][:2] == (0.0, "Sin evidencia")
    assert niveles["polymorphism"][:2] == (0.0, "Sin evidencia")
    # Con instanceof sí hay evidencia de un problema: Deficiente.
    alerta = PillarAlert(id="instanceof-dispatch", pillar="polymorphism", title="t", detail="d")
    assert _niveles(norm, ProjectL3(dsc=1, nop=0), [alerta])["polymorphism"][1] == "Deficiente"


def test_nivel_global() -> None:
    assert _classify_with(7.5, GLOBAL_THRESHOLDS) == "Satisfactorio"
    assert _classify_with(7.49, GLOBAL_THRESHOLDS) == "En desarrollo"
    assert _classify_with(5.5, GLOBAL_THRESHOLDS) == "En desarrollo"
    assert _classify_with(5.49, GLOBAL_THRESHOLDS) == "Deficiente"
