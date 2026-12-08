import Icon from './Icon'

/** Tarjeta de indicador sintético. */
export default function StatCard({ icon = 'chart', label, value, detail, tone = 'brand', className = '' }) {
  const tones = {
    brand: { accent: 'bg-[#2952FF]', icon: 'text-[#2952FF] bg-[#EEF2FF]' },
    accent: { accent: 'bg-black', icon: 'text-black bg-[#F4F5F7]' },
    amber: { accent: 'bg-amber-500', icon: 'text-amber-700 bg-amber-50' },
    rose: { accent: 'bg-rose-600', icon: 'text-rose-700 bg-rose-50' },
  }
  const style = tones[tone] ?? tones.brand

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-[rgba(10,10,10,0.08)] bg-white p-4 shadow-[var(--shadow-card)] flex items-start gap-3.5 ${className}`}
    >
      <span className={`absolute inset-x-0 top-0 h-[3px] ${style.accent}`} aria-hidden="true" />
      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${style.icon}`}>
        <Icon name={icon} className="h-4 w-4" />
      </span>
      <div className="min-w-0">
        <p className="text-[11px] font-semibold text-[#52525B]">{label}</p>
        <p className="mt-1 text-2xl font-extrabold leading-none tracking-[-0.03em] text-[#0A0A0A] tabular-nums">
          {value}
        </p>
        {detail ? <p className="mt-1.5 text-[11px] leading-4 text-[#52525B]">{detail}</p> : null}
      </div>
    </div>
  )
}
