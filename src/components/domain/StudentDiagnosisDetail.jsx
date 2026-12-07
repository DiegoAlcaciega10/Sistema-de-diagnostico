import { useState } from 'react'
import { OQI_REFERENCE } from '../../data/qmood'
import IndexGaugeChart from '../charts/IndexGaugeChart'
import QmoodMetricsPanel from '../charts/QmoodMetricsPanel'
import QmoodRadarChart from '../charts/QmoodRadarChart'
import RepoTabsHeader from '../layout/RepoTabsHeader'
import Button from '../ui/Button'
import CodeLineViewer from '../ui/CodeLineViewer'
import Disclosure from '../ui/Disclosure'
import GhBox from '../ui/GhBox'
import HelpButton from '../ui/HelpButton'
import MethodologicalBanner from '../ui/MethodologicalBanner'
import StatCard from '../ui/StatCard'
import StatusBadge from '../ui/StatusBadge'
import AiSuggestionsCard from './AiSuggestionsCard'
import ClassMetricsTable from './ClassMetricsTable'
import ComputationalThinkingCard from './ComputationalThinkingCard'
import DeliveredSourceCard from './DeliveredSourceCard'
import DiagnosisHelp from './DiagnosisHelp'
import PillarCard from './PillarCard'
import SonarQualityPanel from './SonarQualityPanel'

const splitCodeBlocks = (code = '') => {
  const lines = code.replace(/\n$/, '').split('\n')
  if (lines.length < 8) {
    return [{ code, startLine: 1, endLine: lines.length }]
  }

  const mid = Math.ceil(lines.length / 2)
  let splitIndex = mid
  for (let offset = 0; offset <= 3; offset += 1) {
    if (mid + offset < lines.length - 2 && (lines[mid + offset - 1].trim() === '' || lines[mid + offset - 1].trim() === '}')) {
      splitIndex = mid + offset
      break
    }
    if (mid - offset > 2 && (lines[mid - offset - 1].trim() === '' || lines[mid - offset - 1].trim() === '}')) {
      splitIndex = mid - offset
      break
    }
  }

  return [
    { code: lines.slice(0, splitIndex).join('\n'), startLine: 1, endLine: splitIndex },
    { code: lines.slice(splitIndex).join('\n'), startLine: splitIndex + 1, endLine: lines.length },
  ]
}

function AstNodesList({ astNodes = [] }) {
  if (astNodes.length === 0) return null
  return (
    <div className="flex flex-wrap gap-1.5">
      {astNodes.map((node, index) => {
        const text =
          typeof node === 'string'
            ? node
            : `${node?.label ?? 'ast_node'}${node?.type ? `: ${node.type}` : ''}`
        return (
          <span
            key={`${text}-${index}`}
            className="rounded-full border border-cyan-200 bg-cyan-50 px-2.5 py-1 font-mono text-[11px] font-medium text-[#1f9eb3]"
          >
            {text}
          </span>
        )
      })}
    </div>
  )
}

function EntitySummaryList({ classes = [] }) {
  if (classes.length === 0) {
    return <p className="text-xs text-[#10303f]/70">Sin entidades adicionales registradas.</p>
  }
  return (
    <ul className="space-y-1.5">
      {classes.slice(0, 5).map((cls) => (
        <li
          key={cls.name}
          className="flex items-center justify-between gap-2 rounded border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs"
        >
          <span className="truncate font-mono font-semibold text-[#061822]">
            {cls.name}
            <span className="ml-1.5 font-normal text-[#10303f]/60">({cls.kind ?? 'class'})</span>
          </span>
          <span className="shrink-0 font-mono text-[11px] text-[#10303f]/70">
            NOM {cls.nom ?? 0} · DAM {Number(cls.dam ?? 0).toFixed(2)} · NOP {cls.nop ?? 0}
          </span>
        </li>
      ))}
    </ul>
  )
}

