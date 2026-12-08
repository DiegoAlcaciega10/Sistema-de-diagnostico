"""Monitor ligero en memoria para exponer salud e historial en tiempo real a Grafana.

No requiere Prometheus ni librerías externas: mide memoria RAM y CPU del proceso
con la biblioteca estándar de Python, registra latencias y peticiones por tipo de
ruta, y guarda los últimos 120 muestreos para que Grafana grafique series de tiempo,
medidores circulares, sparklines y barras apiladas vía Infinity.
"""

from __future__ import annotations

import ctypes
import os
import threading
import time
from collections import deque
from datetime import datetime, timezone
from typing import Any

MAX_PUNTOS = 120


def _memoria_proceso_mb() -> float:
    """Devuelve la memoria residente (RSS) del proceso Python en MB sin dependencias externas."""
    if os.name == "nt":
        try:
            class PROCESS_MEMORY_COUNTERS(ctypes.Structure):
                _fields_ = [
                    ("cb", ctypes.c_ulong),
                    ("PageFaultCount", ctypes.c_ulong),
                    ("PeakWorkingSetSize", ctypes.c_size_t),
                    ("WorkingSetSize", ctypes.c_size_t),
                    ("QuotaPeakPagedPoolUsage", ctypes.c_size_t),
                    ("QuotaPagedPoolUsage", ctypes.c_size_t),
                    ("QuotaPeakNonPagedPoolUsage", ctypes.c_size_t),
                    ("QuotaNonPagedPoolUsage", ctypes.c_size_t),
                    ("PagefileUsage", ctypes.c_size_t),
                    ("PeakPagefileUsage", ctypes.c_size_t),
                ]

            counters = PROCESS_MEMORY_COUNTERS()
            counters.cb = ctypes.sizeof(PROCESS_MEMORY_COUNTERS)
            get_proc = ctypes.windll.kernel32.GetCurrentProcess
            get_proc.restype = ctypes.c_void_p
            get_mem = ctypes.windll.psapi.GetProcessMemoryInfo
            get_mem.argtypes = [ctypes.c_void_p, ctypes.c_void_p, ctypes.c_ulong]
            get_mem.restype = ctypes.c_bool
            if get_mem(get_proc(), ctypes.byref(counters), counters.cb):
                return round(counters.WorkingSetSize / (1024 * 1024), 2)
        except Exception:  # noqa: BLE001
            pass
    return 0.0


def _categoria_ruta(ruta: str) -> str:
    if ruta.startswith("/api/auth"):
        return "auth"
    if ruta.startswith("/api/grupos") or ruta.startswith("/api/estudiantes"):
        return "grupos"
    if ruta.startswith("/api/analizar") or ruta.startswith("/api/entregas"):
        return "analisis"
    return "otros"


class MonitorSalud:
    """Acumula telemetría operativa de salud del backend en un buffer circular."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._inicio = time.monotonic()
        self._ultimo_wall = time.monotonic()
        self._ultimo_cpu = time.process_time()
        self._peticiones = 0
        self._errores = 0
        self._errores_gemini = 0
        self._errores_sonar = 0
        self._gemini_ultimo_ok: bool | None = None
        self._sonar_ultimo_ok: bool | None = None
        self._latencia_gemini_ms = 0.0
        self._latencia_sonar_ms = 0.0
        self._por_ruta = {"auth": 0, "grupos": 0, "analisis": 0, "otros": 0}
        self._latencias_recientes: deque[float] = deque(maxlen=50)
        self._historial: deque[dict[str, Any]] = deque(maxlen=MAX_PUNTOS)

    def _cpu_pct_unlocked(self) -> float:
        ahora_wall = time.monotonic()
        ahora_cpu = time.process_time()
        delta_wall = max(0.001, ahora_wall - self._ultimo_wall)
        delta_cpu = max(0.0, ahora_cpu - self._ultimo_cpu)
        self._ultimo_wall = ahora_wall
        self._ultimo_cpu = ahora_cpu
        cores = os.cpu_count() or 1
        return round(min(100.0, (delta_cpu / (delta_wall * cores)) * 100.0), 2)

    def registrar_peticion(self, status_code: int, duracion_ms: float, ruta: str = "") -> None:
        categoria = _categoria_ruta(ruta)
        with self._lock:
            self._peticiones += 1
            self._por_ruta[categoria] = self._por_ruta.get(categoria, 0) + 1
            if status_code >= 400:
                self._errores += 1
            self._latencias_recientes.append(round(duracion_ms, 2))

    def registrar_gemini(self, *, ok: bool, duracion_ms: float = 0.0) -> None:
        """Registra el resultado real de la última llamada a Gemini (sin llamadas activas extra)."""
        with self._lock:
            self._gemini_ultimo_ok = ok
            self._latencia_gemini_ms = round(max(0.0, duracion_ms), 2)
            if not ok:
                self._errores_gemini += 1
                self._errores += 1

    def registrar_sonar(self, *, ok: bool, duracion_ms: float = 0.0) -> None:
        """Registra el resultado real de la última llamada a SonarCloud."""
        with self._lock:
            self._sonar_ultimo_ok = ok
            self._latencia_sonar_ms = round(max(0.0, duracion_ms), 2)
            if not ok:
                self._errores_sonar += 1
                self._errores += 1

    def registrar_muestra(
        self,
        *,
        base_datos: bool,
        latencia_bd_ms: float | None,
        gemini_configurado: bool,
        sonar_configurado: bool,
    ) -> dict[str, Any]:
        ahora = datetime.now(timezone.utc)
        mem_mb = _memoria_proceso_mb()
        with self._lock:
            uptime_min = round((time.monotonic() - self._inicio) / 60.0, 2)
            cpu_pct = self._cpu_pct_unlocked()
            latencia_api = (
                round(sum(self._latencias_recientes) / len(self._latencias_recientes), 2)
                if self._latencias_recientes
                else 0.0
            )
            latencia_max = round(max(self._latencias_recientes), 2) if self._latencias_recientes else 0.0
            gemini_activo = gemini_configurado and (self._gemini_ultimo_ok is not False)
            sonar_activo = sonar_configurado and (self._sonar_ultimo_ok is not False)
            punto = {
                "timestamp": ahora.isoformat(),
                "estado_num": 1 if base_datos else 0,
                "bd_num": 1 if base_datos else 0,
                "gemini_num": 1 if gemini_activo else 0,
                "sonar_num": 1 if sonar_activo else 0,
                "latencia_bd_ms": latencia_bd_ms if latencia_bd_ms is not None else 0.0,
                "latencia_api_ms": latencia_api,
                "latencia_max_ms": latencia_max,
                "latencia_gemini_ms": self._latencia_gemini_ms,
                "latencia_sonar_ms": self._latencia_sonar_ms,
                "memoria_mb": mem_mb,
                "cpu_pct": cpu_pct,
                "peticiones_total": self._peticiones,
                "errores_http": self._errores,
                "errores_gemini": self._errores_gemini,
                "errores_sonar": self._errores_sonar,
                "req_auth": self._por_ruta["auth"],
                "req_grupos": self._por_ruta["grupos"],
                "req_analisis": self._por_ruta["analisis"],
                "req_otros": self._por_ruta["otros"],
                "uptime_min": uptime_min,
            }
            self._historial.append(punto)
            return punto

    def historial(self) -> list[dict[str, Any]]:
        with self._lock:
            return list(self._historial)


monitor_salud = MonitorSalud()
