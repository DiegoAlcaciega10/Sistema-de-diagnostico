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

export default function StudentDiagnosisDetail({ student, group, diagnosis, readOnly = false, onBack }) {
  const [activeTab, setActiveTab] = useState('summary')
  const qmood = diagnosis.qmood ?? { l3: {}, l2: {}, l1: {}, oqi: 0, tdpi: 0, alerts: [], classes: [] }
  const sonar = diagnosis.sonar ?? null
  const sonarStatus = sonar?.status ?? 'unavailable'
  const sonarIssueCount = sonar?.issues?.length ?? 0
  const pillars = diagnosis.pillars ?? []
  const evidence = pillars[0]?.evidence
  const tabs = [
    { id: 'summary', label: 'Resumen', icon: 'chart' },
    { id: 'structure', label: 'Estructura', icon: 'layers' },
    { id: 'feedback', label: 'Evidencia y apoyo', icon: 'fileText' },
    { id: 'sonar', label: 'SonarCloud', icon: 'shield', count: sonarStatus === 'ok' ? sonarIssueCount : undefined },
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-300 pb-4">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-brand">Diagnóstico individual · NRC {group.nrc}</p>
          <h2 className="mt-1 text-xl font-semibold text-slate-900">{student.name}</h2>
          <p className="mt-1 text-xs text-slate-500">Entregable <code className="font-mono text-brand">{diagnosis.fileName}</code> · Analizado el <span className="font-mono">{diagnosis.analyzedAt}</span></p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge level={diagnosis.overallLevel} />
          <Button variant="secondary" size="sm" icon="chevronLeft" onClick={onBack}>Volver al resumen</Button>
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
                <MethodologicalBanner key={alert.id} tone={alert.severity === 'warning' ? 'estimation' : 'institutional'} title={alert.title}>{alert.detail}</MethodologicalBanner>
              ))}
            </div>
          ) : null}
          <div className="grid gap-4 xl:grid-cols-[0.9fr_1.1fr]">
            <GhBox title="Lectura rápida" subtitle="Índices globales del diseño" bodyClassName="grid gap-3 p-4 sm:grid-cols-2">
              <IndexGaugeChart value={qmood.oqi} max={OQI_REFERENCE} label="OQI · Calidad total" hint="Suma directa de los 6 atributos L1." color="#4f46e5" compact />
              <IndexGaugeChart value={qmood.tdpi} max={11} label="TDPI · Diseño normalizado" hint="Suma de 11 métricas L3 normalizadas." color="#0d9488" compact />
            </GhBox>
            <GhBox title="Perfil L1" subtitle="Atributos de calidad de la matriz L12" bodyClassName="p-4">
              <QmoodRadarChart l1={qmood.l1} title={`Perfil L1 de ${student.name}`} />
            </GhBox>
          </div>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            {pillars.map((pillar) => <PillarCard key={pillar.id} pillar={pillar} compact />)}
          </div>
        </section>
      ) : null}

      {activeTab === 'structure' ? (
        <section id="panel-structure" role="tabpanel" aria-labelledby="tab-structure" className="space-y-4">
          <GhBox title="Métricas de diseño L3" subtitle="11 métricas extraídas del AST y normalizadas respecto a referencias SQMetrics" bodyClassName="p-4">
            <QmoodMetricsPanel l3={qmood.l3} normalized={qmood.l2} />
          </GhBox>
          <ClassMetricsTable classes={qmood.classes} />
        </section>
      ) : null}

      {activeTab === 'feedback' ? (
        <section id="panel-feedback" role="tabpanel" aria-labelledby="tab-feedback" className="grid gap-4 xl:grid-cols-2">
          <div className="space-y-4">
            <AiSuggestionsCard suggestions={diagnosis.aiSuggestions} />
            <ComputationalThinkingCard data={diagnosis.computationalThinking} />
          </div>
          {evidence ? (
            <GhBox title="Evidencia AST" subtitle="Fragmento de código y nodos detectados" bodyClassName="p-4">
              <CodeLineViewer fileName={diagnosis.fileName} code={evidence.code} astNodes={evidence.astNodes} highlightLines={evidence.highlightLines} />
            </GhBox>
          ) : null}
        </section>
      ) : null}

      {activeTab === 'sonar' ? (
        <section id="panel-sonar" role="tabpanel" aria-labelledby="tab-sonar"><SonarQualityPanel sonar={sonar} /></section>
      ) : null}
    </div>
  )
}
