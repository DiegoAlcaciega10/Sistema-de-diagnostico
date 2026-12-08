import HexagonalNodesChart from '../charts/HexagonalNodesChart'
import GhBox from '../ui/GhBox'
import StatusBadge from '../ui/StatusBadge'

export default function ComputationalThinkingCard({ data }) {
  const dimensions = data?.dimensions ?? []

  return (
    <GhBox
      title="Pensamiento computacional"
      subtitle="Habilidades observadas en la solución"
      bodyClassName="p-4"
    >
      <div className="rounded-2xl border border-[rgba(10,10,10,0.07)] bg-[#F6F7F9] p-3">
        <HexagonalNodesChart dimensions={dimensions} />
      </div>

      <dl className="mt-4 space-y-2">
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
    </GhBox>
  )
}
