import { QMOOD_L3, formatL3Value } from '../../data/qmood'

// Dirección de cada métrica según QMOOD (Bansiya y Davis, 2002), tal como la usa el motor:
// en DCC (acoplamiento) y NOM (número de métodos) un valor menor es mejor; en las demás, mayor.
const SECTIONS = [
 {
  id: 'higher',
  title: 'Más alto es mejor',
  hint: 'Cuanto más se acerca la barra a la referencia, mejor.',
  metrics: QMOOD_L3.filter((metric) => metric.positive),
 },
 {
  id: 'lower',
  title: 'Más bajo es mejor',
  hint: 'Cuanto más corta es la barra, mejor: se compara con un valor que conviene no superar.',
  metrics: QMOOD_L3.filter((metric) => !metric.positive),
 },
]

function MetricCard({ metric, value, reference }) {
 // La barra es el valor real frente a la referencia del equipo, sin invertir ni transformar.
 const ratio = reference > 0 ? Math.min(1, Math.max(0, Number(value ?? 0) / reference)) : 0
 return (
  <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-3 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
   <div className="flex items-center justify-between gap-2">
    <div className="flex min-w-0 items-center gap-1.5">
     <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-bold tracking-wide text-[#122338]">
      {metric.label}
     </span>
     <span className="truncate text-xs font-semibold text-[#122338]" title={`${metric.label} · ${metric.name}`}>
      {metric.name}
     </span>
    </div>
    <span className="shrink-0 rounded-full bg-[#EEF2FF] px-2 py-0.5 font-mono text-xs font-bold text-[#2952FF] tabular-nums">
     {formatL3Value(metric.id, value)}
    </span>
   </div>
   <p className="mt-1 text-[11px] leading-4 text-[#4A5562]">{metric.description}</p>
   <div
    className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-[#E7ECF3]"
    role="img"
    aria-label={`${metric.name}: ${formatL3Value(metric.id, value)} frente a la referencia ${reference}`}
   >
    <div className="h-full rounded-full bg-[#2952FF]" style={{ width: `${Math.max(3, Math.round(ratio * 100))}%` }} />
   </div>
   <p className="mt-1.5 text-right font-mono text-[10px] text-[#4A5562]">Referencia del equipo: {reference}</p>
  </div>
 )
}

/** Los 11 indicadores de diseño, separados según cómo se leen (más alto o más bajo es mejor). */
export default function QmoodMetricsPanel({ l3 = {}, references = {}, title = 'Indicadores de diseño del proyecto' }) {
 return (
  <section aria-label={title} className="space-y-5">
   {SECTIONS.map((section) => (
    <div key={section.id}>
     <h4 className="text-xs font-semibold text-[#122338]">
      {section.title} <span className="font-normal text-[#4A5562]">· {section.metrics.length} indicador(es)</span>
     </h4>
     <p className="mt-0.5 text-[11px] text-[#4A5562]">{section.hint}</p>
     <div className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {section.metrics.map((metric) => (
       <MetricCard
        key={metric.id}
        metric={metric}
        value={l3[metric.id] ?? 0}
        reference={references[metric.id] ?? metric.reference}
       />
      ))}
     </div>
    </div>
   ))}
  </section>
 )
}
