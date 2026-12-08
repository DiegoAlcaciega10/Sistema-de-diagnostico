import { useMemo, useState } from 'react'
import { PILLARS } from '../../data/mockData'
import { OQI_REFERENCE, QMOOD_L1 } from '../../data/qmood'
import ConcentricArcsChart from '../charts/ConcentricArcsChart'
import GridLineBarChart from '../charts/GridLineBarChart'
import IndexGaugeChart from '../charts/IndexGaugeChart'
import QmoodRadarChart from '../charts/QmoodRadarChart'
import SegmentedBlocksChart from '../charts/SegmentedBlocksChart'
import DiagnosisFilters from './DiagnosisFilters'
import Button from '../ui/Button'
import Disclosure from '../ui/Disclosure'
import GhBox from '../ui/GhBox'
import HelpButton from '../ui/HelpButton'
import Icon from '../ui/Icon'
import MethodologicalBanner from '../ui/MethodologicalBanner'
import StatCard from '../ui/StatCard'
import StatusBadge from '../ui/StatusBadge'
import DiagnosisHelp from './DiagnosisHelp'

const emptyCounts = () => ({ Deficiente: 0, 'En desarrollo': 0, Satisfactorio: 0 })
const shortNames = {
 abstraction: 'Abs.',
 encapsulation: 'Enc.',
 inheritance: 'Her.',
 polymorphism: 'Pol.',
}

