import { useMemo, useState } from 'react'
import {
  SEVERITY_LABEL,
  SEVERITY_TONE,
  SONAR_SEVERITIES,
  shortSonarFile,
} from '../../services/sonarMapper'
import SonarCharts from '../charts/SonarCharts'
import Disclosure from '../ui/Disclosure'
import Icon from '../ui/Icon'
import MethodologicalBanner from '../ui/MethodologicalBanner'
import StatCard from '../ui/StatCard'

const SEVERITY_FILTERS = [
  { id: 'ALL', label: 'Todas' },
  ...SONAR_SEVERITIES.map((severity) => ({ id: severity, label: SEVERITY_LABEL[severity] ?? severity })),
]

const formatMetric = (card, metrics) => {
  const raw = metrics?.[card.key]
  if (raw === null || raw === undefined || raw === '') return 'N/D'
  const value = Number(raw)
  if (!Number.isFinite(value)) return String(raw)
  if (card.decimals) return `${value.toFixed(card.decimals)}${card.unit ?? ''}`
  return `${Math.round(value)}${card.unit ?? ''}`
}

const formatDebt = (minutes) => {
  const value = Number(minutes)
  if (!Number.isFinite(value)) return 'N/D'
  if (value < 60) return `${Math.round(value)} min`
  return `${(value / 60).toFixed(1)} h`
}

