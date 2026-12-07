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
import GhBox from '../ui/GhBox'
import Icon from '../ui/Icon'
import MethodologicalBanner from '../ui/MethodologicalBanner'
import StatusBadge from '../ui/StatusBadge'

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

  const filteredRows = rows.filter(({ student, diagnosis }) => {
    const matchesName = student.name.toLowerCase().includes(filters.name.trim().toLowerCase())
    const matchesDate = !filters.date || diagnosis.analyzedAt === filters.date
    const matchesLevel = !filters.level || diagnosis.overallLevel === filters.level
    return matchesName && matchesDate && matchesLevel
  })

  if (rows.length === 0) {
    return (
      <div className="space-y-4">
        {readOnly ? (
          <MethodologicalBanner tone="readonly" title="Supervisión global en modo de solo lectura">
            Este rol puede consultar los diagnósticos del NRC {group.nrc}, pero no modificar grupos, entregables ni reglas.
          </MethodologicalBanner>
        ) : null}

        <GhBox title="Aún no hay diagnósticos" subtitle={`NRC ${group.nrc} · ${group.subject}`} bodyClassName="p-0">
          <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full border border-slate-200 bg-cyan-50 text-[#1f9eb3]">
              <Icon name="fileText" className="h-5 w-5" />
            </span>
            <h3 className="mt-4 text-sm font-semibold text-[#061822]">Este grupo todavía no tiene entregables analizados</h3>
            <p className="mt-1 max-w-md text-xs leading-relaxed text-[#10303f]/70">
              Cargue archivos <code className="font-mono">.java</code> o proyectos <code className="font-mono">.zip</code>{' '}
              para construir el resumen general del grupo. Los diagnósticos individuales se abrirán desde la tabla,
              en una pantalla aparte.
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
      {readOnly ? (
        <MethodologicalBanner tone="readonly" title="Supervisión global en modo de solo lectura">
          Este rol puede consultar los diagnósticos del NRC {group.nrc}, pero no modificar grupos, entregables ni reglas.
        </MethodologicalBanner>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[0.85fr_1.15fr]">
        <GhBox
          title="Índices QMOOD del grupo"
          subtitle="Promedio OQI y TDPI sobre las entregas analizadas"
          actions={
            <span className="rounded border border-slate-200 bg-white px-2 py-0.5 font-mono text-[10px] font-medium text-[#1f9eb3]">
              {groupQmood.alertCount} alerta(s)
            </span>
          }
          bodyClassName="p-4 space-y-4"
        >
          <IndexGaugeChart
            value={groupQmood.oqi}
            max={OQI_REFERENCE}
            label="OQI Promedio"
            hint="Suma directa de los 6 atributos de calidad L1."
            color="#1f9eb3"
            compact
          />
          <div className="border-t border-slate-200 pt-4">
            <IndexGaugeChart
              value={groupQmood.tdpi}
              max={11}
              label="TDPI Promedio"
              hint="Suma de 11 métricas L3 normalizadas en [0, 11]."
              color="#43d4e8"
              compact
            />
          </div>
        </GhBox>

        <GhBox
          title="Perfil promedio de calidad L1 (Matriz L12)"
          subtitle="Reutilización, Flexibilidad, Comprensibilidad, Funcionalidad, Extensibilidad y Efectividad"
          bodyClassName="p-4"
        >
          <QmoodRadarChart l1={groupQmood.l1} title="Perfil L1 promedio del grupo" />
        </GhBox>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <GhBox title="Dominio por pilar" subtitle="Estimación estructural reciente" bodyClassName="p-4">
          <ConcentricArcsChart title="" pillars={pillarScores} />
        </GhBox>
        <GhBox title="Distribución de niveles" subtitle="Bloques por pilar y nivel" bodyClassName="p-4">
          <SegmentedBlocksChart title="" distributions={distributions} />
        </GhBox>
        <GhBox title="Desempeño estructural" subtitle="Puntaje normalizado por pilar" bodyClassName="p-4">
          <GridLineBarChart title="" pillars={pillarScores} />
        </GhBox>
      </div>

      <GhBox
        title="Estudiantes del grupo"
        subtitle="Seleccione un estudiante para inspeccionar sus métricas QMOOD L3/L1, clases AST y evidencias."
        bodyClassName="p-0"
        footer={<p className="text-[11px] text-[#10303f]/60">{filteredRows.length} de {rows.length} diagnósticos visibles</p>}
      >
        <div className="border-b border-slate-200 bg-white p-4">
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
                <th scope="col">OQI</th>
                <th scope="col">TDPI</th>
                {PILLARS.map((pillar) => (
                  <th key={pillar.id} scope="col">
                    {pillar.name}
                  </th>
                ))}
                <th scope="col">Nivel global</th>
                <th scope="col">Inspección</th>
              </tr>
            </thead>
            <tbody>
              {filteredRows.map(({ student, diagnosis }) => (
                <tr key={student.id}>
                  <th scope="row">
                    <button
                      type="button"
                      onClick={() => onOpenStudent?.(student)}
                      className="block max-w-[180px] truncate text-left text-xs font-semibold text-[#1f9eb3] underline decoration-[#1f9eb3]/30 underline-offset-2 hover:decoration-[#1f9eb3]"
                      title={student.name}
                    >
                      {student.name}
                    </button>
                    <span
                      className="block max-w-[180px] truncate font-mono text-[10px] font-normal text-[#10303f]/60"
                      title={diagnosis.fileName}
                    >
                      {diagnosis.fileName}
                    </span>
                  </th>
                  <td data-label="OQI" className="font-mono text-xs font-semibold text-[#061822]">
                    {(diagnosis.qmood?.oqi ?? 0).toFixed(2)}
                  </td>
                  <td data-label="TDPI" className="font-mono text-xs font-semibold text-[#1f9eb3]">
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
                  <td data-label="Nivel global">
                    <StatusBadge level={diagnosis.overallLevel} className="px-2 text-[10px]" />
                  </td>
                  <td data-label="Inspección">
                    <Button
                      variant="outline"
                      size="sm"
                      icon="eye"
                      className="whitespace-nowrap px-2.5 py-1 text-[11px]"
                      onClick={() => onOpenStudent?.(student)}
                      aria-label={`Abrir diagnóstico de ${student.name}`}
                    >
                      Abrir diagnóstico
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredRows.length === 0 ? (
            <p className="p-6 text-center text-sm text-[#10303f]/70">No hay diagnósticos que coincidan con los filtros.</p>
          ) : null}
        </div>
      </GhBox>
    </div>
  )
}
