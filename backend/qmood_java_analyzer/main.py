"""Script CLI de ejemplo y prueba para el analizador QMOOD en Java.

Ejecución directa (caso embebido Vehiculo, Auto, Motor):
    python main.py

Ejecución sobre un archivo .java, carpeta o proyecto .zip:
    python main.py ruta/al/proyecto.zip
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

# Permite ejecutar `python main.py` directamente desde la carpeta del módulo
if __package__ in (None, ""):
    sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
    from qmood_java_analyzer.java_parser import JavaParser
    from qmood_java_analyzer.qmood_engine import QmoodEngine
else:
    from .java_parser import JavaParser
    from .qmood_engine import QmoodEngine

VEHICULO_JAVA = """
public abstract class Vehiculo {
    public static final int RUEDAS_MINIMAS = 2;
    protected String marca;
    private int anio;

    public Vehiculo(String marca, int anio) {
        this.marca = marca;
        this.anio = anio;
    }

    public abstract void encender();

    public String getMarca() {
        return marca;
    }

    protected int getAnio() {
        return anio;
    }

    @Override
    public String toString() {
        return marca + " (" + anio + ")";
    }
}
""".strip()

AUTO_JAVA = """
import java.util.List;

public class Auto extends Vehiculo {
    private final Motor motor;
    private List<Motor> repuestos;

    public Auto(String marca, int anio, Motor motor) {
        super(marca, anio);
        this.motor = motor;
    }

    @Override
    public void encender() {
        motor.arrancar();
    }

    public Motor getMotor() {
        return motor;
    }
}
""".strip()

MOTOR_JAVA = """
public class Motor {
    private int cilindrada;
    private boolean encendido;

    public Motor(int cilindrada) {
        this.cilindrada = cilindrada;
        this.encendido = false;
    }

    public void arrancar() {
        this.encendido = true;
    }

    public int getCilindrada() {
        return cilindrada;
    }
}
""".strip()


def run_embedded_demo() -> str:
    """Ejecuta el análisis QMOOD sobre el caso embebido de 3 clases Java."""
    parser = JavaParser()
    bundle = parser.parse_in_memory(
        files=[
            ("Vehiculo.java", VEHICULO_JAVA),
            ("Auto.java", AUTO_JAVA),
            ("Motor.java", MOTOR_JAVA),
        ],
        source_name="demo_vehiculos_embebido",
    )
    report = QmoodEngine().compute(bundle)
    return report.model_dump_json(indent=2)


def main(argv: list[str] | None = None) -> int:
    """Punto de entrada CLI."""
    arg_parser = argparse.ArgumentParser(
        description="Analizador estático QMOOD para proyectos Java (.java, directorio o .zip)."
    )
    arg_parser.add_argument(
        "source",
        nargs="?",
        help="Ruta a un archivo .java, directorio o .zip. Si se omite, ejecuta el caso embebido.",
    )
    args = arg_parser.parse_args(argv)

    if not args.source:
        print(run_embedded_demo())
        return 0

    parser = JavaParser()
    bundle = parser.parse_source(Path(args.source))
    report = QmoodEngine().compute(bundle)
    print(report.model_dump_json(indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
