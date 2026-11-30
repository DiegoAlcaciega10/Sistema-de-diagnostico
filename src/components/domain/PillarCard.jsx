import CodeLineViewer from '../ui/CodeLineViewer'
import GhBox from '../ui/GhBox'
import StatusBadge from '../ui/StatusBadge'

export default function PillarCard({ pillar, fileName }) {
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
          <span className="font-semibold text-slate-600">Puntaje estimado del pilar</span>
          <span className="font-mono font-semibold text-brand">{scoreOutOfTen} / 10</span>
        </div>
        <progress
          className="progress-editorial mt-2"
          value={percentage}
          max="100"
          aria-label={`Estimación de dominio en ${pillar.name}`}
        />
        <p className="mt-1.5 text-[11px] text-slate-500">
          Umbral de referencia:{' '}
          <span className="font-mono font-semibold text-slate-800">{(pillar.threshold * 10).toFixed(1)} / 10</span>
        </p>
      </div>

      {metrics.length > 0 ? (
        <div className="mt-4">
          <p className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Métricas QMOOD L3 asociadas
          </p>
          <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {metrics.map((metric) => (
              <div key={metric.id} className="rounded border border-slate-200 bg-slate-50 px-2.5 py-2">
                <dt className="font-mono text-[10px] font-bold text-brand">{metric.label}</dt>
                <dd className="tabular-nums mt-0.5 font-mono text-xs font-semibold text-ink">{metric.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      ) : null}

      {attributes.length > 0 ? (
        <div className="mt-4">
          <p className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Atributos L1 impactados
          </p>
          <div className="flex flex-wrap gap-2">
            {attributes.map((attr) => (
              <span
                key={attr.id}
                className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] text-slate-700"
              >
                {attr.label}:{' '}
                <strong className="tabular-nums font-mono font-semibold text-ink">
                  {attr.value > 0 ? '+' : ''}
                  {Number(attr.value ?? 0).toFixed(2)}
                </strong>
              </span>
            ))}
          </div>
        </div>
      ) : null}

      <div className="mt-4">
        <CodeLineViewer
          fileName={fileName}
          code={pillar.evidence.code}
          astNodes={pillar.evidence.astNodes}
          highlightLines={pillar.evidence.highlightLines}
        />
      </div>
    </GhBox>
  )
}
