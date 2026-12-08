import HexagonalNodesChart from '../charts/HexagonalNodesChart'
import GhBox from '../ui/GhBox'
import MethodologicalBanner from '../ui/MethodologicalBanner'
import StatusBadge from '../ui/StatusBadge'

export default function ComputationalThinkingCard({ data }) {
  const dimensions = data?.dimensions ?? []
  const aiStatus = data?.aiStatus

  return (
    <GhBox
      title="Pensamiento computacional"
      subtitle="Habilidades observadas en la solución"
      actions={
        aiStatus === 'ok' ? (
          <span className="rounded-full bg-[#F0F9FF] px-2.5 py-0.5 text-[10px] font-semibold text-[#2952FF]">
            Generado con IA
          </span>
        ) : null
      }
      bodyClassName="space-y-4 p-4"
    >
      {aiStatus === 'unavailable' ? (
        <MethodologicalBanner tone="estimation" title="Estimación base (IA no disponible)">
          <p>No se recibió respuesta de Gemini; se muestra la estimación de respaldo para esta entrega.</p>
        </MethodologicalBanner>
      ) : null}

      {dimensions.length === 0 ? (
        <p className="rounded-xl border border-slate-200 bg-[#F0F9FF]/50 p-4 text-center text-xs text-[#52525B]">
          No hay datos de pensamiento computacional disponibles para esta entrega.
        </p>
      ) : (
        <>
          <div className="rounded-2xl border border-[rgba(10,10,10,0.07)] bg-[#F6F7F9] p-3">
            <HexagonalNodesChart dimensions={dimensions} />
          </div>

          <dl className="space-y-2">
            {dimensions.map((dimension) => (
              <div
                key={dimension.name}
                className="rounded-2xl border border-[rgba(10,10,10,0.07)] bg-white p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <dt className="text-xs font-semibold text-[#0A0A0A]">{dimension.name}</dt>
                  <StatusBadge level={dimension.level} />
                </div>
                <dd className="mt-1.5 text-xs leading-relaxed text-[#52525B]">{dimension.evidence}</dd>
              </div>
            ))}
          </dl>
        </>
      )}
    </GhBox>
  )
}
