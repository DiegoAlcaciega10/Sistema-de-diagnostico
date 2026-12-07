import { useMemo, useState } from 'react'
import {
  SEVERITY_LABEL,
  SEVERITY_TONE,
  SONAR_METRIC_CARDS,
  SONAR_SEVERITIES,
  shortSonarFile,
} from '../../services/sonarMapper'
import SonarCharts from '../charts/SonarCharts'
import Disclosure from '../ui/Disclosure'
import GhBox from '../ui/GhBox'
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
      <div className="space-y-4">
        <MethodologicalBanner tone="estimation" title="SonarCloud no se ejecutó para esta entrega">
          <p>
            El diagnóstico QMOOD y los cuatro pilares de la POO siguen siendo válidos; solo falta la revisión
            complementaria de calidad.
          </p>
          <p className="mt-2 font-semibold text-[#061822]">Qué puede hacer</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-4">
            <li>Vuelva a cargar la entrega con la opción «Incluir SonarCloud» marcada.</li>
            <li>Si el problema continúa, pida al administrador que revise la configuración de SonarCloud del servidor.</li>
          </ul>
        </MethodologicalBanner>
        {sonar?.message ? (
          <Disclosure title="Detalle técnico" subtitle="Mensaje devuelto por el servidor, útil para soporte" icon="terminal">
            <code className="block whitespace-pre-wrap break-all font-mono text-[11px] text-[#10303f]">{sonar.message}</code>
          </Disclosure>
        ) : null}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <MethodologicalBanner tone="interpretation" title="Inspección de calidad complementaria a QMOOD">
        SonarCloud revisa mantenibilidad, seguridad y confiabilidad sobre la misma entrega. Los hallazgos
        orientan la retroalimentación docente y no reemplazan la estimación estructural QMOOD.
      </MethodologicalBanner>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {SONAR_METRIC_CARDS.map((card) => (
          <StatCard
            key={card.key}
            icon={card.icon}
            tone={card.tone}
            label={card.label}
            value={formatMetric(card, metrics)}
            detail={card.hint}
          />
        ))}
      </div>


      <GhBox
        title="Hallazgos abiertos de SonarCloud"
        subtitle="Filtre por severidad o busque por archivo, regla o mensaje para ubicar el código en el visor."
        actions={
          <span className="rounded border border-slate-200 bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-[#1f9eb3]">
            {issues.length} hallazgo(s)
          </span>
        }
        bodyClassName="p-0"
        footer={
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#10303f]/60">
            <span>{filteredIssues.length} de {issues.length} visibles</span>
            <span className="font-mono">Líneas efectivas: {formatMetric({ key: 'ncloc' }, metrics)}</span>
            <span className="font-mono">Deuda técnica: {formatDebt(metrics.sqale_index)}</span>
            <span className="font-mono">Puntos sensibles de seguridad: {formatMetric({ key: 'security_hotspots' }, metrics)}</span>
          </p>
        }
      >
        <div className="flex flex-col gap-3 border-b border-slate-200 bg-white p-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrar hallazgos por severidad">
            {SEVERITY_FILTERS.map((filter) => {
              const active = severity === filter.id
              return (
                <button
                  key={filter.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSeverity(filter.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10px] font-semibold transition-colors ${
                    active
                      ? 'border-[#1f9eb3] bg-cyan-50 text-[#1f9eb3]'
                      : 'border-slate-200 bg-white text-[#10303f]/70 hover:bg-cyan-50/50'
                  }`}
                >
                  {filter.label}
                  <span className={`rounded-full px-1.5 py-0.5 text-[9px] ${active ? 'bg-[#1f9eb3]/10' : 'bg-slate-100'}`}>
                    {counts[filter.id] ?? 0}
                  </span>
                </button>
              )
            })}
          </div>

          <label className="flex items-center gap-2 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 focus-within:border-[#1f9eb3] focus-within:ring-2 focus-within:ring-[#1f9eb3]/15">
            <Icon name="search" className="h-3.5 w-3.5 text-[#10303f]/60" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar archivo, regla o mensaje"
              aria-label="Buscar hallazgos de SonarCloud por archivo, regla o mensaje"
              className="w-full min-w-52 bg-transparent text-xs text-ink focus:outline-none"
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
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold ${
                        SEVERITY_TONE[issue.severity] ?? SEVERITY_TONE.INFO
                      }`}
                    >
                      {SEVERITY_LABEL[issue.severity] ?? issue.severity}
                    </span>
                  </td>
                  <td data-label="Archivo">
                    <span className="font-mono text-[11px] font-semibold text-[#061822]" title={issue.file}>
                      {shortSonarFile(issue.file)}
                    </span>
                    {issue.file && issue.file !== shortSonarFile(issue.file) ? (
                      <span className="mt-0.5 block font-mono text-[10px] text-[#10303f]/60">{issue.file}</span>
                    ) : null}
                  </td>
                  <td data-label="Línea" className="tabular-nums font-mono text-xs text-[#10303f]/80">
                    {issue.line ?? '—'}
                  </td>
                  <td data-label="Regla">
                    <code className="font-mono text-[11px] font-semibold text-[#1f9eb3]">{issue.rule || '—'}</code>
                  </td>
                  <td data-label="Descripción" className="max-w-md whitespace-normal text-xs text-[#10303f]/80">
                    {issue.message || 'Sin descripción.'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredIssues.length === 0 ? (
            <p className="p-6 text-center text-sm text-[#10303f]/60">
              {issues.length === 0
                ? 'SonarCloud no reportó hallazgos abiertos para esta entrega.'
                : 'No hay hallazgos que coincidan con el filtro o la búsqueda.'}
            </p>
          ) : null}
        </div>
      </GhBox>

      <Disclosure
        title="Gráficos de calidad"
        subtitle="Distribución de hallazgos por severidad y métricas de mantenibilidad"
        icon="chart"
      >
        <SonarCharts metrics={metrics} counts={counts} />
      </Disclosure>
    </div>
  )
}
