import { useState } from 'react'
import Breadcrumbs from '../layout/Breadcrumbs'
import Button from '../ui/Button'
import ConfirmDialog from '../ui/ConfirmDialog'
import Disclosure from '../ui/Disclosure'
import GhBox from '../ui/GhBox'
import MethodologicalBanner from '../ui/MethodologicalBanner'
import GroupCard from './GroupCard'
import GroupSummaryView from './GroupSummaryView'
import SourceFileUploader from './SourceFileUploader'
import StudentDiagnosisDetail from './StudentDiagnosisDetail'

/**
 * Espacio de trabajo jerárquico: Grupos NRC › Resumen del grupo › (Carga | Diagnóstico individual).
 * Cada nivel es una pantalla propia con migas de pan para saber dónde se está y volver con un clic.
 */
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
  const [selectorOpen, setSelectorOpen] = useState(false)
  const [pendingUploads, setPendingUploads] = useState(0)
  const [confirmLeave, setConfirmLeave] = useState(null)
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

  // Si hay archivos sin analizar en la carga, se confirma antes de salir para no perderlos.
  const guardLeave = (action) => {
    if (screen === 'upload' && pendingUploads > 0) {
      setConfirmLeave(() => action)
      return
    }
    action()
  }

  const handleSelectGroup = (id) => {
    onSelectGroup(id)
    onClearStudent()
    setNotice('')
    setSelectorOpen(false)
    changeScreen('overview')
  }

  const handleShowAllGroups = () =>
    guardLeave(() => {
      onClearStudent()
      setNotice('')
      setPendingUploads(0)
      setSelectorOpen(true)
      changeScreen('overview')
    })

  const handleOpenStudent = (student) => {
    onSelectStudent(student)
    setNotice('')
    changeScreen('student')
  }

  const handleOpenUpload = () => {
    onClearStudent()
    setNotice('')
    setPendingUploads(0)
    changeScreen('upload')
  }

  const handleBackToOverview = () =>
    guardLeave(() => {
      onClearStudent()
      setPendingUploads(0)
      changeScreen('overview')
    })

  // Recibe los estudiantes ya guardados por POST /api/grupos/{id}/entregas.
  const handleUploadComplete = (savedStudents, { remaining = 0 } = {}) => {
    const result = onAddUploads?.(savedStudents)
    const analyzed = result?.newStudents?.length ?? savedStudents.length
    setNotice(
      `Se analizaron y guardaron ${analyzed} entregable(s). Ya aparecen en la tabla de estudiantes; abra uno para ver su diagnóstico.`,
    )
    // Si algún archivo falló, se queda en la carga para corregirlo; si no, vuelve al resumen.
    if (remaining === 0) {
      onClearStudent()
      changeScreen('overview')
    }
  }

  const crumbs = () => {
    const items = [{ label: 'Grupos NRC', onClick: handleShowAllGroups }]
    if (!activeGroup) return items
    items.push({ label: `NRC ${activeGroup.nrc} · ${activeGroup.subject}`, onClick: handleBackToOverview })
    if (screen === 'upload') items.push({ label: 'Cargar entregables' })
    if (screen === 'student') items.push({ label: selectedStudent?.name ?? 'Diagnóstico individual' })
    return items
  }

  const groupGrid =
    groups.length === 0 ? (
      <MethodologicalBanner tone="readonly" title="Sin grupos disponibles">
        {readOnly
          ? 'Todavía no hay grupos registrados por los docentes.'
          : 'Cree un grupo NRC con el botón «Nuevo grupo» para empezar a registrar entregables.'}
      </MethodologicalBanner>
    ) : (
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {groups.map((group) => (
          <GroupCard
            key={group.id}
            group={group}
            studentCount={studentsByGroup[group.id]?.length ?? group.studentCount ?? 0}
            teacherName={teacherName(group.teacherId)}
            editable={!readOnly}
            selected={group.id === selectedGroupId}
            onSelect={handleSelectGroup}
            onEdit={onEditGroup}
            onDelete={onDeleteGroup}
          />
        ))}
      </div>
    )

  const leaveDialog = (
    <ConfirmDialog
      isOpen={Boolean(confirmLeave)}
      title="¿Salir sin analizar los archivos?"
      confirmLabel="Salir y descartar"
      cancelLabel="Seguir en la carga"
      onCancel={() => setConfirmLeave(null)}
      onConfirm={() => {
        const action = confirmLeave
        setConfirmLeave(null)
        setPendingUploads(0)
        action?.()
      }}
    >
      Hay {pendingUploads} archivo(s) en la lista que todavía no se analizaron. Si sale ahora, tendrá que
      seleccionarlos de nuevo.
    </ConfirmDialog>
  )

  if (!activeGroup) {
    return (
      <div className="space-y-4">
        <GhBox
          title="Grupos NRC"
          subtitle={readOnly ? 'Elija un grupo para supervisar sus diagnósticos' : 'Elija el grupo que desea consultar o actualizar'}
          actions={
            <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 font-mono text-[10px] text-[#1f9eb3]">
              {groups.length} grupo(s)
            </span>
          }
          bodyClassName="p-4"
        >
          {groupGrid}
        </GhBox>
      </div>
    )
  }

  if (screen === 'upload' && !readOnly) {
    return (
      <div className="space-y-4">
        <Breadcrumbs items={crumbs()} />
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

        {notice ? (
          <MethodologicalBanner tone="interpretation" title="Carga parcial" role="status" onDismiss={() => setNotice('')}>
            {notice}
          </MethodologicalBanner>
        ) : null}

        <SourceFileUploader group={activeGroup} onComplete={handleUploadComplete} onPendingChange={setPendingUploads} />
        {leaveDialog}
      </div>
    )
  }

  if (screen === 'student') {
    return (
      <div className="space-y-3">
        <Breadcrumbs items={crumbs()} />
        {!selectedStudent || !activeDiagnosis ? (
          <MethodologicalBanner tone="institutional" title="Seleccione un estudiante">
            Vuelva al resumen del grupo y elija un estudiante de la tabla para consultar su diagnóstico individual.
            <Button variant="secondary" size="sm" icon="chevronLeft" className="mt-2" onClick={handleBackToOverview}>
              Volver al resumen
            </Button>
          </MethodologicalBanner>
        ) : (
          <StudentDiagnosisDetail
            student={selectedStudent}
            group={activeGroup}
            diagnosis={activeDiagnosis}
            readOnly={readOnly}
            onBack={handleBackToOverview}
          />
        )}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <Breadcrumbs items={crumbs()} />

      <section aria-labelledby="titulo-resumen-general" className="rounded-md border border-slate-200/90 bg-white/[0.92] p-4 backdrop-blur-sm sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[11px] font-light uppercase tracking-[0.18em] text-[#10303f]">
              Grupo activo · NRC {activeGroup.nrc}
            </p>
            <h2 id="titulo-resumen-general" className="mt-1 text-xl font-light uppercase tracking-[0.04em] text-[#061822]">
              {activeGroup.subject}
            </h2>
            <p className="mt-1 text-xs text-[#10303f]/70">
              Período {activeGroup.period} · Docente {teacherName(activeGroup.teacherId)} · {groupStudents.length}{' '}
              estudiante(s) · {diagnosisCount} con diagnóstico
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              icon="folder"
              aria-expanded={selectorOpen}
              aria-controls="selector-grupos"
              onClick={() => setSelectorOpen((value) => !value)}
            >
              {selectorOpen ? 'Ocultar grupos' : 'Cambiar de grupo'}
            </Button>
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
      </section>

      <div id="selector-grupos">
        <Disclosure
          title="Todos los grupos NRC"
          subtitle="Cambie de grupo o administre sus datos"
          icon="folder"
          badge={`${groups.length} grupo(s)`}
          open={selectorOpen}
          onToggle={setSelectorOpen}
        >
          {groupGrid}
        </Disclosure>
      </div>

      {notice ? (
        <MethodologicalBanner tone="interpretation" title="Carga completada" role="status" onDismiss={() => setNotice('')}>
          {notice}
        </MethodologicalBanner>
      ) : null}

      <GroupSummaryView
        group={activeGroup}
        students={students}
        diagnosesByStudent={diagnosesByStudent}
        readOnly={readOnly}
        onOpenStudent={handleOpenStudent}
        onUpload={readOnly ? undefined : handleOpenUpload}
      />
    </div>
  )
}
