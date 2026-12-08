/**
 * Migas de pan: muestran dónde está el usuario dentro de la jerarquía
 * (Grupos → NRC → Estudiante) y permiten volver a cualquier nivel con un clic.
 */
export default function Breadcrumbs({ items = [], className = '' }) {
 if (items.length === 0) return null
 return (
  <nav aria-label="Ruta de navegación" className={className}>
   <ol className="flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-[0.06em] text-[#4A5562]">
    {items.map((item, index) => {
     const last = index === items.length - 1
     return (
      <li key={`${item.label}-${index}`} className="flex items-center gap-2">
       {index > 0 ? <span className="text-[rgba(18,35,56,0.25)]" aria-hidden="true">/</span> : null}
       {last || !item.onClick ? (
        <span
         aria-current={last ? 'page' : undefined}
         className={`max-w-[260px] truncate ${last ? 'font-semibold text-[#122338]' : ''}`}
         title={item.label}
        >
         {item.label}
        </span>
       ) : (
        <button
         type="button"
         onClick={item.onClick}
         className="max-w-[260px] truncate text-[#4A5562] underline decoration-[rgba(18,35,56,0.25)] underline-offset-4 transition-colors hover:text-[#122338] hover:decoration-[#122338]"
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
