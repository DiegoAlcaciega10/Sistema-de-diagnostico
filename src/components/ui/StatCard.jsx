import Icon from './Icon'

/** Tarjeta de indicador sintético con borde superior de acento técnico. */
export default function StatCard({ icon = 'chart', label, value, detail, tone = 'brand', className = '' }) {
  const tones = {
    brand: { border: 'border-t-brand', icon: 'text-brand bg-blue-50 border-blue-200' },
    accent: { border: 'border-t-accent', icon: 'text-accent bg-teal-50 border-teal-200' },
    amber: { border: 'border-t-java', icon: 'text-java bg-orange-50 border-orange-200' },
    rose: { border: 'border-t-rose-600', icon: 'text-rose-600 bg-rose-50 border-rose-200' },
  }
  const style = tones[tone] ?? tones.brand

  return (
    <div className={`surface border-t-2 ${style.border} flex items-center gap-3.5 p-4 ${className}`}>
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${style.icon}`}>
        <Icon name={icon} className="h-4 w-4" />
      </span>
      <div className="min-w-0">
        <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-500">{label}</p>
        <p className="tabular-nums mt-0.5 font-mono text-xl font-bold leading-none text-ink">{value}</p>
        {detail ? <p className="mt-1 truncate text-[11px] text-slate-500">{detail}</p> : null}
      </div>
    </div>
  )
}
