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
      className="rounded-none border border-[rgba(59,102,130,0.2)] bg-[#E9F0F5] px-2.5 py-1 font-mono text-[11px] font-medium text-[#122338]"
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
  return <p className="text-xs text-[#4A5562]">Sin entidades adicionales registradas.</p>
 }
 return (
  <ul className="space-y-1.5">
   {classes.slice(0, 5).map((cls) => (
    <li
     key={cls.name}
     className="flex items-center justify-between gap-2 rounded-none border border-[rgba(18,35,56,0.08)] bg-[#F0F9FF] px-2.5 py-1.5 text-xs"
    >
     <span className="truncate font-mono font-semibold text-[#122338]">
      {cls.name}
      <span className="ml-1.5 font-normal text-[#4A5562]">({cls.kind ?? 'class'})</span>
     </span>
     <span className="shrink-0 font-mono text-[11px] text-[#4A5562]">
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
   <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[rgba(18,35,56,0.08)] pb-4">
    <div className="min-w-0">
     <p className="text-[11px] font-light uppercase tracking-[0.18em] text-[#4A5562]">
      Diagnóstico individual · NRC {group.nrc}
     </p>
     <h2 className="mt-0.5 flex flex-wrap items-center gap-3 text-xl font-light uppercase tracking-[0.04em] text-[#122338]">
      {student.name}
      <StatusBadge level={diagnosis.overallLevel} />
     </h2>
     <p className="mt-1 text-xs text-[#4A5562]">
      Entregable <code className="font-mono text-[#122338]">{diagnosis.fileName}</code> · Analizado el{' '}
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
     label="Calidad general"
     value={(qmood.oqi ?? 0).toFixed(2)}
     detail={`Escala sobre ${OQI_REFERENCE} puntos`}
    />
    <StatCard
     icon="layers"
     tone="accent"
     label="Índice de diseño"
     value={(qmood.tdpi ?? 0).toFixed(2)}
     detail="Escala de 0 a 11"
    />
    <StatCard
     icon={warningCount > 0 ? 'alert' : 'circleCheck'}
     tone={warningCount > 0 ? 'amber' : 'brand'}
     label="Alertas"
     value={alerts.length}
     detail={warningCount > 0 ? `${warningCount} por revisar` : 'Sin alertas'}
    />
    <StatCard
     icon="shield"
     tone={sonarStatus === 'ok' && sonarIssueCount > 0 ? 'rose' : 'brand'}
     label="SonarCloud"
     value={sonarStatus === 'ok' ? sonarIssueCount : 'N/D'}
     detail={sonarStatus === 'ok' ? 'Hallazgos abiertos' : 'No ejecutado'}
    />
   </section>

   <RepoTabsHeader tabs={tabs} activeId={activeTab} onChange={setActiveTab} label="Vistas del diagnóstico" />

   {activeTab === 'summary' ? (
    <section id="panel-summary" role="tabpanel" aria-labelledby="tab-summary" className="panel-enter space-y-4">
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
          className="flex items-center justify-between gap-2 rounded-xl border border-[rgba(18,35,56,0.08)] bg-[#F0F9FF] px-3.5 py-2.5"
         >
          <div className="min-w-0">
           <dt className="truncate text-xs font-semibold text-[#122338]">{pillar.name}</dt>
           <dd className="mt-0.5 font-mono text-[11px] font-semibold text-[#52606D]">
            {((pillar.score ?? 0) * 10).toFixed(1)} / 10
           </dd>
          </div>
          <StatusBadge level={pillar.level} className="px-2 text-[10px]" />
         </div>
        ))}
       </dl>
      </GhBox>
      <GhBox title="Perfil de calidad" subtitle="Seis dimensiones clave del diseño" bodyClassName="p-3">
       <QmoodRadarChart l1={qmood.l1} title={`Perfil de calidad de ${student.name}`} compact />
      </GhBox>
     </div>

     <Disclosure title="Detalle de calidad y diseño" subtitle="Posición de cada indicador respecto a su meta esperada" icon="gauge">
      <div className="grid gap-3 sm:grid-cols-2">
       <IndexGaugeChart
        value={qmood.oqi}
        max={OQI_REFERENCE}
        label="Calidad general"
        hint="Combina las 6 dimensiones de calidad del código."
        color="#2952FF"
        compact
       />
       <IndexGaugeChart
        value={qmood.tdpi}
        max={11}
        label="Índice de diseño"
        hint="Resume los 11 indicadores estructurales en escala de 0 a 11."
        color="#0284c7"
        compact
       />
      </div>
     </Disclosure>
    </section>
   ) : null}

   {activeTab === 'structure' ? (
    <section id="panel-structure" role="tabpanel" aria-labelledby="tab-structure" className="panel-enter space-y-4">
     <Disclosure
      title="Indicadores de diseño del proyecto"
      subtitle="11 medidas sobre cómo están organizadas las clases, métodos y relaciones"
      icon="sliders"
      badge="11"
      defaultOpen
     >
      <QmoodMetricsPanel l3={qmood.l3} normalized={qmood.l2} />
     </Disclosure>
     <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
      {pillars.map((pillar) => (
       <PillarCard key={pillar.id} pillar={pillar} compact />
      ))}
     </div>
     {classes.length > 0 ? (
      <Disclosure
       title="Detalle por clase o interfaz"
       subtitle="Indicadores individuales y alertas como clases sin lógica o uso de instanceof"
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
    <section id="panel-code" role="tabpanel" aria-labelledby="tab-code" className="panel-enter space-y-4">
     <DeliveredSourceCard deliveryId={diagnosis.deliveryId} classes={classes} />

     {evidence ? (
      <Disclosure
       title="Elementos detectados en el código"
       subtitle="Resumen de clases, métodos y estructuras encontradas en la entrega"
       icon="scan"
       defaultOpen={!diagnosis.deliveryId}
      >
       <div className="space-y-4">
        <div className={`grid gap-4 ${codeBlocks.length > 1 ? 'lg:grid-cols-2' : ''}`}>
         {codeBlocks.map((block) => (
          <CodeLineViewer
           key={block.startLine}
           title={`Código Java · Líneas ${block.startLine}–${block.endLine}`}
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
           <h4 className="mb-2 text-[11px] font-semibold text-[#52525B]">
            Estructuras detectadas
           </h4>
           <AstNodesList astNodes={evidence.astNodes} />
          </div>
         ) : null}
         <div>
          <h4 className="mb-2 text-[11px] font-semibold text-[#52525B]">
           Clases y entidades encontradas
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
