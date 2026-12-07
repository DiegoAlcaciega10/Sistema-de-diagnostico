import { useState } from 'react'
import { OQI_REFERENCE } from '../../data/qmood'
import IndexGaugeChart from '../charts/IndexGaugeChart'
import QmoodMetricsPanel from '../charts/QmoodMetricsPanel'
import QmoodRadarChart from '../charts/QmoodRadarChart'
import RepoTabsHeader from '../layout/RepoTabsHeader'
import Button from '../ui/Button'
import CodeLineViewer from '../ui/CodeLineViewer'
import GhBox from '../ui/GhBox'
import MethodologicalBanner from '../ui/MethodologicalBanner'
import StatusBadge from '../ui/StatusBadge'
import AiSuggestionsCard from './AiSuggestionsCard'
import ClassMetricsTable from './ClassMetricsTable'
import ComputationalThinkingCard from './ComputationalThinkingCard'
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
  const evidence = pillars[0]?.evidence
  const codeBlocks = evidence ? splitCodeBlocks(evidence.code) : []

  const tabs = [
    { id: 'summary', label: 'Resumen', icon: 'chart' },
    { id: 'structure', label: 'Pilares y estructura', icon: 'layers' },
    { id: 'sonar', label: 'SonarCloud', icon: 'shield', count: sonarStatus === 'ok' ? sonarIssueCount : undefined },
    { id: 'diagnosis', label: 'Diagnóstico', icon: 'fileText' },
  ]

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <p className="text-[11px] font-light uppercase tracking-[0.18em] text-[#10303f]">
            Diagnóstico individual · NRC {group.nrc}
          </p>
          <h2 className="mt-0.5 text-xl font-light uppercase tracking-[0.04em] text-[#061822]">{student.name}</h2>
          <p className="mt-1 text-xs text-[#10303f]/70">
            Entregable <code className="font-mono text-[#1f9eb3]">{diagnosis.fileName}</code> · Analizado el{' '}
            <span className="font-mono">{diagnosis.analyzedAt}</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge level={diagnosis.overallLevel} />
          <Button variant="secondary" size="sm" icon="chevronLeft" onClick={onBack}>
            Volver al resumen
          </Button>
        </div>
      </div>

      {readOnly ? (
        <MethodologicalBanner tone="readonly" title="Consulta administrativa en modo de solo lectura">
          La supervisión no permite alterar el diagnóstico, las métricas ni las sugerencias generadas.
        </MethodologicalBanner>
      ) : null}

      <RepoTabsHeader tabs={tabs} activeId={activeTab} onChange={setActiveTab} label="Vistas del diagnóstico" />

      {activeTab === 'summary' ? (
        <section id="panel-summary" role="tabpanel" aria-labelledby="tab-summary" className="space-y-4">
          {qmood.alerts?.length > 0 ? (
            <div className="grid gap-2 lg:grid-cols-2">
              {qmood.alerts.map((alert) => (
                <MethodologicalBanner
                  key={alert.id}
                  tone={alert.severity === 'warning' ? 'estimation' : 'institutional'}
                  title={alert.title}
                >
                  {alert.detail}
                </MethodologicalBanner>
              ))}
            </div>
          ) : null}

          <div className="grid gap-3 xl:grid-cols-[0.9fr_1.1fr]">
            <GhBox title="Lectura rápida" subtitle="Índices globales del diseño" bodyClassName="grid gap-2 p-3 sm:grid-cols-2">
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
            </GhBox>
            <GhBox title="Perfil L1" subtitle="Atributos de calidad de la matriz L12" bodyClassName="p-3">
              <QmoodRadarChart l1={qmood.l1} title={`Perfil L1 de ${student.name}`} compact />
            </GhBox>
          </div>

          {evidence ? (
            <div className="space-y-4">
              <div className={`grid gap-4 ${codeBlocks.length > 1 ? 'lg:grid-cols-2' : 'lg:grid-cols-[1.15fr_0.85fr]'}`}>
                {codeBlocks.map((block, idx) => (
                  <GhBox
                    key={block.startLine}
                    title={codeBlocks.length > 1 ? `Evidencia de código · Bloque ${idx + 1}` : 'Evidencia de código'}
                    subtitle={`Líneas ${block.startLine}–${block.endLine} · ${diagnosis.fileName}`}
                    bodyClassName="p-3"
                  >
                    <CodeLineViewer
                      title={`AST Java · Líneas ${block.startLine}–${block.endLine}`}
                      fileName={diagnosis.fileName}
                      code={block.code}
                      astNodes={evidence.astNodes}
                      highlightLines={evidence.highlightLines}
                      startLine={block.startLine}
                      showAstFooter={false}
                    />
                  </GhBox>
                ))}

                {codeBlocks.length === 1 ? (
                  <GhBox
                    title="Nodos AST y entidades"
                    subtitle="Elementos estructurales detectados en el código"
                    bodyClassName="space-y-4 p-4"
                  >
                    {evidence.astNodes?.length > 0 ? (
                      <div>
                        <p className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#10303f]/60">
                          Nodos AST detectados
                        </p>
                        <AstNodesList astNodes={evidence.astNodes} />
                      </div>
                    ) : null}

                    {qmood.classes?.length > 0 ? (
                      <div className="border-t border-slate-200 pt-3">
                        <p className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#10303f]/60">
                          Resumen rápido por entidad
                        </p>
                        <EntitySummaryList classes={qmood.classes} />
                      </div>
                    ) : null}
                  </GhBox>
                ) : null}
              </div>

              {codeBlocks.length > 1 ? (
                <div className="grid gap-4 lg:grid-cols-2">
                  <GhBox title="Nodos AST detectados" subtitle="Marcadores estructurales extraídos" bodyClassName="p-4">
                    <AstNodesList astNodes={evidence.astNodes} />
                  </GhBox>

                  <GhBox title="Entidades detectadas" subtitle="Resumen rápido de clases e interfaces" bodyClassName="p-4">
                    <EntitySummaryList classes={qmood.classes} />
                  </GhBox>
                </div>
              ) : null}
            </div>
          ) : null}
        </section>
      ) : null}

      {activeTab === 'structure' ? (
        <section id="panel-structure" role="tabpanel" aria-labelledby="tab-structure" className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            {pillars.map((pillar) => (
              <PillarCard key={pillar.id} pillar={pillar} compact />
            ))}
          </div>
          <GhBox
            title="Métricas de diseño L3"
            subtitle="11 métricas extraídas del AST y normalizadas respecto a referencias SQMetrics"
            bodyClassName="p-4"
          >
            <QmoodMetricsPanel l3={qmood.l3} normalized={qmood.l2} />
          </GhBox>
          <ClassMetricsTable classes={qmood.classes} />
        </section>
      ) : null}

      {activeTab === 'sonar' ? (
        <section id="panel-sonar" role="tabpanel" aria-labelledby="tab-sonar">
          <SonarQualityPanel sonar={sonar} />
        </section>
      ) : null}

      {activeTab === 'diagnosis' ? (
        <section id="panel-diagnosis" role="tabpanel" aria-labelledby="tab-diagnosis" className="space-y-4">
          <GhBox
            title="Síntesis diagnóstica formativa"
            subtitle="Panorama consolidado de pilares POO, orientación pedagógica y pensamiento computacional"
            actions={<StatusBadge level={diagnosis.overallLevel} />}
            bodyClassName="p-4"
          >
            <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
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

          <div className="grid gap-4 xl:grid-cols-[1.05fr_0.95fr]">
            <AiSuggestionsCard suggestions={diagnosis.aiSuggestions} />
            <ComputationalThinkingCard data={diagnosis.computationalThinking} />
          </div>
        </section>
      ) : null}
    </div>
  )
}
