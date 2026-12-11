import { PALETTE } from '../../theme/palette'
import { formatScore } from '../../services/formatters'

/*
 * Semáforo del diagnóstico para la pestaña «Código».
 * Usa el nivel global de la entrega (promedio de los 4 pilares, escala 0–10) con los rangos del
 * Hito 3: Deficiente < 5,5 · En desarrollo 5,5 a < 7,5 · Satisfactorio ≥ 7,5.
 * El modelo no define un nivel por clase; por eso cada bloque de código solo muestra sus alertas.
 */
const LAMPS = [
  { level: 'Deficiente', range: 'menos de 5,5', from: 0, to: 5.5, color: PALETTE.danger, soft: PALETTE.dangerSoft },
  { level: 'En desarrollo', range: 'de 5,5 a 7,4', from: 5.5, to: 7.5, color: PALETTE.warning, soft: PALETTE.warningSoft },
  { level: 'Satisfactorio', range: 'desde 7,5', from: 7.5, to: 10, color: PALETTE.success, soft: PALETTE.successSoft },
]

const MESSAGES = {
  Deficiente: 'El diseño orientado a objetos de esta entrega necesita refuerzo. Revise las clases marcadas en rojo o ámbar.',
  'En desarrollo': 'La entrega aplica parte de los pilares; aún hay aspectos por mejorar en las clases marcadas.',
  Satisfactorio: 'La entrega aplica adecuadamente los pilares de la POO según el modelo QMOOD.',
}

export default function CodeTrafficLight({ score, level }) {
  const value = Number(score)
  const hasScore = Number.isFinite(value)
  const active = LAMPS.find((lamp) => lamp.level === level) ?? null
  const marker = hasScore ? Math.min(100, Math.max(0, value * 10)) : null

  return (
    <section
      aria-label="Semáforo del diagnóstico de la entrega"
      className="rounded-2xl border border-[rgba(18,35,56,0.1)] bg-white p-4 shadow-[0_1px_3px_rgba(0,0,0,0.04)]"
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-center">
        <div
          className="flex shrink-0 items-center gap-2.5 self-center rounded-full bg-[#122338] px-3 py-2.5 md:self-auto"
          role="img"
          aria-label={active ? `Semáforo en ${active.level}` : 'Semáforo sin nivel'}
        >
          {LAMPS.map((lamp) => {
            const on = active?.level === lamp.level
            return (
              <span
                key={lamp.level}
                className="h-6 w-6 rounded-full transition-all"
                style={{
                  backgroundColor: lamp.color,
                  opacity: on ? 1 : 0.22,
                  boxShadow: on ? `0 0 0 3px rgba(255,255,255,0.15), 0 0 14px ${lamp.color}` : 'none',
                }}
              />
            )
          })}
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#4A5562]">Diagnóstico del código · nivel global</p>
          <p className="mt-0.5 flex flex-wrap items-baseline gap-x-2 text-[#122338]">
            <span className="font-mono text-2xl font-bold tabular-nums">{hasScore ? formatScore(value) : 'N/D'}</span>
            <span className="text-sm text-[#4A5562]">/ 10</span>
            {active ? (
              <span
                className="rounded-full px-2.5 py-0.5 text-xs font-semibold"
                style={{ backgroundColor: active.soft, color: active.color }}
              >
                {active.level}
              </span>
            ) : null}
          </p>
          {active ? <p className="mt-1 text-xs text-[#4A5562]">{MESSAGES[active.level]}</p> : null}
        </div>
      </div>

      <div className="mt-4">
        <div className="relative h-2.5 w-full overflow-hidden rounded-full" aria-hidden="true">
          {LAMPS.map((lamp) => (
            <span
              key={lamp.level}
              className="absolute top-0 h-full"
              style={{
                left: `${lamp.from * 10}%`,
                width: `${(lamp.to - lamp.from) * 10}%`,
                backgroundColor: lamp.color,
                opacity: active?.level === lamp.level ? 1 : 0.35,
              }}
            />
          ))}
        </div>
        {marker !== null ? (
          <div className="relative h-3" aria-hidden="true">
            <span
              className="absolute -translate-x-1/2 text-[10px] leading-3 text-[#122338]"
              style={{ left: `${marker}%` }}
            >
              ▲
            </span>
          </div>
        ) : null}
        <ul className="mt-1 grid gap-1 text-[11px] text-[#4A5562] sm:grid-cols-3">
          {LAMPS.map((lamp) => (
            <li key={lamp.level} className="flex items-center gap-1.5">
              <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: lamp.color }} />
              <strong className="font-semibold text-[#122338]">{lamp.level}</strong> {lamp.range}
            </li>
          ))}
        </ul>
        <p className="mt-2 text-[11px] leading-relaxed text-[#4A5562]">
          El nivel global es el promedio de los 4 pilares y corresponde a toda la entrega. Las marcas de cada clase
          muestran solo las alertas de diseño detectadas en ella; no son un nivel propio de la clase.
        </p>
      </div>
    </section>
  )
}