export default function GroupSummaryView({
 group,
 students,
 diagnosesByStudent,
 readOnly = false,
 onOpenStudent,
 onUpload,
}) {
 const [filters, setFilters] = useState({ name: '', date: '', level: '' })

 const rows = useMemo(
  () =>
   students
    .filter((student) => student.groupId === group.id)
    .map((student) => ({ student, diagnosis: diagnosesByStudent[student.id] }))
    .filter((row) => Boolean(row.diagnosis)),
  [students, diagnosesByStudent, group.id],
 )

 const distributions = useMemo(
  () =>
   PILLARS.map((pillar) => {
    const counts = emptyCounts()
    rows.forEach(({ diagnosis }) => {
     const found = diagnosis.pillars.find((item) => item.id === pillar.id)
     if (found) counts[found.level] += 1
    })
    return { id: pillar.id, name: pillar.name, counts, total: rows.length }
   }),
  [rows],
 )

 const pillarScores = useMemo(() => {
  const total = rows.length
  return PILLARS.map((pillar) => {
   const sum = rows.reduce((accumulator, { diagnosis }) => {
    const found = diagnosis.pillars?.find((item) => item.id === pillar.id)
    return accumulator + (found?.score ?? 0)
   }, 0)
   const score = total > 0 ? sum / total : 0
   return { ...pillar, score, shortName: shortNames[pillar.id] ?? pillar.name }
  })
 }, [rows])

 const groupQmood = useMemo(() => {
  if (rows.length === 0) {
   return {
    oqi: 0,
    tdpi: 0,
    l1: Object.fromEntries(QMOOD_L1.map((attr) => [attr.id, 0])),
    alertCount: 0,
   }
  }
  const count = rows.length
  const oqi = rows.reduce((sum, { diagnosis }) => sum + (diagnosis.qmood?.oqi ?? 0), 0) / count
  const tdpi = rows.reduce((sum, { diagnosis }) => sum + (diagnosis.qmood?.tdpi ?? 0), 0) / count
  const alertCount = rows.reduce((sum, { diagnosis }) => sum + (diagnosis.qmood?.alerts?.length ?? 0), 0)
  const l1 = Object.fromEntries(
   QMOOD_L1.map((attr) => [
    attr.id,
    rows.reduce((sum, { diagnosis }) => sum + (diagnosis.qmood?.l1?.[attr.id] ?? 0), 0) / count,
   ]),
  )
  return { oqi, tdpi, l1, alertCount }
 }, [rows])

 const needsAttention = rows.filter(({ diagnosis }) => diagnosis.overallLevel === 'Deficiente').length
 const activeFilters = [filters.name, filters.date, filters.level].filter(Boolean).length

 const filteredRows = rows.filter(({ student, diagnosis }) => {
  const matchesName = student.name.toLowerCase().includes(filters.name.trim().toLowerCase())
  const matchesDate = !filters.date || diagnosis.analyzedAt === filters.date
  const matchesLevel = !filters.level || diagnosis.overallLevel === filters.level
  return matchesName && matchesDate && matchesLevel
 })

 const readOnlyBanner = readOnly ? (
  <MethodologicalBanner tone="readonly" title="Supervisión en modo de solo lectura">
   Puede consultar los diagnósticos del NRC {group.nrc}, pero no modificar grupos, entregables ni reglas.
  </MethodologicalBanner>
 ) : null

 if (rows.length === 0) {
  return (
   <div className="space-y-4">
    {readOnlyBanner}
    <GhBox title="Aún no hay diagnósticos" subtitle={`NRC ${group.nrc} · ${group.subject}`} bodyClassName="p-0">
     <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-none border border-[rgba(18,35,56,0.08)] bg-[#E9F0F5] text-[#122338]">
       <Icon name="fileText" className="h-5 w-5" />
      </span>
      <h3 className="mt-4 text-sm font-semibold text-[#122338]">Este grupo todavía no tiene entregables analizados</h3>
      <p className="mt-1 max-w-md text-xs leading-relaxed text-[#4A5562]">
       Cargue archivos <code className="font-mono">.java</code> o proyectos <code className="font-mono">.zip</code>.
       Cuando termine el análisis, cada estudiante aparecerá aquí y podrá abrir su diagnóstico.
      </p>
      {!readOnly && onUpload ? (
       <Button icon="upload" className="mt-5" onClick={onUpload}>
        Cargar primer entregable
       </Button>
      ) : null}
     </div>
    </GhBox>
   </div>
  )
 }

 return (
  <div className="space-y-4">
   {readOnlyBanner}

   <section aria-label="Indicadores clave del grupo" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
    <StatCard icon="users" label="Diagnósticos" value={rows.length} detail="Entregas analizadas en el grupo" />
    <StatCard
     icon="gauge"
     label="Calidad general"
     value={groupQmood.oqi.toFixed(2)}
     detail={`Promedio del grupo sobre ${OQI_REFERENCE}`}
    />
    <StatCard
     icon="layers"
     tone="accent"
     label="Índice de diseño"
     value={groupQmood.tdpi.toFixed(2)}
     detail="Promedio en escala de 0 a 11"
    />
    <StatCard
     icon={needsAttention > 0 ? 'alertOctagon' : 'circleCheck'}
     tone={needsAttention > 0 ? 'rose' : 'brand'}
     label="Requieren atención"
     value={needsAttention}
     detail={`Nivel global Deficiente · ${groupQmood.alertCount} alerta(s) de diseño`}
    />
   </section>

   <GhBox
    title="Estudiantes del grupo"
    subtitle="Abra un diagnóstico para ver métricas, código, SonarCloud y sugerencias."
    actions={
     <HelpButton
      label="¿Cómo leer la tabla?"
      title="Cómo leer el diagnóstico"
      description="Significado de los índices, atributos y niveles que aparecen en el sistema."
     >
      <DiagnosisHelp />
     </HelpButton>
    }
    bodyClassName="p-0"
    footer={
     <p className="text-[11px] text-[#4A5562]" role="status" aria-live="polite">
      {filteredRows.length} de {rows.length} diagnósticos visibles
      {activeFilters > 0 ? ` · ${activeFilters} filtro(s) activo(s)` : ''}
     </p>
    }
   >
    <div className="border-b border-[rgba(18,35,56,0.08)] bg-white p-4">
     <DiagnosisFilters filters={filters} onChange={setFilters} />
    </div>
    <div
     className="diagnosis-table-wrapper diagnosis-table-wrapper--no-scroll"
     role="region"
     aria-label={`Tabla de diagnósticos del grupo ${group.nrc}`}
     tabIndex={0}
    >
     <table className="diagnosis-table diagnosis-table--compact">
      <caption className="sr-only">Diagnósticos Java QMOOD por estudiante y pilar de la POO</caption>
      <thead>
       <tr>
        <th scope="col">Estudiante</th>
        <th scope="col">Nivel global</th>
        <th scope="col">Calidad</th>
        <th scope="col">Diseño</th>
        {PILLARS.map((pillar) => (
         <th key={pillar.id} scope="col">
          {pillar.name}
         </th>
        ))}
        <th scope="col">
         <span className="sr-only">Acción</span>
        </th>
       </tr>
      </thead>
      <tbody>
       {filteredRows.map(({ student, diagnosis }) => (
        <tr key={student.id}>
         <th scope="row">
          <button
           type="button"
           onClick={() => onOpenStudent?.(student)}
           className="block max-w-[180px] truncate text-left text-xs font-semibold text-[#122338] underline decoration-[rgba(18,35,56,0.3)] underline-offset-2 hover:decoration-[#122338]"
           title={student.name}
          >
           {student.name}
          </button>
          <span
           className="block max-w-[180px] truncate font-mono text-[10px] font-normal text-[#4A5562]"
           title={diagnosis.fileName}
          >
           {diagnosis.fileName}
          </span>
         </th>
         <td data-label="Nivel global">
          <StatusBadge level={diagnosis.overallLevel} className="px-2 text-[10px]" />
         </td>
         <td data-label="Calidad" className="font-mono text-xs font-semibold text-[#122338]">
          {(diagnosis.qmood?.oqi ?? 0).toFixed(2)}
         </td>
         <td data-label="Diseño" className="font-mono text-xs font-semibold text-[#122338]">
          {(diagnosis.qmood?.tdpi ?? 0).toFixed(2)}
         </td>
         {PILLARS.map((pillar) => {
          const value = diagnosis.pillars.find((item) => item.id === pillar.id)
          return (
           <td key={pillar.id} data-label={pillar.name}>
            <StatusBadge level={value?.level} className="px-2 text-[10px]" />
           </td>
          )
         })}
         <td data-label="Acción">
          <Button
           variant="outline"
           size="sm"
           icon="eye"
           className="whitespace-nowrap px-2.5 py-1 text-[11px]"
           onClick={() => onOpenStudent?.(student)}
           aria-label={`Abrir diagnóstico de ${student.name}`}
          >
           Abrir
          </Button>
         </td>
        </tr>
       ))}
      </tbody>
     </table>
     {filteredRows.length === 0 ? (
      <div className="p-6 text-center text-sm text-[#4A5562]">
       <p>No hay diagnósticos que coincidan con los filtros.</p>
       <Button
        variant="ghost"
        size="sm"
        icon="refresh"
        className="mt-2"
        onClick={() => setFilters({ name: '', date: '', level: '' })}
       >
        Limpiar filtros
       </Button>
      </div>
     ) : null}
    </div>
   </GhBox>

   <Disclosure
    title="Perfil de calidad del grupo"
    subtitle="Promedios de calidad, diseño y sus 6 dimensiones clave"
    icon="gauge"
    badge={`${groupQmood.alertCount} alerta(s)`}
   >
    <div className="grid gap-4 lg:grid-cols-[0.85fr_1.15fr]">
     <div className="space-y-4">
      <IndexGaugeChart
       value={groupQmood.oqi}
       max={OQI_REFERENCE}
       label="Calidad general promedio"
       hint="Combina las 6 dimensiones de calidad del código."
       color="#2952FF"
       compact
      />
      <div className="border-t border-[rgba(18,35,56,0.08)] pt-4">
       <IndexGaugeChart
        value={groupQmood.tdpi}
        max={11}
        label="Índice de diseño promedio"
        hint="Resume 11 indicadores de estructura en escala de 0 a 11."
        color="#0284c7"
        compact
       />
      </div>
     </div>
     <QmoodRadarChart l1={groupQmood.l1} title="Perfil de calidad promedio del grupo" />
    </div>
   </Disclosure>

   <Disclosure
    title="Desempeño por pilar de la POO"
    subtitle="Abstracción, encapsulamiento, herencia y polimorfismo en todo el grupo"
    icon="chart"
    badge={`${rows.length} entrega(s)`}
   >
    <div className="grid gap-4 xl:grid-cols-3">
     <div>
      <h4 className="mb-2 text-xs font-semibold text-[#122338]">Dominio por pilar</h4>
      <ConcentricArcsChart title="" pillars={pillarScores} />
     </div>
     <div>
      <h4 className="mb-2 text-xs font-semibold text-[#122338]">Distribución de niveles</h4>
      <SegmentedBlocksChart title="" distributions={distributions} />
     </div>
     <div>
      <h4 className="mb-2 text-xs font-semibold text-[#122338]">Puntaje normalizado</h4>
      <GridLineBarChart title="" pillars={pillarScores} />
     </div>
    </div>
   </Disclosure>
  </div>
 )
}
