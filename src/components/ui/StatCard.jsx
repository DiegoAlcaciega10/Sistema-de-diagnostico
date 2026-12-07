import Icon from './Icon'

/** Tarjeta de indicador sintético con borde superior de acento técnico. */
export default function StatCard({ icon = 'chart', label, value, detail, tone = 'brand', className = '' }) {
  const tones = {
    brand: { border: 'border-t-[#1f9eb3]', icon: 'text-[#1f9eb3] bg-cyan-50 border-cyan-100' },
    accent: { border: 'border-t-[#193b3e]', icon: 'text-[#193b3e] bg-teal-50 border-teal-100' },
    amber: { border: 'border-t-amber-500', icon: 'text-amber-800 bg-amber-50 border-amber-200' },
    rose: { border: 'border-t-rose-600', icon: 'text-rose-800 bg-rose-50 border-rose-200' },
  }
  const style = tones[tone] ?? tones.brand

  return (
    <div className={`surface border-t-2 ${style.border} flex items-center gap-3.5 p-4 ${className}`}>
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-md border ${style.icon}`}>
        <Icon name={icon} className="h-4 w-4" />
      </span>
      <div className="min-w-0">
        <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#10303f]/70">{label}</p>
        <p className="tabular-nums mt-0.5 font-mono text-xl font-bold leading-none text-[#061822]">{value}</p>
        {detail ? <p className="mt-1 truncate text-[11px] text-[#10303f]/60">{detail}</p> : null}
      </div>
    </div>
  )
}
