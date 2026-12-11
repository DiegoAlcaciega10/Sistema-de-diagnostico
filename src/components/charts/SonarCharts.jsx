import { SEVERITY_LABEL } from '../../services/sonarMapper'
import GhBox from '../ui/GhBox'

const SEVERITY_META = [
  { key: 'BLOCKER', label: SEVERITY_LABEL.BLOCKER, color: '#9f1239', tooltip: 'Problema muy grave que puede impedir el funcionamiento correcto del programa.' },
  { key: 'CRITICAL', label: SEVERITY_LABEL.CRITICAL, color: '#ea580c', tooltip: 'Error importante o riesgo alto que conviene corregir de inmediato.' },
  { key: 'MAJOR', label: SEVERITY_LABEL.MAJOR, color: '#f59e0b', tooltip: 'Afecta la calidad o claridad del código; recomendable atender pronto.' },
  { key: 'MINOR', label: SEVERITY_LABEL.MINOR, color: '#122338', tooltip: 'Detalle menor de estilo o limpieza fácil de corregir.' },
  { key: 'INFO', label: SEVERITY_LABEL.INFO, color: '#64748b', tooltip: 'Observación informativa sin impacto directo en la ejecución.' },
]

const TYPE_META = [
  {
    key: 'bugs',
    label: 'Errores lógicos',
    hint: 'Pueden fallar al ejecutar',
    color: '#e11d48',
    tooltip: 'Fallos en el código que pueden causar resultados incorrectos o caídas al ejecutarse (bugs).',
  },
  {
    key: 'vulnerabilities',
    label: 'Vulnerabilidades',
    hint: 'Riesgos de seguridad',
    color: '#7c3aed',
    tooltip: 'Debilidades de seguridad que podrían ser aprovechadas si el sistema se expone.',
  },
  {
    key: 'code_smells',
    label: 'Prácticas mejorables',
    hint: 'Dificultan el mantenimiento',
    color: '#d97706',
    tooltip: 'Detalles de estilo o estructura que no rompen el programa, pero dificultan leerlo o mantenerlo (olores de código / code smells).',
  },
  {
    key: 'security_hotspots',
    label: 'Revisión de seguridad',
    hint: 'Requieren chequeo manual',
    color: '#2952FF',
    tooltip: 'Zonas sensibles del código que conviene revisar manualmente para confirmar que son seguras (security hotspots).',
  },
]

const toNumber = (value) => {
  const num = Number(value)
  return Number.isFinite(num) && num >= 0 ? num : 0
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

  const radius = 44
  const circumference = 2 * Math.PI * radius
  const segments = typeRows.reduce(
    (acc, row) => {
      const length = totalTyped > 0 ? (row.value / totalTyped) * circumference : 0
      const segment = { ...row, length, offset: -acc.used }
      return { used: acc.used + length, items: [...acc.items, segment] }
    },
    { used: 0, items: [] },
  ).items

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <GhBox
        title="Tipos de hallazgos"
        subtitle="Qué categoría de problemas detectó SonarCloud"
        actions={
          <span className="rounded-full bg-[#F0F9FF] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#2952FF]">
            Total: {totalTyped}
          </span>
        }
        bodyClassName="p-4"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="flex shrink-0 items-center justify-center">
            <svg
              width="120"
              height="120"
              viewBox="0 0 120 120"
              role="img"
              aria-label={`Tipos de hallazgos SonarCloud: ${totalTyped} elementos`}
            >
              <circle cx="60" cy="60" r={radius} fill="none" stroke="#E0F2FE" strokeWidth="14" />
              {totalTyped > 0
                ? segments.map((seg) =>
                    seg.length > 0 ? (
                      <circle
                        key={seg.key}
                        cx="60"
                        cy="60"
                        r={radius}
                        fill="none"
                        stroke={seg.color}
                        strokeWidth="14"
                        strokeDasharray={`${seg.length} ${circumference - seg.length}`}
                        strokeDashoffset={seg.offset}
                        transform="rotate(-90 60 60)"
                      />
                    ) : null,
                  )
                : null}
              <text x="60" y="57" textAnchor="middle" className="fill-[#122338] font-mono text-[17px] font-bold">
                {totalTyped}
              </text>
              <text x="60" y="72" textAnchor="middle" className="fill-[#4A5562] font-mono text-[9px]">
                hallazgos
              </text>
            </svg>
          </div>

          <dl className="grid min-w-0 flex-1 grid-cols-2 gap-2.5">
            {typeRows.map((row) => (
              <div
                key={row.key}
                title={row.tooltip}
                className="cursor-help rounded-xl border border-slate-200 bg-white px-3 py-2.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
              >
                <dt className="flex items-center gap-1.5 text-[11px] font-semibold text-[#122338]">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: row.color }} aria-hidden="true" />
                  <span className="truncate">{row.label}</span>
                </dt>
                <dd className="mt-1 flex items-baseline justify-between gap-2">
                  <span className="tabular-nums font-mono text-base font-bold text-[#122338]">{row.value}</span>
                  <span className="truncate text-[10px] text-[#4A5562]">{row.hint}</span>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </GhBox>

      <GhBox
        title="Nivel de severidad"
        subtitle="Qué tan urgentes son las incidencias abiertas"
        actions={
          <span className="rounded-full bg-[#F0F9FF] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#2952FF]">
            {totalIssues} abiertas
          </span>
        }
        bodyClassName="p-4"
      >
        <div className="space-y-3">
          {severityRows.map((row) => (
            <div key={row.key} title={row.tooltip} className="cursor-help space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 text-xs font-medium text-[#122338]">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: row.color }}
                    aria-hidden="true"
                  />
                  {row.label}
                </span>
                <span className="tabular-nums font-mono text-[11px] text-[#4A5562]">
                  <strong className="text-[#122338]">{row.count}</strong> ({row.pct}%)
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
    </div>
  )
}
