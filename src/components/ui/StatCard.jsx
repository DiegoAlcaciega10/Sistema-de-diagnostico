import Icon from './Icon'

/** Tarjeta de indicador. Con onClick se vuelve un botón (por ejemplo, para filtrar la tabla). */
export default function StatCard({ icon = 'chart', label, value, detail, tone = 'brand', className = '', onClick }) {
  const tones = {
    brand: { accent: 'bg-[#2952FF]', icon: 'text-[#2952FF] bg-[#EEF2FF]' },
    accent: { accent: 'bg-[#122338]', icon: 'text-[#122338] bg-[#F4F5F7]' },
    amber: { accent: 'bg-[#B45309]', icon: 'text-[#B45309] bg-[#FEF3E2]' },
    rose: { accent: 'bg-[#BB1B38]', icon: 'text-[#BB1B38] bg-[#FDECEF]' },
    success: { accent: 'bg-[#2F7A1F]', icon: 'text-[#2F7A1F] bg-[#EDF7EA]' },
  }
  const style = tones[tone] ?? tones.brand
  const Tag = onClick ? 'button' : 'div'

  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`relative flex items-start gap-3.5 overflow-hidden rounded-2xl border border-[rgba(18,35,56,0.08)] bg-white p-4 text-left shadow-[var(--shadow-card)] ${
        onClick ? 'btn-tactile cursor-pointer hover:border-[#2952FF]/50' : ''
      } ${className}`}
    >
      <span className={`absolute inset-x-0 top-0 h-[3px] ${style.accent}`} aria-hidden="true" />
      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${style.icon}`}>
        <Icon name={icon} className="h-4 w-4" />
      </span>
      <span className="block min-w-0">
        <span className="block text-[11px] font-semibold text-[#4A5562]">{label}</span>
        <span className="mt-1 block text-2xl font-extrabold leading-none tracking-[-0.03em] text-[#122338] tabular-nums">
          {value}
        </span>
        {detail ? <span className="mt-1.5 block text-[11px] leading-4 text-[#4A5562]">{detail}</span> : null}
      </span>
    </Tag>
  )
}