export default function SonarQualityPanel({ sonar }) {
  const [severity, setSeverity] = useState('ALL')
  const [query, setQuery] = useState('')

  const status = sonar?.status ?? 'unavailable'
  const metrics = sonar?.metrics ?? {}
  const issues = useMemo(() => sonar?.issues ?? [], [sonar])

  const counts = useMemo(() => {
    const total = { ALL: issues.length }
    SONAR_SEVERITIES.forEach((level) => {
      total[level] = 0
    })
    issues.forEach((issue) => {
      total[issue.severity] = (total[issue.severity] ?? 0) + 1
    })
    return total
  }, [issues])

  const filteredIssues = useMemo(() => {
    const term = query.trim().toLowerCase()
    return issues.filter((issue) => {
      if (severity !== 'ALL' && issue.severity !== severity) return false
      if (!term) return true
      return (
        issue.file.toLowerCase().includes(term) ||
        issue.message.toLowerCase().includes(term) ||
        issue.rule.toLowerCase().includes(term)
      )
    })
  }, [issues, query, severity])

  if (status !== 'ok') {
    return (
      <div className="panel-enter space-y-4">
        <MethodologicalBanner tone="estimation" title="SonarCloud no se ejecutó en esta entrega">
          <p>
            El diagnóstico principal sigue disponible. Para incluir SonarCloud, vuelve a subir el archivo con la opción
            activada.
          </p>
        </MethodologicalBanner>
        {sonar?.message ? (
          <Disclosure title="Detalle técnico" subtitle="Mensaje del servidor" icon="terminal">
            <code className="block whitespace-pre-wrap break-all font-mono text-[11px] text-[#4A5562]">
              {sonar.message}
            </code>
          </Disclosure>
        ) : null}
      </div>
    )
  }

  return (
    <div className="panel-enter space-y-4">
      <section aria-label="Métricas de tamaño y mantenibilidad del código" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div
          className="cursor-help"
          title="Cantidad real de líneas de código ejecutable, sin contar comentarios ni líneas en blanco."
        >
          <StatCard
            icon="code"
            tone="brand"
            label="Líneas efectivas"
            value={formatMetric({ key: 'ncloc' }, metrics)}
            detail="Código sin comentarios ni espacios"
          />
        </div>
        <div
          className="cursor-help"
          title="Mide qué tan difícil es seguir la lógica del código (condicionales anidados, bucles y saltos). En SonarQube se llama complejidad cognitiva."
        >
          <StatCard
            icon="brain"
            tone="brand"
            label="Dificultad de lectura"
            value={formatMetric({ key: 'cognitive_complexity' }, metrics)}
            detail="Qué tan complejo es entender la lógica"
          />
        </div>
        <div
          className="cursor-help"
          title="Tiempo estimado que tomaría corregir todas las prácticas mejorables detectadas. En SonarQube se conoce como deuda técnica."
        >
          <StatCard
            icon="clock"
            tone="amber"
            label="Tiempo de corrección"
            value={formatDebt(metrics.sqale_index)}
            detail="Esfuerzo estimado para pulir el código"
          />
        </div>
        <div
          className="cursor-help"
          title="Porcentaje de bloques de código repetidos que podrían unificarse en un solo método o clase."
        >
          <StatCard
            icon="layers"
            tone="accent"
            label="Código duplicado"
            value={formatMetric({ key: 'duplicated_lines_density', unit: '%', decimals: 1 }, metrics)}
            detail="Porcentaje de líneas repetidas"
          />
        </div>
      </section>

      <Disclosure
        title="Resumen visual de hallazgos"
        subtitle="Tipos de problemas detectados (izquierda) y nivel de urgencia (derecha)"
        icon="chart"
        badge={`${issues.length} abierto(s)`}
        defaultOpen
      >
        <SonarCharts metrics={metrics} counts={counts} />
      </Disclosure>

      <Disclosure
        title="Detalle por archivo y línea"
        subtitle="Filtra por severidad o busca por archivo, regla o descripción"
        icon="file"
        badge={`${issues.length} incidencia(s)`}
        bodyClassName="p-0"
      >
        <div className="flex flex-col gap-3 border-b border-[rgba(10,10,10,0.07)] bg-[#F0F9FF]/60 p-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrar hallazgos por severidad">
            {SEVERITY_FILTERS.map((filter) => {
              const active = severity === filter.id
              return (
                <button
                  key={filter.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSeverity(filter.id)}
                  className={`btn-tactile inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold ${
                    active
                      ? 'border-black bg-black text-white shadow-xs'
                      : 'border-sky-200/80 bg-white text-[#4A5562] hover:border-[#2952FF]/40 hover:text-[#122338]'
                  }`}
                >
                  {filter.label}
                  <span
                    className={`rounded-full px-1.5 py-0.5 font-mono text-[9px] tabular-nums ${
                      active ? 'bg-[#2952FF] text-white' : 'bg-[#F0F9FF] text-[#2952FF]'
                    }`}
                  >
                    {counts[filter.id] ?? 0}
                  </span>
                </button>
              )
            })}
          </div>

          <label className="flex items-center gap-2 rounded-full border border-sky-200 bg-white px-3.5 py-1.5 focus-within:border-[#2952FF] focus-within:ring-2 focus-within:ring-[#2952FF]/15">
            <Icon name="search" className="h-3.5 w-3.5 text-[#4A5562]" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar archivo, regla o mensaje"
              aria-label="Buscar hallazgos de SonarCloud por archivo, regla o mensaje"
              className="w-full min-w-52 bg-transparent text-xs text-[#122338] placeholder:text-[#4A5562]/60 focus:outline-none"
            />
          </label>
        </div>

        <div
          className="diagnosis-table-wrapper"
          role="region"
          aria-label="Hallazgos de SonarCloud"
          tabIndex={0}
        >
          <table className="diagnosis-table">
            <caption className="sr-only">Hallazgos abiertos de SonarCloud por severidad, archivo y línea</caption>
            <thead>
              <tr>
                <th scope="col">Severidad</th>
                <th scope="col">Archivo</th>
                <th scope="col">Línea</th>
                <th scope="col">Regla</th>
                <th scope="col">Descripción</th>
              </tr>
            </thead>
            <tbody>
              {filteredIssues.map((issue) => (
                <tr key={issue.key}>
                  <td data-label="Severidad">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${
                        SEVERITY_TONE[issue.severity] ?? SEVERITY_TONE.INFO
                      }`}
                    >
                      {SEVERITY_LABEL[issue.severity] ?? issue.severity}
                    </span>
                  </td>
                  <td data-label="Archivo">
                    <span className="font-mono text-[11px] font-semibold text-[#122338]" title={issue.file}>
                      {shortSonarFile(issue.file)}
                    </span>
                    {issue.file && issue.file !== shortSonarFile(issue.file) ? (
                      <span className="mt-0.5 block font-mono text-[10px] text-[#4A5562]">{issue.file}</span>
                    ) : null}
                  </td>
                  <td data-label="Línea" className="tabular-nums font-mono text-xs text-[#4A5562]">
                    {issue.line ?? '—'}
                  </td>
                  <td data-label="Regla">
                    <code className="rounded bg-[#F0F9FF] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#2952FF]">
                      {issue.rule || '—'}
                    </code>
                  </td>
                  <td data-label="Descripción" className="max-w-md whitespace-normal text-xs text-[#4A5562]">
                    {issue.message || 'Sin descripción.'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredIssues.length === 0 ? (
            <p className="p-6 text-center text-sm text-[#4A5562]">
              {issues.length === 0
                ? 'SonarCloud no reportó hallazgos abiertos para esta entrega.'
                : 'No hay hallazgos que coincidan con el filtro o la búsqueda.'}
            </p>
          ) : null}
        </div>
        <div className="border-t border-[rgba(10,10,10,0.07)] bg-[#FAFAFA] px-4 py-2.5">
          <p className="text-[11px] text-[#4A5562]">
            Mostrando <strong className="text-[#122338]">{filteredIssues.length}</strong> de {issues.length}{' '}
            incidencia(s) abierta(s)
          </p>
        </div>
      </Disclosure>
    </div>
  )
}