export default function StudentDiagnosisDetail({ student, group, diagnosis, readOnly = false, onBack }) {
  const [activeTab, setActiveTab] = useState('summary')
  const qmood = diagnosis.qmood ?? { l3: {}, l2: {}, l1: {}, oqi: 0, tdpi: 0, alerts: [], classes: [] }
  const sonar = diagnosis.sonar ?? null
  const sonarStatus = sonar?.status ?? 'unavailable'
  const sonarIssueCount = sonar?.issues?.length ?? 0
  const pillars = diagnosis.pillars ?? []
  const alerts = qmood.alerts ?? []
  const warningCount = alerts.filter((alert) => alert.severity === 'warning').length
  const classes = qmood.classes ?? []
  const evidence = pillars[0]?.evidence
  const codeBlocks = evidence ? splitCodeBlocks(evidence.code) : []

  // Pestañas ordenadas de lo general a lo específico; el contador anticipa lo que hay dentro.
  const tabs = [
    { id: 'summary', label: 'Resumen', icon: 'chart' },
    { id: 'structure', label: 'Pilares y métricas', icon: 'layers' },
    { id: 'code', label: 'Código', icon: 'code', count: classes.length || undefined },
    { id: 'sonar', label: 'SonarCloud', icon: 'shield', count: sonarStatus === 'ok' ? sonarIssueCount : undefined },
    { id: 'diagnosis', label: 'Sugerencias', icon: 'lightbulb' },
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
        <div className="min-w-0">
          <p className="text-[11px] font-light uppercase tracking-[0.18em] text-[#10303f]">
            Diagnóstico individual · NRC {group.nrc}
          </p>
          <h2 className="mt-0.5 flex flex-wrap items-center gap-3 text-xl font-light uppercase tracking-[0.04em] text-[#061822]">
            {student.name}
            <StatusBadge level={diagnosis.overallLevel} />
          </h2>
          <p className="mt-1 text-xs text-[#10303f]/70">
            Entregable <code className="font-mono text-[#1f9eb3]">{diagnosis.fileName}</code> · Analizado el{' '}
            <span className="font-mono">{diagnosis.analyzedAt}</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <HelpButton
            label="¿Cómo leer este diagnóstico?"
            title="Cómo leer el diagnóstico"
            description="Significado de los índices, atributos y niveles que aparecen en esta pantalla."
          >
            <DiagnosisHelp />
          </HelpButton>
          <Button variant="secondary" size="sm" icon="chevronLeft" onClick={onBack}>
            Volver al resumen
          </Button>
        </div>
      </div>

      {readOnly ? (
        <MethodologicalBanner tone="readonly" title="Consulta en modo de solo lectura">
          La supervisión no permite alterar el diagnóstico, las métricas ni las sugerencias generadas.
        </MethodologicalBanner>
      ) : null}

      <section aria-label="Indicadores clave del estudiante" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon="gauge"
          label="OQI · Calidad total"
          value={(qmood.oqi ?? 0).toFixed(2)}
          detail={`Referencia del equipo: ${OQI_REFERENCE}`}
        />
        <StatCard
          icon="layers"
          tone="accent"
          label="TDPI · Diseño"
          value={(qmood.tdpi ?? 0).toFixed(2)}
          detail="Escala de 0 a 11"
        />
        <StatCard
          icon={warningCount > 0 ? 'alert' : 'circleCheck'}
          tone={warningCount > 0 ? 'amber' : 'brand'}
          label="Alertas de diseño"
          value={alerts.length}
          detail={warningCount > 0 ? `${warningCount} de advertencia` : 'Sin advertencias'}
        />
        <StatCard
          icon="shield"
          tone={sonarStatus === 'ok' && sonarIssueCount > 0 ? 'rose' : 'brand'}
          label="Hallazgos SonarCloud"
          value={sonarStatus === 'ok' ? sonarIssueCount : 'N/D'}
          detail={sonarStatus === 'ok' ? 'Revisión complementaria' : 'No se ejecutó en esta entrega'}
        />
      </section>

      <RepoTabsHeader tabs={tabs} activeId={activeTab} onChange={setActiveTab} label="Vistas del diagnóstico" />

      {activeTab === 'summary' ? (
        <section id="panel-summary" role="tabpanel" aria-labelledby="tab-summary" className="space-y-4">
          {alerts.length > 0 ? (
            <Disclosure
              title="Alertas de diseño"
              subtitle="Patrones del código que conviene revisar con el estudiante"
              icon="alert"
              badge={alerts.length}
              defaultOpen={warningCount > 0}
            >
              <div className="grid gap-2 lg:grid-cols-2">
                {alerts.map((alert) => (
                  <MethodologicalBanner
                    key={alert.id}
                    tone={alert.severity === 'warning' ? 'estimation' : 'institutional'}
                    title={alert.title}
                  >
                    {alert.detail}
                  </MethodologicalBanner>
                ))}
              </div>
            </Disclosure>
          ) : null}

          <div className="grid gap-4 xl:grid-cols-[1fr_1fr]">
            <GhBox
              title="Pilares de la POO"
              subtitle="Puntaje sobre 10 y nivel estimado"
              actions={
                <Button variant="ghost" size="sm" icon="chevronRight" iconPosition="right" onClick={() => setActiveTab('structure')}>
                  Ver detalle
                </Button>
              }
              bodyClassName="p-4"
            >
              <dl className="grid gap-2 sm:grid-cols-2">
                {pillars.map((pillar) => (
                  <div
                    key={pillar.id}
                    className="flex items-center justify-between gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <dt className="truncate text-xs font-semibold text-[#061822]">{pillar.name}</dt>
                      <dd className="mt-0.5 font-mono text-[11px] font-semibold text-[#1f9eb3]">
                        {((pillar.score ?? 0) * 10).toFixed(1)} / 10
                      </dd>
                    </div>
                    <StatusBadge level={pillar.level} className="px-2 text-[10px]" />
                  </div>
                ))}
              </dl>
            </GhBox>
            <GhBox title="Perfil de calidad L1" subtitle="Los 6 atributos de la matriz QMOOD" bodyClassName="p-3">
              <QmoodRadarChart l1={qmood.l1} title={`Perfil L1 de ${student.name}`} compact />
            </GhBox>
          </div>

          <Disclosure title="OQI y TDPI en detalle" subtitle="Posición de cada índice respecto a su referencia" icon="gauge">
            <div className="grid gap-3 sm:grid-cols-2">
              <IndexGaugeChart
                value={qmood.oqi}
                max={OQI_REFERENCE}
                label="OQI · Calidad total"
                hint="Suma directa de los 6 atributos L1."
                color="#1f9eb3"
                compact
              />
              <IndexGaugeChart
                value={qmood.tdpi}
                max={11}
                label="TDPI · Diseño normalizado"
                hint="Suma de 11 métricas L3 normalizadas."
                color="#43d4e8"
                compact
              />
            </div>
          </Disclosure>
        </section>
      ) : null}

      {activeTab === 'structure' ? (
        <section id="panel-structure" role="tabpanel" aria-labelledby="tab-structure" className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            {pillars.map((pillar) => (
              <PillarCard key={pillar.id} pillar={pillar} compact />
            ))}
          </div>
          <Disclosure
            title="Métricas de diseño L3"
            subtitle="11 métricas extraídas del AST y normalizadas con los valores de referencia del equipo"
            icon="sliders"
            badge="11"
            defaultOpen
          >
            <QmoodMetricsPanel l3={qmood.l3} normalized={qmood.l2} />
          </Disclosure>
          {classes.length > 0 ? (
            <Disclosure
              title="Métricas por clase o interfaz"
              subtitle="Valores L3 individuales y puntos ciegos (clase anémica, uso de instanceof)"
              icon="network"
              badge={`${classes.length} entidad(es)`}
              bodyClassName="p-0"
            >
              <ClassMetricsTable classes={classes} embedded />
            </Disclosure>
          ) : null}
        </section>
      ) : null}

      {activeTab === 'code' ? (
        <section id="panel-code" role="tabpanel" aria-labelledby="tab-code" className="space-y-4">
          <DeliveredSourceCard deliveryId={diagnosis.deliveryId} classes={classes} />

          {evidence ? (
            <Disclosure
              title="Estructura detectada por el analizador"
              subtitle="Resumen de clases, nodos AST y entidades encontradas en la entrega"
              icon="scan"
              defaultOpen={!diagnosis.deliveryId}
            >
              <div className="space-y-4">
                <div className={`grid gap-4 ${codeBlocks.length > 1 ? 'lg:grid-cols-2' : ''}`}>
                  {codeBlocks.map((block) => (
                    <CodeLineViewer
                      key={block.startLine}
                      title={`AST Java · Líneas ${block.startLine}–${block.endLine}`}
                      fileName={diagnosis.fileName}
                      code={block.code}
                      astNodes={evidence.astNodes}
                      highlightLines={evidence.highlightLines}
                      startLine={block.startLine}
                      showAstFooter={false}
                    />
                  ))}
                </div>
                <div className="grid gap-4 lg:grid-cols-2">
                  {evidence.astNodes?.length > 0 ? (
                    <div>
                      <h4 className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#10303f]/60">
                        Nodos AST detectados
                      </h4>
                      <AstNodesList astNodes={evidence.astNodes} />
                    </div>
                  ) : null}
                  <div>
                    <h4 className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#10303f]/60">
                      Entidades detectadas
                    </h4>
                    <EntitySummaryList classes={classes} />
                  </div>
                </div>
              </div>
            </Disclosure>
          ) : null}
        </section>
      ) : null}

      {activeTab === 'sonar' ? (
        <section id="panel-sonar" role="tabpanel" aria-labelledby="tab-sonar">
          <SonarQualityPanel sonar={sonar} />
        </section>
      ) : null}

      {activeTab === 'diagnosis' ? (
        <section id="panel-diagnosis" role="tabpanel" aria-labelledby="tab-diagnosis" className="space-y-4">
          <div className="grid gap-4 xl:grid-cols-[1.05fr_0.95fr]">
            <AiSuggestionsCard suggestions={diagnosis.aiSuggestions} />
            <ComputationalThinkingCard data={diagnosis.computationalThinking} />
          </div>
        </section>
      ) : null}
    </div>
  )
}
