import { formatL3Value } from '../../data/qmood'
import GhBox from '../ui/GhBox'
import StatusBadge from '../ui/StatusBadge'

export default function PillarCard({ pillar, compact = false }) {
  const scoreOutOfTen = ((pillar.score ?? 0) * 10).toFixed(1)
  const percentage = Math.round((pillar.score ?? 0) * 100)
  const metrics = pillar.metrics ?? []
  const attributes = pillar.attributes ?? []

  return (
    <GhBox
      title={pillar.name}
      subtitle={pillar.description}
      actions={<StatusBadge level={pillar.level} />}
      bodyClassName="p-4"
    >
      <div>
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-[#4A5562]">Puntaje del pilar</span>
          <span className="font-mono font-bold text-[#2952FF]">{scoreOutOfTen} / 10</span>
        </div>
        <progress
          className="progress-editorial mt-2"
          value={percentage}
          max="100"
          aria-label={`Estimación de dominio en ${pillar.name}`}
        />
        <p className="mt-1.5 text-[11px] text-[#4A5562]">
          Satisfactorio desde:{' '}
          <span className="font-mono font-semibold text-[#122338]">{(pillar.threshold * 10).toFixed(1)} / 10</span>
        </p>
        {pillar.level === 'Sin evidencia' ? (
          <p className="mt-1.5 text-[11px] text-[#4A5562]">
            La entrega no usa esta técnica. No se considera un error: el enunciado puede no requerirla.
          </p>
        ) : null}
      </div>

      {metrics.length > 0 ? (
        <div className="mt-4">
          <p className="mb-2 text-[11px] font-semibold text-[#4A5562]">Indicadores evaluados</p>
          <dl className="grid grid-cols-2 gap-2">
            {metrics.map((metric) => (
              <div
                key={metric.id}
                className="cursor-help rounded-xl border border-sky-200/70 bg-[#F0F9FF] px-2.5 py-2"
                title={metric.name ?? metric.label}
              >
                <dt className="truncate font-mono text-[10px] font-bold tracking-wide text-[#4A5562]">
                  {metric.label}
                </dt>
                <dd className="tabular-nums mt-0.5 font-mono text-xs font-bold text-[#122338]">
                  {formatL3Value(metric.id, metric.value)}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      ) : null}

      {!compact && attributes.length > 0 ? (
        <div className="mt-4">
          <p className="mb-2 text-[11px] font-semibold text-[#4A5562]">Dimensiones que impacta</p>
          <div className="flex flex-wrap gap-2">
            {attributes.map((attr) => (
              <span
                key={attr.id}
                className="inline-flex items-center gap-1.5 rounded-full border border-[rgba(10,10,10,0.08)] bg-white px-2.5 py-1 text-[11px] text-[#4A5562]"
              >
                {attr.label}:{' '}
                <strong className="tabular-nums font-mono font-semibold text-[#122338]">
                  {attr.value > 0 ? '+' : ''}
                  {Number(attr.value ?? 0).toFixed(2)}
                </strong>
              </span>
            ))}
          </div>
        </div>
      ) : null}
    </GhBox>
  )
}
