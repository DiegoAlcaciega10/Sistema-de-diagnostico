import { SEVERITY_LABEL, SONAR_SEVERITIES, TYPE_LABEL, sonarTypeOf } from '../../services/sonarMapper'
import GhBox from '../ui/GhBox'

/*
 * Los tres gráficos se calculan desde la MISMA lista de incidencias abiertas, de modo que
 * el total por tipo, el total por severidad y la tabla cruzada siempre coinciden.
 * Los puntos de revisión de seguridad (security hotspots) no forman parte de esa lista en
 * SonarCloud: se informan aparte, con su propia explicación.
 */

const SEVERITY_META = {
  BLOCKER: { color: '#8E1430', tooltip: 'Problema muy grave que puede impedir el funcionamiento correcto del programa.' },
  CRITICAL: { color: '#BB1B38', tooltip: 'Error importante o riesgo alto que conviene corregir de inmediato.' },
  MAJOR: { color: '#B45309', tooltip: 'Afecta la calidad o claridad del código; se recomienda atenderlo pronto.' },
  MINOR: { color: '#2952FF', tooltip: 'Detalle menor de estilo o limpieza, fácil de corregir.' },
  INFO: { color: '#64748B', tooltip: 'Observación informativa sin impacto directo en la ejecución.' },
}

const TYPE_META = {
  BUG: {
    color: '#BB1B38',
    hint: 'Pueden fallar al ejecutar',
    tooltip: 'Fallos en el código que pueden causar resultados incorrectos o caídas al ejecutarse (bugs).',
  },
  VULNERABILITY: {
    color: '#122338',
    hint: 'Riesgos de seguridad',
    tooltip: 'Debilidades de seguridad que podrían ser aprovechadas si el sistema se expone.',
  },
  CODE_SMELL: {
    color: '#B45309',
    hint: 'Dificultan el mantenimiento',
    tooltip:
      'Detalles de estilo o estructura que no rompen el programa, pero dificultan leerlo o mantenerlo (code smells).',
  },
  OTHER: {
    color: '#64748B',
    hint: 'SonarCloud no indicó el tipo',
    tooltip: 'Incidencias para las que SonarCloud no informó una categoría.',
  },
}

const TYPE_ORDER = ['BUG', 'VULNERABILITY', 'CODE_SMELL', 'OTHER']

const toNumber = (value) => {
  const num = Number(value)
  return Number.isFinite(num) && num >= 0 ? num : 0
}

/** Cuenta las incidencias por tipo, por severidad y por la combinación de ambos. */
function summarizeSonarIssues(issues = []) {
  const byType = Object.fromEntries(TYPE_ORDER.map((type) => [type, 0]))
  const bySeverity = Object.fromEntries(SONAR_SEVERITIES.map((sev) => [sev, 0]))
  const matrix = Object.fromEntries(
    TYPE_ORDER.map((type) => [type, Object.fromEntries(SONAR_SEVERITIES.map((sev) => [sev, 0]))]),
  )
  issues.forEach((issue) => {
    const type = sonarTypeOf(issue)
    const severity = SONAR_SEVERITIES.includes(issue.severity) ? issue.severity : 'INFO'
    byType[type] += 1
    bySeverity[severity] += 1
    matrix[type][severity] += 1
  })
  return { total: issues.length, byType, bySeverity, matrix }
}

