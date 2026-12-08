import { OQI_REFERENCE } from '../../data/qmood'
import StatusBadge from '../ui/StatusBadge'

const QUALITY_EXPLANATIONS = [
  { name: 'Reutilización', desc: 'Qué tan fácil es volver a usar las clases en otro proyecto sin reescribirlas.' },
  { name: 'Flexibilidad', desc: 'Qué tan sencillo resulta cambiar o adaptar partes del código sin romper otras.' },
  { name: 'Comprensibilidad', desc: 'Qué tan claro y fácil de leer es el diseño para otra persona.' },
  { name: 'Funcionalidad', desc: 'Qué tanto comportamiento útil y estructurado aportan las clases.' },
  { name: 'Extensibilidad', desc: 'Qué tan preparado está el código para agregar nuevas funciones o clases.' },
  { name: 'Efectividad', desc: 'Qué tan bien aprovecha los principios de la programación orientada a objetos.' },
]

const Term = ({ name, children }) => (
  <div className="rounded-xl border border-sky-200/70 bg-[#F0F9FF] px-3.5 py-2.5">
    <dt className="text-xs font-semibold text-[#0A0A0A]">{name}</dt>
    <dd className="mt-1 text-xs leading-relaxed text-[#52525B]">{children}</dd>
  </div>
)

/** Guía breve en lenguaje claro para interpretar el diagnóstico. */
export default function DiagnosisHelp() {
  return (
    <div className="space-y-5 text-sm text-[#52525B]">
      <section>
        <h3 className="text-xs font-bold uppercase tracking-[0.08em] text-[#0A0A0A]">Cómo funciona</h3>
        <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-xs leading-relaxed">
          <li>El sistema lee el código Java como texto (no lo compila ni lo ejecuta).</li>
          <li>Analiza cómo están organizadas las clases, sus atributos, métodos y relaciones.</li>
          <li>Evalúa 6 dimensiones de calidad y calcula el desempeño en los 4 pilares de la POO.</li>
          <li>Genera sugerencias concretas para acompañar la retroalimentación del docente.</li>
        </ol>
      </section>

      <section>
        <h3 className="text-xs font-bold uppercase tracking-[0.08em] text-[#0A0A0A]">Indicadores principales</h3>
        <dl className="mt-2 grid gap-2 sm:grid-cols-2">
          <Term name="Calidad general">
            Resume las 6 dimensiones de calidad del código en un solo puntaje (referencia esperada: {OQI_REFERENCE}). Más alto es mejor.
          </Term>
          <Term name="Índice de diseño">
            Combina 11 indicadores de estructura del proyecto en una escala simple de 0 a 11.
          </Term>
        </dl>
      </section>

      <section>
        <h3 className="text-xs font-bold uppercase tracking-[0.08em] text-[#0A0A0A]">Las 6 dimensiones de calidad</h3>
        <dl className="mt-2 grid gap-2 sm:grid-cols-2">
          {QUALITY_EXPLANATIONS.map((attr) => (
            <Term key={attr.name} name={attr.name}>
              {attr.desc}
            </Term>
          ))}
        </dl>
      </section>

      <section>
        <h3 className="text-xs font-bold uppercase tracking-[0.08em] text-[#0A0A0A]">Niveles de logro</h3>
        <ul className="mt-2 space-y-2 text-xs">
          <li className="flex items-center gap-3">
            <StatusBadge level="Satisfactorio" /> Puntaje de 7 o más sobre 10.
          </li>
          <li className="flex items-center gap-3">
            <StatusBadge level="En desarrollo" /> Puntaje entre 4 y menos de 7.
          </li>
          <li className="flex items-center gap-3">
            <StatusBadge level="Deficiente" /> Puntaje menor a 4.
          </li>
        </ul>
      </section>

      <p className="rounded-xl border border-sky-200 bg-[#F0F9FF] px-3.5 py-2.5 text-xs text-[#0A0A0A]">
        Estos resultados sirven para orientar el aprendizaje y el acompañamiento docente; no son una calificación automática.
      </p>
    </div>
  )
}
