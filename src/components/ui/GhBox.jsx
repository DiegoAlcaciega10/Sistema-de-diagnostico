export default function GhBox({
  as: Tag = 'section',
  title,
  subtitle,
  actions,
  footer,
  className = '',
  bodyClassName = '',
  children,
  ...props
}) {
  return (
    <Tag
      className={`overflow-hidden rounded-md border border-slate-200/90 bg-white/[0.92] shadow-[0_1px_2px_rgb(6_24_34/0.04)] backdrop-blur-sm transition-colors hover:border-[#1f9eb3]/50 ${className}`}
      {...props}
    >
      {title || actions ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 bg-cyan-50/30 px-4 py-3">
          <div className="min-w-0">
            {title ? <h3 className="text-sm font-semibold tracking-[0.01em] text-[#061822]">{title}</h3> : null}
            {subtitle ? <p className="mt-0.5 text-xs text-[#10303f]/70">{subtitle}</p> : null}
          </div>
          {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
        </div>
      ) : null}
      <div className={bodyClassName || 'p-4'}>{children}</div>
      {footer ? (
        <div className="border-t border-slate-200/80 bg-cyan-50/20 px-4 py-3">{footer}</div>
      ) : null}
    </Tag>
  )
}
