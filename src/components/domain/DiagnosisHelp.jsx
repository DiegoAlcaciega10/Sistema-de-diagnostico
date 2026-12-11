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
    <dt className="text-xs font-semibold text-[#122338]">{name}</dt>
    <dd className="mt-1 text-xs leading-relaxed text-[#4A5562]">{children}</dd>
  </div>
)

/** Guía breve en lenguaje claro para interpretar el diagnóstico. */
export default function DiagnosisHelp() {
  return (
    <div className="space-y-5 text-sm text-[#4A5562]">
      <section>
        <h3 className="text-xs font-bold uppercase tracking-[0.08em] text-[#122338]">Cómo funciona</h3>
        <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-xs leading-relaxed">
          <li>El sistema lee el código Java como texto (no lo compila ni lo ejecuta).</li>
          <li>Analiza cómo están organizadas las clases, sus atributos, métodos y relaciones.</li>
          <li>Evalúa 6 dimensiones de calidad y calcula el desempeño en los 4 pilares de la POO.</li>
          <li>Genera sugerencias concretas para acompañar la retroalimentación del docente.</li>
        </ol>
      </section>

      <section>
        <h3 className="text-xs font-bold uppercase tracking-[0.08em] text-[#122338]">Indicadores principales</h3>
        <dl className="mt-2 grid gap-2 sm:grid-cols-2">
          <Term name="Nivel global">
            Promedio de los 4 pilares de la POO, de 0 a 10. Es el indicador principal del diagnóstico.
          </Term>
          <Term name="Calidad general (OQI)">
            Suma de las 6 dimensiones de calidad de QMOOD. No tiene un máximo fijo y puede ser negativa: se usa para
            comparar entregas, por ejemplo con el promedio del grupo.
          </Term>
          <Term name="Índice de diseño (TDPI)">
            Combina los 11 indicadores de estructura del proyecto en una escala de 0 a 11.
          </Term>
          <Term name="Indicadores de diseño">
            Se muestran en dos grupos: en 9 de ellos más alto es mejor; en acoplamiento (DCC) y número de métodos
            (NOM), más bajo es mejor. La barra compara el valor con la referencia del equipo.
          </Term>
        </dl>
      </section>

      <section>
        <h3 className="text-xs font-bold uppercase tracking-[0.08em] text-[#122338]">Las 6 dimensiones de calidad</h3>
        <dl className="mt-2 grid gap-2 sm:grid-cols-2">
          {QUALITY_EXPLANATIONS.map((attr) => (
            <Term key={attr.name} name={attr.name}>
              {attr.desc}
            </Term>
          ))}
        </dl>
      </section>

      <section>
        <h3 className="text-xs font-bold uppercase tracking-[0.08em] text-[#122338]">Niveles de logro</h3>
        <p className="mt-2 text-xs text-[#4A5562]">
          Cada pilar tiene su propio umbral (modelo diagnóstico del Hito 3). Puntaje sobre 10:
        </p>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="text-[#4A5562]">
                <th className="py-1 pr-2 font-semibold">Pilar</th>
                <th className="py-1 pr-2"><StatusBadge level="Satisfactorio" /></th>
                <th className="py-1 pr-2"><StatusBadge level="En desarrollo" /></th>
                <th className="py-1"><StatusBadge level="Deficiente" /></th>
              </tr>
            </thead>
            <tbody className="font-mono text-[#122338]">
              {[
                ['Abstracción', '6,5', '5,0'],
                ['Encapsulamiento', '7,0', '5,5'],
                ['Herencia', '6,0', '4,5'],
                ['Polimorfismo', '5,8', '4,3'],
                ['Nivel global (promedio)', '7,5', '5,5'],
              ].map(([name, high, mid]) => (
                <tr key={name} className="border-t border-[rgba(18,35,56,0.08)]">
                  <td className="py-1 pr-2 font-sans">{name}</td>
                  <td className="py-1 pr-2">≥ {high}</td>
                  <td className="py-1 pr-2">{mid} a &lt; {high}</td>
                  <td className="py-1">&lt; {mid}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 flex items-start gap-2 text-xs text-[#4A5562]">
          <StatusBadge level="Sin evidencia" />
          <span>
            Herencia o polimorfismo que la entrega no usa. Cuenta 0 en el promedio, pero no se considera un error: el
            enunciado puede no requerirlo.
          </span>
        </p>
        <p className="mt-2 text-xs text-[#4A5562]">
          El pensamiento computacional usa 7 y 4 como cortes, porque el modelo del Hito 3 no los define.
        </p>
      </section>

      <p className="rounded-xl border border-sky-200 bg-[#F0F9FF] px-3.5 py-2.5 text-xs text-[#122338]">
        Estos resultados sirven para orientar el aprendizaje y el acompañamiento docente; no son una calificación automática.
      </p>
    </div>
  )
}
