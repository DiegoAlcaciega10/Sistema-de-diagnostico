import { SEVERITY_LABEL } from '../../services/sonarMapper'
import GhBox from '../ui/GhBox'

const SEVERITY_META = [
  { key: 'BLOCKER', label: SEVERITY_LABEL.BLOCKER, color: '#e11d48' },
  { key: 'CRITICAL', label: SEVERITY_LABEL.CRITICAL, color: '#ea580c' },
  { key: 'MAJOR', label: SEVERITY_LABEL.MAJOR, color: '#d97706' },
  { key: 'MINOR', label: SEVERITY_LABEL.MINOR, color: '#2952FF' },
  { key: 'INFO', label: SEVERITY_LABEL.INFO, color: '#64748b' },
]

const TYPE_META = [
  { key: 'bugs', label: 'Defectos', color: '#e11d48' },
  { key: 'vulnerabilities', label: 'Vulnerabilidades', color: '#ea580c' },
  { key: 'code_smells', label: 'Olores de código', color: '#d97706' },
  { key: 'security_hotspots', label: 'Puntos sensibles', color: '#2952FF' },
]

const toNumber = (value) => {
  const num = Number(value)
  return Number.isFinite(num) && num >= 0 ? num : 0
}

const formatDebt = (minutes) => {
  const value = Number(minutes)
  if (!Number.isFinite(value)) return 'N/D'
  if (value < 60) return `${Math.round(value)} min`
  return `${(value / 60).toFixed(1)} h`
}

export default function SonarCharts({ metrics = {}, counts = {} }) {
  const totalIssues = toNumber(counts.ALL)
  const severityRows = SEVERITY_META.map((item) => {
    const count = toNumber(counts[item.key])
    const pct = totalIssues > 0 ? Math.round((count / totalIssues) * 100) : 0
    return { ...item, count, pct }
  })

  const typeRows = TYPE_META.map((item) => ({
    ...item,
    value: toNumber(metrics[item.key]),
  }))
  const totalTyped = typeRows.reduce((sum, item) => sum + item.value, 0)

  const radius = 42
  const circumference = 2 * Math.PI * radius
  const segments = typeRows.reduce(
    (acc, row) => {
      const length = totalTyped > 0 ? (row.value / totalTyped) * circumference : 0
      const segment = { ...row, length, offset: -acc.used }
      return { used: acc.used + length, items: [...acc.items, segment] }
    },
    { used: 0, items: [] },
  ).items

  const duplication = toNumber(metrics.duplicated_lines_density)
  const complexity = toNumber(metrics.cognitive_complexity)
  const ncloc = toNumber(metrics.ncloc)

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <GhBox
        title="Hallazgos por severidad"
        subtitle="Distribución de incidencias abiertas"
        actions={
          <span className="rounded-full bg-[#F0F9FF] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#2952FF]">
            Total: {totalIssues}
          </span>
        }
        bodyClassName="p-4"
      >
        <div className="space-y-3">
          {severityRows.map((row) => (
            <div key={row.key} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 text-xs font-medium text-[#0A0A0A]">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: row.color }}
                    aria-hidden="true"
                  />
                  {row.label}
                </span>
                <span className="tabular-nums font-mono text-[11px] text-[#52525B]">
                  <strong className="text-[#0A0A0A]">{row.count}</strong> ({row.pct}%)
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[#F0F9FF]">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${totalIssues > 0 ? Math.max(row.pct, row.count > 0 ? 4 : 0) : 0}%`,
                    backgroundColor: row.color,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </GhBox>

      <GhBox
        title="Perfil de calidad y mantenimiento"
        subtitle="Composición de hallazgos, duplicación y deuda técnica"
        actions={
          <span className="rounded-full bg-[#F0F9FF] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#2952FF]">
            {ncloc > 0 ? `${Math.round(ncloc)} líneas` : 'Métricas'}
          </span>
        }
        bodyClassName="p-4"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="flex shrink-0 items-center justify-center">
            <svg
              width="116"
              height="116"
              viewBox="0 0 116 116"
              role="img"
              aria-label={`Composición SonarCloud: ${totalTyped} elementos`}
            >
              <circle cx="58" cy="58" r={radius} fill="none" stroke="#E0F2FE" strokeWidth="14" />
              {totalTyped > 0
                ? segments.map((seg) =>
                    seg.length > 0 ? (
                      <circle
                        key={seg.key}
                        cx="58"
                        cy="58"
                        r={radius}
                        fill="none"
                        stroke={seg.color}
                        strokeWidth="14"
                        strokeDasharray={`${seg.length} ${circumference - seg.length}`}
                        strokeDashoffset={seg.offset}
                        transform="rotate(-90 58 58)"
                      />
                    ) : null,
                  )
                : null}
              <text x="58" y="55" textAnchor="middle" className="fill-[#0A0A0A] font-mono text-[16px] font-bold">
                {totalTyped}
              </text>
              <text x="58" y="70" textAnchor="middle" className="fill-[#52525B] font-mono text-[9px]">
                hallazgos
              </text>
            </svg>
          </div>

          <div className="min-w-0 flex-1 space-y-3">
            <dl className="grid grid-cols-2 gap-2">
              {typeRows.map((row, idx) => (
                <div
                  key={row.key}
                  className={`rounded-xl border px-3 py-2 ${
                    idx % 2 === 1
                      ? 'border-sky-200/80 bg-[#F0F9FF]'
                      : 'border-[rgba(10,10,10,0.08)] bg-white'
                  }`}
                >
                  <dt className="flex items-center gap-1.5 text-[10px] font-medium text-[#52525B]">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: row.color }} aria-hidden="true" />
                    {row.label}
                  </dt>
                  <dd className="tabular-nums mt-0.5 font-mono text-xs font-bold text-[#0A0A0A]">{row.value}</dd>
                </div>
              ))}
            </dl>

            <div className="space-y-2 border-t border-[rgba(10,10,10,0.07)] pt-2.5">
              <div>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#52525B]">Duplicación de líneas</span>
                  <span className="tabular-nums font-mono font-semibold text-[#0A0A0A]">{duplication.toFixed(1)}%</span>
                </div>
                <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-[#F0F9FF]">
                  <div
                    className="h-full rounded-full bg-[#2952FF]"
                    style={{ width: `${Math.min(100, duplication * 4)}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between text-[11px]">
                <span className="text-[#52525B]">Complejidad / Deuda</span>
                <span className="tabular-nums font-mono font-semibold text-[#2952FF]">
                  {Math.round(complexity)} · {formatDebt(metrics.sqale_index)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </GhBox>
    </div>
  )
}
