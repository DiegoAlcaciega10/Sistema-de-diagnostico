import HexagonalNodesChart from '../charts/HexagonalNodesChart'
import GhBox from '../ui/GhBox'
import MethodologicalBanner from '../ui/MethodologicalBanner'
import StatusBadge from '../ui/StatusBadge'

// Muestra los dos resultados guardados: el del motor (métricas QMOOD, con puntaje) y el de la IA (Gemini).
export default function ComputationalThinkingCard({ data }) {
 const dimensions = data?.dimensions ?? []
 const aiDimensions = data?.aiDimensions ?? []
 const aiStatus = data?.aiStatus
 const aiById = Object.fromEntries(aiDimensions.map((dimension) => [dimension.id, dimension]))
 const hasAi = aiDimensions.length > 0

 return (
  <GhBox
   title="Pensamiento computacional"
   subtitle={hasAi ? 'Resultado del motor y estimación de la IA' : 'Habilidades observadas en la solución'}
   actions={
    hasAi ? (
     <span className="rounded-full bg-[#F0F9FF] px-2.5 py-0.5 text-[10px] font-semibold text-[#2952FF]">
      Motor + IA
     </span>
    ) : null
   }
   bodyClassName="space-y-4 p-4"
  >
   {aiStatus === 'unavailable' ? (
    <MethodologicalBanner tone="estimation" title="La IA no respondió en esta entrega">
     <p>Se muestra solo el resultado calculado por el motor a partir de las métricas.</p>
    </MethodologicalBanner>
   ) : null}

   {dimensions.length === 0 ? (
    <p className="rounded-xl border border-slate-200 bg-[#F0F9FF]/50 p-4 text-center text-xs text-[#4A5562]">
     No hay datos de pensamiento computacional disponibles para esta entrega.
    </p>
   ) : (
    <>
     <div className="rounded-2xl border border-[rgba(10,10,10,0.07)] bg-[#F6F7F9] p-3">
      <HexagonalNodesChart dimensions={dimensions} />
     </div>

     <dl className="space-y-2">
      {dimensions.map((dimension) => {
       const ai = aiById[dimension.id]
       const differs = ai && ai.level !== dimension.level
       return (
        <div key={dimension.id ?? dimension.name} className="rounded-2xl border border-[rgba(10,10,10,0.07)] bg-white p-3.5">
         <dt className="text-xs font-semibold text-[#122338]">{dimension.name}</dt>
         <dd className="mt-2 grid gap-2 sm:grid-cols-2">
          <div className="rounded-xl bg-[#F6F7F9] px-3 py-2">
           <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#4A5562]">Motor (métricas)</p>
           <div className="mt-1 flex flex-wrap items-center gap-2">
            <StatusBadge level={dimension.level} />
            {typeof dimension.score === 'number' ? (
             <span className="font-mono text-[11px] text-[#4A5562]">{dimension.score.toFixed(1)} / 10</span>
            ) : null}
           </div>
          </div>
          <div className="rounded-xl bg-[#F0F9FF] px-3 py-2">
           <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#2952FF]">IA (Gemini)</p>
           <div className="mt-1">
            {ai ? <StatusBadge level={ai.level} /> : <span className="text-[11px] text-[#4A5562]">Sin estimación</span>}
           </div>
          </div>
         </dd>
         {ai?.evidence ? <dd className="mt-2 text-xs leading-relaxed text-[#4A5562]">{ai.evidence}</dd> : null}
         {ai?.reference || dimension.reference ? (
          <dd className="mt-1 text-xs leading-relaxed text-[#4A5562]">
           <span className="font-semibold text-[#122338]">Recomendación: </span>
           {ai?.reference || dimension.reference}
          </dd>
         ) : null}
         {differs ? (
          <dd className="mt-1 text-[11px] text-[#B45309]">
           El motor y la IA no coinciden en esta dimensión; conviene revisarla con el código.
          </dd>
         ) : null}
        </div>
       )
      })}
     </dl>
    </>
   )}
  </GhBox>
 )
}
