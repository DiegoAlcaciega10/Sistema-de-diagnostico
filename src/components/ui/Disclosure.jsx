import { useId, useState } from 'react'
import Icon from './Icon'

/**
 * Sección desplegable (patrón acordeón de WAI-ARIA).
 * Divulgación progresiva: el contenido secundario queda oculto hasta que el usuario lo pide,
 * pero el encabezado siempre resume lo que hay dentro (reconocer en lugar de recordar).
 */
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
  bodyClassName = 'p-4',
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
      className={`overflow-hidden rounded-md border bg-white shadow-sm backdrop-blur-sm transition-colors ${
        open ? 'border-white/20' : 'border-border hover:border-slate-300'
      } ${className}`}
    >
      <div className={`flex flex-wrap items-center gap-2 px-2 py-1.5 ${open ? 'border-b border-border bg-slate-50/80' : ''}`}>
        <h3 className="min-w-0 flex-1">
          <button
            id={buttonId}
            type="button"
            aria-expanded={open}
            aria-controls={panelId}
            onClick={toggle}
            className="flex w-full items-center gap-3 rounded-md px-2 py-2 text-left hover:bg-slate-50/80"
          >
            <Icon
              name="chevronRight"
              className={`h-4 w-4 shrink-0 text-brand transition-transform motion-reduce:transition-none ${open ? 'rotate-90' : ''}`}
            />
            {icon ? <Icon name={icon} className="h-4 w-4 shrink-0 text-slate-500" /> : null}
            <span className="min-w-0">
              <span className="block text-sm font-semibold tracking-[0.01em] text-slate-900">{title}</span>
              {subtitle ? <span className="mt-0.5 block text-xs font-normal text-slate-500">{subtitle}</span> : null}
            </span>
            {badge !== undefined && badge !== null ? (
              <span className="ml-auto shrink-0 rounded-full border border-slate-200 bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-brand">
                {badge}
              </span>
            ) : null}
            <span className="sr-only">{open ? '(ocultar)' : '(mostrar)'}</span>
          </button>
        </h3>
        {actions ? <div className="flex flex-wrap items-center gap-2 pr-2">{actions}</div> : null}
      </div>
      <div id={panelId} role="region" aria-labelledby={buttonId} hidden={!open} className={bodyClassName}>
        {open ? children : null}
      </div>
    </section>
  )
}
