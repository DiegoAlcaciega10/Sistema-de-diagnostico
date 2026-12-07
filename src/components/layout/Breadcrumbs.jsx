import Icon from '../ui/Icon'

/**
 * Migas de pan: muestran dónde está el usuario dentro de la jerarquía
 * (Grupos › NRC › Estudiante) y permiten volver a cualquier nivel con un clic.
 */
export default function Breadcrumbs({ items = [], className = '' }) {
  if (items.length === 0) return null
  return (
    <nav aria-label="Ruta de navegación" className={className}>
      <ol className="flex flex-wrap items-center gap-1 text-xs text-[#10303f]/70">
        {items.map((item, index) => {
          const last = index === items.length - 1
          return (
            <li key={`${item.label}-${index}`} className="flex items-center gap-1">
              {index > 0 ? <Icon name="chevronRight" className="h-3.5 w-3.5 text-[#10303f]/40" /> : null}
              {last || !item.onClick ? (
                <span
                  aria-current={last ? 'page' : undefined}
                  className={`max-w-[240px] truncate ${last ? 'font-semibold text-[#061822]' : ''}`}
                  title={item.label}
                >
                  {item.label}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={item.onClick}
                  className="max-w-[240px] truncate rounded px-1 font-medium text-[#1f9eb3] underline decoration-[#1f9eb3]/30 underline-offset-2 hover:decoration-[#1f9eb3]"
                  title={item.label}
                >
                  {item.label}
                </button>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
