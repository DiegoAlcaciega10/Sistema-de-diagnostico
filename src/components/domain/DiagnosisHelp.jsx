import { OQI_REFERENCE, QMOOD_L1 } from '../../data/qmood'
import StatusBadge from '../ui/StatusBadge'

const Term = ({ code, name, children }) => (
  <div className="rounded-md border border-slate-200 bg-slate-50/70 px-3 py-2.5">
    <dt className="flex flex-wrap items-baseline gap-2">
      <span className="font-mono text-xs font-semibold text-[#1f9eb3]">{code}</span>
      <span className="text-xs font-semibold text-[#061822]">{name}</span>
    </dt>
    <dd className="mt-1 text-xs leading-relaxed text-[#10303f]/80">{children}</dd>
  </div>
)

/** Glosario breve para interpretar el diagnóstico sin tener que recordar las siglas QMOOD. */
export default function DiagnosisHelp() {
  return (
    <div className="space-y-5 text-sm text-[#10303f]">
      <section>
        <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#10303f]/70">Cómo se obtiene</h3>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-xs leading-relaxed">
          <li>El código Java se lee como árbol sintáctico (AST). No se compila ni se ejecuta.</li>
          <li>Se calculan 11 métricas de diseño (nivel L3) por proyecto y por clase.</li>
          <li>Esas métricas se combinan en 6 atributos de calidad (nivel L1) con la matriz QMOOD.</li>
          <li>Con ellos se estiman los 4 pilares de la POO y el nivel global.</li>
        </ol>
      </section>

      <section>
        <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#10303f]/70">Índices globales</h3>
        <dl className="mt-2 grid gap-2 sm:grid-cols-2">
          <Term code="OQI" name="Calidad total">
            Suma de los 6 atributos L1. La barra usa {OQI_REFERENCE} como referencia del equipo; más alto es mejor.
          </Term>
          <Term code="TDPI" name="Diseño normalizado">
            Suma de las 11 métricas L3 normalizadas entre 0 y 1, por lo que va de 0 a 11.
          </Term>
        </dl>
      </section>

      <section>
        <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#10303f]/70">Atributos de calidad L1</h3>
        <dl className="mt-2 grid gap-2 sm:grid-cols-2">
          {QMOOD_L1.map((attr) => (
            <Term key={attr.id} code="L1" name={attr.label}>
              <code className="font-mono text-[11px]">{attr.equation}</code>
            </Term>
          ))}
        </dl>
      </section>

      <section>
        <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#10303f]/70">Niveles de los pilares</h3>
        <ul className="mt-2 space-y-2 text-xs">
          <li className="flex items-center gap-3">
            <StatusBadge level="Satisfactorio" /> Puntaje de 7 o más sobre 10.
          </li>
          <li className="flex items-center gap-3">
            <StatusBadge level="En desarrollo" /> Puntaje entre 4 y menos de 7.
          </li>
          <li className="flex items-center gap-3">
            <StatusBadge level="Deficiente" /> Puntaje menor que 4.
          </li>
        </ul>
        <p className="mt-2 text-xs text-[#10303f]/70">
          El nivel global usa el promedio de los 4 pilares: 7 o más es Satisfactorio y 4,5 o más es En desarrollo.
        </p>
      </section>

      <section>
        <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#10303f]/70">SonarCloud</h3>
        <p className="mt-2 text-xs leading-relaxed">
          Es una revisión complementaria de mantenibilidad, confiabilidad y seguridad. No cambia el puntaje QMOOD.
          Si no estuvo disponible al cargar la entrega, el diagnóstico estructural sigue siendo válido.
        </p>
      </section>

      <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
        Son estimaciones pedagógicas para orientar la retroalimentación, no calificaciones.
      </p>
    </div>
  )
}
