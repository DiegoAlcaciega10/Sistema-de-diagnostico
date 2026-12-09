import { QMOOD_L3 } from '../../data/qmood'

/** Panel de los 11 indicadores de diseño del proyecto en lenguaje claro. */
export default function QmoodMetricsPanel({ l3 = {}, normalized = {}, title = 'Indicadores de diseño del proyecto' }) {
  return (
    <section aria-label={title}>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {QMOOD_L3.map((metric) => {
          const value = l3[metric.id] ?? 0
          const percent = Math.round((normalized[metric.id] ?? 0) * 100)
          return (
            <div
              key={metric.id}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-3 shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-1.5">
                  <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-bold tracking-wide text-[#0A0A0A]">
                    {metric.label}
                  </span>
                  <span className="truncate text-xs font-semibold text-[#0A0A0A]" title={`${metric.label} · ${metric.name}`}>
                    {metric.name}
                  </span>
                </div>
                <span className="shrink-0 rounded-full bg-[#F0F9FF] px-2 py-0.5 font-mono text-xs font-bold text-[#2952FF] tabular-nums">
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
