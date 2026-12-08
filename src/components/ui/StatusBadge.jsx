const tones = {
  Deficiente: 'bg-rose-50 text-rose-700 border-rose-200/80',
  'En desarrollo': 'bg-amber-50 text-amber-800 border-amber-200/80',
  Satisfactorio: 'bg-emerald-50 text-emerald-800 border-emerald-200/80',
  'En línea': 'bg-emerald-50 text-emerald-800 border-emerald-200/80',
  'Fuera de línea': 'bg-rose-50 text-rose-700 border-rose-200/80',
  Activa: 'bg-emerald-50 text-emerald-800 border-emerald-200/80',
  Inactiva: 'bg-slate-100 text-slate-600 border-slate-200',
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
