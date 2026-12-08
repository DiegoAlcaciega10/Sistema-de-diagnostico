import Icon from './Icon'

const tones = {
  institutional: {
    wrapper: 'border-slate-200 bg-slate-50/70',
    accent: 'border-[#061822] text-slate-600',
    icon: 'shield',
  },
  estimation: {
    wrapper: 'border-amber-200 bg-amber-50',
    accent: 'border-amber-500 text-amber-800',
    icon: 'info',
  },
  interpretation: {
    wrapper: 'border-cyan-200 bg-slate-50/80',
    accent: 'border-brand text-slate-600',
    icon: 'brain',
  },
  readonly: {
    wrapper: 'border-slate-200 bg-slate-50',
    accent: 'border-slate-300 text-slate-500',
    icon: 'eye',
  },
  optional: {
    wrapper: 'border-teal-200 bg-teal-50/70',
    accent: 'border-[#0f766e] text-emerald-700',
    icon: 'sparkles',
  },
}

export default function MethodologicalBanner({
  tone = 'institutional',
  title,
  children,
  className = '',
  onDismiss,
  dismissLabel = 'Cerrar aviso',
  ...props
}) {
  const config = tones[tone] ?? tones.institutional

  return (
    <section className={`flex gap-3 rounded-md border border-l-4 p-3.5 ${config.wrapper} ${config.accent} ${className}`} {...props}>
      <Icon name={config.icon} className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="text-xs leading-relaxed text-slate-600">
        <p className="font-semibold text-slate-900">{title}</p>
        {children ? <div className="mt-1">{children}</div> : null}
      </div>
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          aria-label={dismissLabel}
          className="ml-auto h-fit shrink-0 rounded-md p-1 text-slate-500 transition-colors hover:bg-white hover:text-slate-900"
        >
          <Icon name="close" className="h-3.5 w-3.5" />
        </button>
      ) : null}
    </section>
  )
}
