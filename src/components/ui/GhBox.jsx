export default function GhBox({
  as: Tag = 'section',
  title,
  subtitle,
  actions,
  footer,
  className = '',
  bodyClassName = '',
  children,
  tone = 'white',
  ...props
}) {
  const tones = {
    white: 'bg-white text-[#122338] border border-[rgba(10,10,10,0.08)] shadow-[var(--shadow-card)]',
    arena: 'bg-[#F6F7F9] text-[#122338] border border-[rgba(10,10,10,0.07)]',
    glacier: 'bg-[#EEF2FF] text-[#122338] border border-[#2952FF]/15',
    navy: 'bg-[#122338] text-white border border-white/10',
  }
  const toneCls = tones[tone] || tones.white
  const dark = tone === 'navy'

  return (
    <Tag className={`overflow-hidden rounded-2xl ${toneCls} ${className}`} {...props}>
      {title || actions ? (
        <div
          className={`flex flex-wrap items-center justify-between gap-3 px-5 py-4 ${
            dark ? 'border-b border-white/10' : 'border-b border-[rgba(10,10,10,0.06)]'
          }`}
        >
          <div className="min-w-0">
            {title ? (
              <h3 className={`text-[15px] font-bold tracking-[-0.02em] ${dark ? 'text-white' : 'text-[#122338]'}`}>
                {title}
              </h3>
            ) : null}
            {subtitle ? (
              <p className={`mt-0.5 text-xs leading-5 ${dark ? 'text-zinc-400' : 'text-[#4A5562]'}`}>{subtitle}</p>
            ) : null}
          </div>
          {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
        </div>
      ) : null}
      <div className={bodyClassName || 'p-5'}>{children}</div>
      {footer ? (
        <div
          className={`px-5 py-3 ${
            dark
              ? 'border-t border-white/10 bg-white/[0.03]'
              : 'border-t border-[rgba(10,10,10,0.06)] bg-[#F6F7F9]/70'
          }`}
        >
          {footer}
        </div>
      ) : null}
    </Tag>
  )
}
