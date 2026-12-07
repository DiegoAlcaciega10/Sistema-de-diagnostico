"""Esquemas públicos del reporte de diagnóstico.

Los modelos canónicos viven en ``qmood_java_analyzer.schemas`` junto a ``ProjectReport``;
este módulo los reexporta para que la capa API dependa de un único punto de importación.
"""

from __future__ import annotations

from qmood_java_analyzer.schemas import (
    ProjectReport,
    SonarIssue,
    SonarMetrics,
    SonarReport,
)

__all__ = [
    "ProjectReport",
    "SonarIssue",
    "SonarMetrics",
    "SonarReport",
]
