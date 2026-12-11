const tones = {
  Deficiente: 'bg-[#FDECEF] text-[#BB1B38] border-[#BB1B38]/25',
  'En desarrollo': 'bg-[#FEF3E2] text-[#B45309] border-[#B45309]/30',
  Satisfactorio: 'bg-[#EDF7EA] text-[#2F7A1F] border-[#2F7A1F]/25',
  'En línea': 'bg-[#EDF7EA] text-[#2F7A1F] border-[#2F7A1F]/25',
  'Fuera de línea': 'bg-[#FDECEF] text-[#BB1B38] border-[#BB1B38]/25',
  Activa: 'bg-[#EDF7EA] text-[#2F7A1F] border-[#2F7A1F]/25',
  Inactiva: 'bg-slate-100 text-slate-600 border-slate-200',
  // Ausencia de la técnica en la entrega (Hito 3, sección 4.4): neutro, no es un error.
  'Sin evidencia': 'bg-[#F1F5F9] text-[#475569] border-[#64748B]/30',
}

export default function StatusBadge({ level, status, label, showDot = true, className = '' }) {
  const value = level ?? status
  const tone = tones[value] ?? 'bg-slate-100 text-slate-600 border-slate-200'

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${tone} ${className}`}
    >
      {showDot ? <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" /> : null}
      {label ?? value}
    </span>
  )
}