export default function SonarCharts({ issues = [], hotspots = 0 }) {
  const { total, byType, bySeverity, matrix } = summarizeSonarIssues(issues)
  const hotspotCount = toNumber(hotspots)

  const typeRows = TYPE_ORDER.filter((type) => type !== 'OTHER' || byType.OTHER > 0).map((type) => ({
    key: type,
    label: TYPE_LABEL[type],
    value: byType[type],
    ...TYPE_META[type],
  }))

  const severityRows = SONAR_SEVERITIES.map((sev) => {
    const count = bySeverity[sev]
    return {
      key: sev,
      label: SEVERITY_LABEL[sev],
      count,
      pct: total > 0 ? Math.round((count / total) * 100) : 0,
      ...SEVERITY_META[sev],
    }
  })

  const radius = 44
  const circumference = 2 * Math.PI * radius
  const segments = typeRows.reduce(
    (acc, row) => {
      const length = total > 0 ? (row.value / total) * circumference : 0
      const segment = { ...row, length, offset: -acc.used }
      return { used: acc.used + length, items: [...acc.items, segment] }
    },
    { used: 0, items: [] },
  ).items

  const totalBadge = (
    <span className="rounded-full bg-[#EEF2FF] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#2952FF]">
      {total} abierta(s)
    </span>
  )

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <GhBox
          title="Tipos de hallazgos"
          subtitle="¿Qué clase de problema es cada incidencia?"
          actions={totalBadge}
          bodyClassName="p-4"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="flex shrink-0 items-center justify-center">
              <svg
                width="120"
                height="120"
                viewBox="0 0 120 120"
                role="img"
                aria-label={`Tipos de hallazgos SonarCloud: ${total} incidencias`}
              >
                <circle cx="60" cy="60" r={radius} fill="none" stroke="#EEF2FF" strokeWidth="14" />
                {total > 0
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
                  {total}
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
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
                >
                  <dt className="flex items-center gap-1.5 text-[11px] font-semibold text-[#122338]">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: row.color }} aria-hidden="true" />
                    <span className="truncate">{row.label}</span>
                  </dt>
                  <dd className="mt-1 flex items-baseline justify-between gap-2">
                    <span className="tabular-nums font-mono text-base font-bold text-[#122338]">{row.value}</span>
                    <span className="text-[10px] leading-tight text-[#4A5562]">{row.hint}</span>
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <p className="mt-4 rounded-lg border border-[#2952FF]/15 bg-[#EEF2FF] px-3 py-2 text-[11px] leading-relaxed text-[#122338]">
            <strong>Puntos de revisión de seguridad: {hotspotCount}.</strong> Son zonas del código que una persona debe
            revisar para confirmar si son seguras. SonarCloud no las cuenta como hallazgos, por eso no aparecen en este
            gráfico ni en la tabla.
          </p>
        </GhBox>

        <GhBox
          title="Nivel de severidad"
          subtitle="¿Qué tan urgente es corregir cada incidencia?"
          actions={totalBadge}
          bodyClassName="p-4"
        >
          <div className="space-y-3">
            {severityRows.map((row) => (
              <div key={row.key} title={row.tooltip} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2 text-xs font-medium text-[#122338]">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: row.color }} aria-hidden="true" />
                    {row.label}
                  </span>
                  <span className="tabular-nums font-mono text-[11px] text-[#4A5562]">
                    <strong className="text-[#122338]">{row.count}</strong> ({row.pct}%)
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#F1F5F9]">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${total > 0 ? Math.max(row.pct, row.count > 0 ? 4 : 0) : 0}%`,
                      backgroundColor: row.color,
                    }}
                  />
                </div>
                <p className="text-[10px] text-[#4A5562]">{row.tooltip}</p>
              </div>
            ))}
          </div>
        </GhBox>
      </div>

      <GhBox
        title="Tipo × severidad"
        subtitle="Cada incidencia tiene un tipo y una severidad: aquí se ven ambas a la vez"
        actions={totalBadge}
        bodyClassName="p-0"
      >
        <div className="diagnosis-table-wrapper" role="region" aria-label="Tabla cruzada de tipo y severidad" tabIndex={0}>
          <table className="diagnosis-table">
            <caption className="sr-only">Cantidad de incidencias abiertas por tipo y severidad</caption>
            <thead>
              <tr>
                <th scope="col">Tipo</th>
                {SONAR_SEVERITIES.map((sev) => (
                  <th key={sev} scope="col" className="text-center">
                    {SEVERITY_LABEL[sev]}
                  </th>
                ))}
                <th scope="col" className="text-center">
                  Total
                </th>
              </tr>
            </thead>
            <tbody>
              {typeRows.map((row) => (
                <tr key={row.key}>
                  <th scope="row" className="text-left">
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-[#122338]">
                      <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: row.color }} aria-hidden="true" />
                      {row.label}
                    </span>
                  </th>
                  {SONAR_SEVERITIES.map((sev) => {
                    const value = matrix[row.key][sev]
                    return (
                      <td
                        key={sev}
                        data-label={SEVERITY_LABEL[sev]}
                        className={`text-center tabular-nums font-mono text-xs ${
                          value > 0 ? 'font-bold text-[#122338]' : 'text-[#4A5562]/50'
                        }`}
                      >
                        {value > 0 ? value : '·'}
                      </td>
                    )
                  })}
                  <td data-label="Total" className="text-center tabular-nums font-mono text-xs font-bold text-[#122338]">
                    {row.value}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GhBox>
    </div>
  )
}
