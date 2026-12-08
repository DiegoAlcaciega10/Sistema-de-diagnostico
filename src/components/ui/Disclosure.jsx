import { useId, useState } from 'react'
import Icon from './Icon'

/** Sección desplegable (patrón acordeón de WAI-ARIA). */
export default function Disclosure({
  title,
  subtitle,
  icon,
  badge,
  actions,
  defaultOpen = false,
  open: controlledOpen,
  onToggle,
  className = '',
  bodyClassName = 'p-5',
  children,
}) {
  const [internalOpen, setInternalOpen] = useState(defaultOpen)
  const isControlled = typeof controlledOpen === 'boolean'
  const open = isControlled ? controlledOpen : internalOpen
  const buttonId = useId()
  const panelId = useId()

  const toggle = () => {
    if (!isControlled) setInternalOpen((value) => !value)
    onToggle?.(!open)
  }

  return (
    <section
      className={`overflow-hidden rounded-2xl border border-sky-200/80 bg-[#F0F9FF] ${className}`}
    >
      <div className={`flex flex-wrap items-center gap-2 px-2 py-1.5 ${open ? 'border-b border-sky-200/70' : ''}`}>
        <h3 className="min-w-0 flex-1">
          <button
            id={buttonId}
            type="button"
            aria-expanded={open}
            aria-controls={panelId}
            onClick={toggle}
            className="btn-tactile flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-white/70"
          >
            <Icon
              name="chevronRight"
              className={`h-4 w-4 shrink-0 text-[#2952FF] transition-transform duration-150 motion-reduce:transition-none ${
                open ? 'rotate-90' : ''
              }`}
            />
            {icon ? <Icon name={icon} className="h-4 w-4 shrink-0 text-[#2952FF]" /> : null}
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-[#0A0A0A]">{title}</span>
              {subtitle ? <span className="mt-0.5 block text-xs font-normal text-[#52525B]">{subtitle}</span> : null}
            </span>
            {badge !== undefined && badge !== null ? (
              <span className="ml-auto shrink-0 rounded-full bg-[#2952FF] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-white tabular-nums">
                {badge}
              </span>
            ) : null}
            <span className="sr-only">{open ? '(ocultar)' : '(mostrar)'}</span>
          </button>
        </h3>
        {actions ? <div className="flex flex-wrap items-center gap-2 pr-2">{actions}</div> : null}
      </div>
      <div id={panelId} role="region" aria-labelledby={buttonId} hidden={!open} className={`bg-white ${bodyClassName}`}>
        {open ? children : null}
      </div>
    </section>
  )
}
