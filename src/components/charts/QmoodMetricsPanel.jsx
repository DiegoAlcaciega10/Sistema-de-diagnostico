import { QMOOD_L3 } from '../../data/qmood'

/** Panel de las 11 métricas L3 con su normalización y sentido de influencia. */
export default function QmoodMetricsPanel({ l3 = {}, normalized = {}, title = 'Métricas L3 del proyecto' }) {
  return (
    <section aria-label={title}>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {QMOOD_L3.map((metric) => {
          const value = l3[metric.id] ?? 0
          const percent = Math.round((normalized[metric.id] ?? 0) * 100)
          return (
            <div key={metric.id} className="rounded-md border border-slate-200 bg-slate-50/60 px-3 py-2.5">
              <div className="flex items-baseline justify-between gap-2">
                <div className="flex min-w-0 items-baseline gap-1.5">
                  <span className="font-mono text-xs font-semibold text-[#1f9eb3]">{metric.label}</span>
                  <span className="truncate text-[11px] text-[#10303f]/70">{metric.name}</span>
                </div>
                <span className="font-mono text-xs font-semibold text-[#061822]">
                  {metric.format === 'ratio' ? value.toFixed(2) : Math.round(value)}
                </span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200">
                <div
                  className={`h-full rounded-full ${metric.positive ? 'bg-[#1f9eb3]' : 'bg-rose-500'}`}
                  style={{ width: `${Math.max(3, percent)}%` }}
                />
              </div>
              <div className="mt-1.5 flex items-center justify-between text-[10px] text-[#10303f]/60">
                <span>{metric.positive ? 'Impacto directo' : 'Invertida en TDPI'}</span>
                <span className="font-mono">ref. {metric.reference}</span>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
