import GhBox from '../ui/GhBox'
import MethodologicalBanner from '../ui/MethodologicalBanner'

export default function CriteriaPanel({ criteria }) {
 return (
  <div className="space-y-4">
   <MethodologicalBanner tone="readonly" title="Criterios y umbrales de referencia">
    Configuración institucional de solo lectura. No es posible editar reglas, umbrales ni fundamentos científicos
    desde esta interfaz.
   </MethodologicalBanner>

   <div className="grid gap-3 lg:grid-cols-2">
    {criteria.map((criterion) => (
     <GhBox
      key={criterion.id}
      title={criterion.pillar}
      subtitle={criterion.rule}
      actions={
       <span className="rounded-none border border-[#122338]/20 bg-[#E9F0F5] px-2 py-1 font-mono text-xs font-semibold text-[#122338]">
        ≥ {criterion.threshold.toFixed(2)}
       </span>
      }
      bodyClassName="p-4"
     >
      <dl className="space-y-2 border-t border-[rgba(18,35,56,0.08)] pt-3 text-xs">
       <div className="flex flex-wrap gap-2">
        <dt className="font-semibold text-[#4A5562]">Referencia:</dt>
        <dd className="flex-1 text-[#4A5562]">{criterion.reference}</dd>
       </div>
       <div className="flex gap-2">
        <dt className="font-semibold text-[#4A5562]">Versión:</dt>
        <dd className="font-mono text-[#4A5562]">{criterion.version}</dd>
       </div>
       <div className="flex gap-2">
        <dt className="font-semibold text-[#4A5562]">Actualizado:</dt>
        <dd className="font-mono text-[#4A5562]">{criterion.updatedAt}</dd>
       </div>
      </dl>
     </GhBox>
    ))}
   </div>
  </div>
 )
}
