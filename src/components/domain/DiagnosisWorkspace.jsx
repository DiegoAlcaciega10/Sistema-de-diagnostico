import { useState } from 'react'
import Button from '../ui/Button'
import GhBox from '../ui/GhBox'
import MethodologicalBanner from '../ui/MethodologicalBanner'
import GroupCard from './GroupCard'
import GroupSummaryView from './GroupSummaryView'
import SourceFileUploader from './SourceFileUploader'
import StudentDiagnosisDetail from './StudentDiagnosisDetail'

export default function DiagnosisWorkspace({
  groups,
  students,
  studentsByGroup,
  diagnosesByStudent,
  users,
  readOnly = false,
  selectedGroupId,
  onSelectGroup,
  selectedStudent,
  onSelectStudent,
  onClearStudent,
  onEditGroup,
  onDeleteGroup,
  onAddUploads,
  onScreenChange,
}) {
  const [screen, setScreen] = useState('overview')
  const [notice, setNotice] = useState('')
  const activeGroup = groups.find((group) => group.id === selectedGroupId)
  const activeDiagnosis = selectedStudent ? diagnosesByStudent[selectedStudent.id] : null
  const groupStudents = activeGroup ? studentsByGroup[activeGroup.id] ?? [] : []
  const diagnosisCount = groupStudents.filter((student) => Boolean(diagnosesByStudent[student.id])).length
  const teacherName = (teacherId) => users.find((user) => user.id === teacherId)?.name ?? 'Sin asignar'

  const changeScreen = (nextScreen) => {
    setScreen(nextScreen)
    onScreenChange?.(nextScreen)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleSelectGroup = (id) => {
    onSelectGroup(id)
    onClearStudent()
    setNotice('')
    changeScreen('overview')
  }

  const handleOpenStudent = (student) => {
    onSelectStudent(student)
    setNotice('')
    changeScreen('student')
  }

  const handleOpenUpload = () => {
    onClearStudent()
    setNotice('')
    changeScreen('upload')
  }

  const handleBackToOverview = () => {
    onClearStudent()
    setNotice('')
    changeScreen('overview')
  }

  const handleUploadComplete = (entries) => {
    const result = onAddUploads?.(entries, activeGroup.id)
    const analyzed = result?.newStudents?.length ?? entries.length
    onClearStudent()
    setNotice(
      `Se analizaron ${analyzed} entregable(s). El resumen general ya incluye los nuevos resultados; abra un estudiante para consultar su diagnóstico individual.`,
    )
    changeScreen('overview')
  }

  const groupSelector = (
    <GhBox
      title="Grupos NRC"
      subtitle={readOnly ? 'Listado para supervisión' : 'Elija el grupo que desea consultar o actualizar'}
      actions={
        <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 font-mono text-[10px] text-[#1f9eb3]">
          {groups.length} grupo(s)
        </span>
      }
      bodyClassName="p-4"
    >
      {groups.length === 0 ? (
        <MethodologicalBanner tone="readonly" title="Sin grupos disponibles">
          Cree un grupo NRC para comenzar a registrar entregables.
        </MethodologicalBanner>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {groups.map((group) => (
            <GroupCard
              key={group.id}
              group={group}
              studentCount={studentsByGroup[group.id]?.length ?? 0}
              teacherName={teacherName(group.teacherId)}
              editable={!readOnly}
              selected={group.id === selectedGroupId}
              onSelect={handleSelectGroup}
              onEdit={onEditGroup}
              onDelete={onDeleteGroup}
            />
          ))}
        </div>
      )}
    </GhBox>
  )

  if (!activeGroup) {
    return (
      <div className="space-y-5">
        {groupSelector}
        <MethodologicalBanner tone="institutional" title="Seleccione un grupo para continuar">
          El resumen general, la carga de entregables y los diagnósticos individuales se abren como pantallas
          independientes dentro del NRC elegido.
        </MethodologicalBanner>
      </div>
    )
  }

  if (screen === 'upload' && !readOnly) {
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <p className="text-[11px] font-light uppercase tracking-[0.18em] text-[#10303f]">
              Carga de entregables · NRC {activeGroup.nrc}
            </p>
            <h2 className="mt-1 text-xl font-light uppercase tracking-[0.04em] text-[#061822]">Nuevos trabajos Java</h2>
            <p className="mt-1 text-xs text-[#10303f]/70">
              {activeGroup.subject} · Período {activeGroup.period}
            </p>
          </div>
          <Button variant="secondary" size="sm" icon="chevronLeft" onClick={handleBackToOverview}>
            Volver al resumen
          </Button>
        </div>

        <SourceFileUploader group={activeGroup} onComplete={handleUploadComplete} />
      </div>
    )
  }

  if (screen === 'student') {
    if (!selectedStudent || !activeDiagnosis) {
      return (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
            <div>
              <p className="text-[11px] font-light uppercase tracking-[0.18em] text-[#10303f]">
                Diagnóstico individual · NRC {activeGroup.nrc}
              </p>
              <h2 className="mt-1 text-xl font-light uppercase tracking-[0.04em] text-[#061822]">Sin diagnóstico seleccionado</h2>
            </div>
            <Button variant="secondary" size="sm" icon="chevronLeft" onClick={handleBackToOverview}>
              Volver al resumen
            </Button>
          </div>
          <MethodologicalBanner tone="institutional" title="Seleccione un estudiante">
            Abra el resumen general del grupo y elija un estudiante para consultar su diagnóstico individual.
          </MethodologicalBanner>
        </div>
      )
    }

    return (
      <StudentDiagnosisDetail
        student={selectedStudent}
        group={activeGroup}
        diagnosis={activeDiagnosis}
        readOnly={readOnly}
        onBack={handleBackToOverview}
      />
    )
  }

  return (
    <div className="space-y-6">
      <section aria-labelledby="titulo-grupos">
        <h2 id="titulo-grupos" className="sr-only">
          Grupos NRC
        </h2>
        <p className="mb-2 text-[11px] font-light uppercase tracking-[0.18em] text-[#10303f]">
          Contexto académico
        </p>
        {groupSelector}
      </section>

      <section aria-labelledby="titulo-resumen-general" className="space-y-4">
        <div className="rounded-md border border-slate-200/90 bg-white/[0.92] p-4 backdrop-blur-sm sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[11px] font-light uppercase tracking-[0.18em] text-[#10303f]">
                Resumen general · NRC {activeGroup.nrc}
              </p>
              <h2 id="titulo-resumen-general" className="mt-1 text-xl font-light uppercase tracking-[0.04em] text-[#061822]">
                {activeGroup.subject}
              </h2>
              <p className="mt-1 text-xs text-[#10303f]/70">
                Período {activeGroup.period} · {groupStudents.length} estudiante(s) · {diagnosisCount} con
                diagnóstico
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {readOnly ? (
                <span className="inline-flex items-center rounded-full border border-[#1f9eb3]/30 bg-cyan-50/60 px-2.5 py-1 text-[11px] font-semibold text-[#10303f]">
                  Supervisión en solo lectura
                </span>
              ) : (
                <Button icon="upload" onClick={handleOpenUpload}>
                  Cargar entregables
                </Button>
              )}
            </div>
          </div>
        </div>

        {notice ? (
          <div role="status" aria-live="polite">
            <MethodologicalBanner tone="interpretation" title="Carga completada">
              {notice}
            </MethodologicalBanner>
          </div>
        ) : null}

        <GroupSummaryView
          group={activeGroup}
          students={students}
          diagnosesByStudent={diagnosesByStudent}
          readOnly={readOnly}
          onOpenStudent={handleOpenStudent}
          onUpload={readOnly ? undefined : handleOpenUpload}
        />
      </section>
    </div>
  )
}
