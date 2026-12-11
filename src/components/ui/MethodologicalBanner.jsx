import Icon from './Icon'

const tones = {
  institutional: { wrapper: 'bg-[#EEF2FF] text-[#122338] border-[#2952FF]/20', iconColor: 'text-[#2952FF]', icon: 'shield' },
  estimation: { wrapper: 'bg-[#FEF3E2] text-[#122338] border-[#B45309]/30', iconColor: 'text-[#B45309]', icon: 'info' },
  interpretation: { wrapper: 'bg-[#EEF2FF] text-[#122338] border-[#2952FF]/20', iconColor: 'text-[#2952FF]', icon: 'brain' },
  readonly: { wrapper: 'bg-[#F6F7F9] text-[#122338] border-[rgba(10,10,10,0.1)]', iconColor: 'text-[#4A5562]', icon: 'eye' },
  optional: { wrapper: 'bg-[#EEF2FF] text-[#122338] border-[#2952FF]/20', iconColor: 'text-[#2952FF]', icon: 'sparkles' },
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
    <section
      className={`flex items-start gap-3 rounded-2xl border px-4 py-3 ${config.wrapper} ${className}`}
      {...props}
    >
      <Icon name={config.icon} className={`mt-0.5 h-4 w-4 shrink-0 ${config.iconColor}`} />
      <div className="min-w-0 text-xs leading-5 text-[#4A5562]">
        <p className="font-semibold text-[#122338]">{title}</p>
        {children ? <div className="mt-0.5">{children}</div> : null}
      </div>
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          aria-label={dismissLabel}
          className="btn-tactile ml-auto h-fit shrink-0 rounded-full p-1 text-[#4A5562] hover:bg-white hover:text-[#122338]"
        >
          <Icon name="close" className="h-3.5 w-3.5" />
        </button>
      ) : null}
    </section>
  )
}
