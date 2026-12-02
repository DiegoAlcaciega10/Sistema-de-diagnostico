import { OQI_REFERENCE } from '../../data/qmood'
import IndexGaugeChart from '../charts/IndexGaugeChart'
import QmoodMetricsPanel from '../charts/QmoodMetricsPanel'
import QmoodRadarChart from '../charts/QmoodRadarChart'
import Button from '../ui/Button'
import GhBox from '../ui/GhBox'
import MethodologicalBanner from '../ui/MethodologicalBanner'
import StatusBadge from '../ui/StatusBadge'
import AiSuggestionsCard from './AiSuggestionsCard'
import ClassMetricsTable from './ClassMetricsTable'
import ComputationalThinkingCard from './ComputationalThinkingCard'
import DeliveredSourceCard from './DeliveredSourceCard'
import PillarCard from './PillarCard'

export default function StudentDiagnosisDetail({ student, group, diagnosis, readOnly = false, onBack }) {
  const qmood = diagnosis.qmood ?? { l3: {}, l2: {}, l1: {}, oqi: 0, tdpi: 0, alerts: [], classes: [] }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-300 pb-4">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-brand">
            Diagnóstico individual · NRC {group.nrc}
          </p>
          <h2 className="mt-1 text-xl font-semibold text-slate-900">{student.name}</h2>
          <p className="mt-1 text-xs text-slate-500">
            Entregable <code className="font-mono text-brand">{diagnosis.fileName}</code> · Analizado el{' '}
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

      <MethodologicalBanner tone="estimation" title="Estimación formativa basada en AST Java y QMOOD, no calificación">
        El análisis inspecciona archivos <code className="font-mono">.java</code> o proyectos{' '}
        <code className="font-mono">.zip</code> con <code className="font-mono">tree-sitter-java</code> sin exigir
        compilación. Las métricas orientan la retroalimentación docente.
      </MethodologicalBanner>

      {readOnly ? (
        <MethodologicalBanner tone="readonly" title="Consulta administrativa en modo de solo lectura">
          La supervisión no permite alterar el diagnóstico, las métricas ni las sugerencias generadas.
        </MethodologicalBanner>
      ) : null}

      {qmood.alerts?.length > 0 ? (
        <div className="grid gap-3 md:grid-cols-2">
          {qmood.alerts.map((alert) => (
            <MethodologicalBanner
              key={alert.id}
              tone={alert.severity === 'warning' ? 'estimation' : 'institutional'}
              title={`Alerta pedagógica: ${alert.title}`}
            >
              {alert.detail}
            </MethodologicalBanner>
          ))}
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[0.85fr_1.15fr]">
        <GhBox title="Índices globales QMOOD" subtitle="OQI (Bansiya & Davis) y TDPI (SQMetrics)" bodyClassName="p-4 space-y-4">
          <IndexGaugeChart
            value={qmood.oqi}
            max={OQI_REFERENCE}
            label="OQI · Calidad total"
            hint="Suma directa de los 6 atributos L1."
            color="#4f46e5"
            compact
          />
          <div className="border-t border-slate-200 pt-4">
            <IndexGaugeChart
              value={qmood.tdpi}
              max={11}
              label="TDPI · Diseño normalizado"
              hint="Suma de 11 métricas L3 normalizadas en [0, 11]."
              color="#0d9488"
              compact
            />
          </div>
        </GhBox>

        <GhBox title="Atributos de calidad L1 (Matriz L12)" subtitle="Perfil estructural del proyecto Java" bodyClassName="p-4">
          <QmoodRadarChart l1={qmood.l1} title={`Perfil L1 de ${student.name}`} />
        </GhBox>
      </div>

      <GhBox
        title="Métricas de diseño de Nivel 3 (L3)"
        subtitle="11 métricas extraídas por AST y normalizadas respecto a valores de referencia"
        bodyClassName="p-4"
      >
        <QmoodMetricsPanel l3={qmood.l3} normalized={qmood.l2} />
      </GhBox>

      <ClassMetricsTable classes={qmood.classes} />

      <DeliveredSourceCard deliveryId={diagnosis.deliveryId} classes={qmood.classes} />

      <div className="grid gap-4 xl:grid-cols-2">
        {diagnosis.pillars.map((pillar) => (
          <PillarCard key={pillar.id} pillar={pillar} fileName={diagnosis.fileName} />
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <AiSuggestionsCard suggestions={diagnosis.aiSuggestions} />
        <ComputationalThinkingCard data={diagnosis.computationalThinking} />
      </div>
    </div>
  )
}
