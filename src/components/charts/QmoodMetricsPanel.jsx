import { QMOOD_L3 } from '../../data/qmood'

/** Panel de los 11 indicadores de diseño del proyecto en lenguaje claro. */
export default function QmoodMetricsPanel({ l3 = {}, normalized = {}, title = 'Indicadores de diseño del proyecto' }) {
  return (
    <section aria-label={title}>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {QMOOD_L3.map((metric, index) => {
          const value = l3[metric.id] ?? 0
          const percent = Math.round((normalized[metric.id] ?? 0) * 100)
          const isTinted = index % 2 === 1
          return (
            <div
              key={metric.id}
              className={`rounded-xl border px-3.5 py-3 ${
                isTinted
                  ? 'border-sky-300/70 bg-sky-100/75'
                  : 'border-slate-200 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-xs font-semibold text-[#0A0A0A]" title={metric.label}>
                  {metric.name}
                </span>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-xs font-bold text-[#2952FF] tabular-nums ${
                    isTinted ? 'bg-white' : 'bg-[#F0F9FF]'
                  }`}
                >
                  {metric.format === 'ratio' ? value.toFixed(2) : Math.round(value)}
                </span>
              </div>
              <p className="mt-1 text-[11px] leading-4 text-[#52525B]">{metric.description}</p>
              <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-sky-200/70">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    metric.positive ? 'bg-[#2952FF]' : 'bg-amber-500'
                  }`}
                  style={{ width: `${Math.max(4, percent)}%` }}
                />
              </div>
              <div className="mt-1.5 flex items-center justify-between text-[10px] text-[#52525B]">
                <span>{metric.positive ? 'Más alto es mejor' : 'Más bajo es mejor'}</span>
                <span className="font-mono">ref. {metric.reference}</span>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
