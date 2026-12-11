import { useCallback, useMemo, useState } from 'react'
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

const average = (values) => (values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null)

/**
 * Espacio de trabajo jerárquico: Grupos NRC › Resumen del grupo › (Carga | Diagnóstico individual).
 * La pantalla, el grupo y el estudiante vienen de la URL (route), así el botón «Atrás» del navegador
 * vuelve a la pantalla anterior y una recarga conserva el lugar.
 */
export default function DiagnosisWorkspace({
 groups,
 students,
 studentsByGroup,
 diagnosesByStudent,
 users,
 readOnly = false,
 route,
 onNavigate,
 onEditGroup,
 onDeleteGroup,
 onDeleteStudent,
 onAddUploads,
}) {
 const screen = route?.screen ?? 'overview'
 const [notice, setNotice] = useState(null)
 const [selectorOpen, setSelectorOpen] = useState(false)
 const [pendingUploads, setPendingUploads] = useState(0)
 const [uploaderKey, setUploaderKey] = useState(0)
 const [uploadGroupId, setUploadGroupId] = useState(null)
 const [confirmLeave, setConfirmLeave] = useState(null)

 // Si la URL no indica un grupo válido se usa el primero de la lista.
 const activeGroup = groups.find((group) => String(group.id) === String(route?.groupId)) ?? groups[0]
 const groupStudents = useMemo(
  () => (activeGroup ? studentsByGroup[activeGroup.id] ?? [] : []),
  [activeGroup, studentsByGroup],
 )
 const selectedStudent =
  screen === 'student' ? groupStudents.find((student) => String(student.id) === String(route?.studentId)) : null
 const activeDiagnosis = selectedStudent ? diagnosesByStudent[selectedStudent.id] : null
 const diagnosisCount = groupStudents.filter((student) => Boolean(diagnosesByStudent[student.id])).length
 const teacherName = (teacherId) => users.find((user) => user.id === teacherId)?.name ?? 'Sin asignar'

 // Promedios del grupo para comparar el diagnóstico individual.
 const groupStats = useMemo(() => {
  const diagnoses = groupStudents.map((student) => diagnosesByStudent[student.id]).filter(Boolean)
  return {
   count: diagnoses.length,
   overallScore: average(diagnoses.map((diagnosis) => diagnosis.overallScore ?? 0)),
   oqi: average(diagnoses.map((diagnosis) => diagnosis.qmood?.oqi ?? 0)),
   tdpi: average(diagnoses.map((diagnosis) => diagnosis.qmood?.tdpi ?? 0)),
  }
 }, [groupStudents, diagnosesByStudent])

 const go = (next, options) => {
  onNavigate?.({ groupId: activeGroup?.id ?? null, ...next }, options)
  window.scrollTo({ top: 0, behavior: 'smooth' })
 }

 const discardUploads = () => {
  setPendingUploads(0)
  setUploadGroupId(null)
  setUploaderKey((value) => value + 1)
 }

 // Recuerda a qué grupo pertenecen los archivos pendientes, por si el usuario cambia de grupo.
 const activeGroupId = activeGroup?.id ?? null
 const handlePendingChange = useCallback(
  (count) => {
   setPendingUploads(count)
   setUploadGroupId((current) => (count > 0 ? current ?? activeGroupId : null))
  },
  [activeGroupId],
 )

 // Si hay archivos sin analizar en la carga, se confirma antes de salir con los botones de la app.
 const guardLeave = (action) => {
  if (screen === 'upload' && pendingUploads > 0) {
   setConfirmLeave(() => action)
   return
  }
  action()
 }

 const handleSelectGroup = (id) => {
  setNotice(null)
  setSelectorOpen(false)
  go({ groupId: id, screen: 'overview' })
 }

 const handleShowAllGroups = () =>
  guardLeave(() => {
   setNotice(null)
   setSelectorOpen(true)
   go({ screen: 'overview' })
  })

 const handleOpenStudent = (student) => {
  setNotice(null)
  go({ screen: 'student', studentId: student.id })
 }

 const handleOpenUpload = () => {
  setNotice(null)
  go({ screen: 'upload' })
 }

 const handleBackToOverview = () => guardLeave(() => go({ screen: 'overview' }))

 // Recibe los estudiantes ya guardados por POST /api/grupos/{id}/entregas.
 const handleUploadComplete = (savedStudents, { remaining = 0 } = {}) => {
  const result = onAddUploads?.(savedStudents)
  const uploadedStudents = result?.newStudents ?? []
  const analyzed = uploadedStudents.length || savedStudents.length

  // Si se subió un único estudiante sin errores, se abre su diagnóstico con la confirmación arriba.
  if (remaining === 0 && uploadedStudents.length === 1) {
   setNotice({ title: 'Entrega guardada', text: 'El análisis terminó y el diagnóstico quedó guardado.' })
   go({ screen: 'student', studentId: uploadedStudents[0].id })
   return
  }

  setNotice({
   title: remaining === 0 ? 'Carga completada' : 'Carga parcial',
   text: `Se analizaron y guardaron ${analyzed} entrega(s). Ya aparecen en la tabla de estudiantes; abra una para ver su diagnóstico.`,
  })
  // Si algún archivo falló, se queda en la carga para corregirlo; si no, vuelve al resumen.
  if (remaining === 0) go({ screen: 'overview' })
 }

 const crumbs = () => {
  const items = [{ label: 'Grupos NRC', onClick: handleShowAllGroups }]
  if (!activeGroup) return items
  items.push({ label: `NRC ${activeGroup.nrc} · ${activeGroup.subject}`, onClick: handleBackToOverview })
  if (screen === 'upload') items.push({ label: 'Cargar entregas' })
  if (screen === 'student') items.push({ label: selectedStudent?.name ?? 'Diagnóstico individual' })
  return items
 }

 const noticeBanner = notice ? (
  <MethodologicalBanner tone="interpretation" title={notice.title} role="status" onDismiss={() => setNotice(null)}>
   {notice.text}
  </MethodologicalBanner>
 ) : null

 const groupGrid =
  groups.length === 0 ? (
   <MethodologicalBanner tone="readonly" title="Sin grupos disponibles">
    {readOnly
     ? 'Todavía no hay grupos registrados por los docentes.'
     : 'Cree un grupo NRC con el botón «Nuevo grupo» para empezar a registrar entregas.'}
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
      selected={group.id === activeGroup?.id}
      onSelect={handleSelectGroup}
      onEdit={onEditGroup}
      onDelete={onDeleteGroup}
     />
    ))}
   </div>
  )

 if (!activeGroup) {
  return (
   <div className="space-y-4">
    <GhBox
     title="Grupos NRC"
     subtitle={readOnly ? 'Elija un grupo para supervisar sus diagnósticos' : 'Elija el grupo que desea consultar o actualizar'}
     actions={
      <span className="rounded-none border border-[rgba(18,35,56,0.08)] bg-white px-2 py-0.5 font-mono text-[10px] text-[#122338]">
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

 let content
 if (screen === 'upload' && !readOnly) {
  content = (
   <>
    <Breadcrumbs items={crumbs()} />
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[rgba(18,35,56,0.08)] pb-4">
     <div>
      <p className="text-[11px] font-light uppercase tracking-[0.18em] text-[#4A5562]">
       Carga de entregas · NRC {activeGroup.nrc}
      </p>
      <h2 className="mt-1 text-xl font-light uppercase tracking-[0.04em] text-[#122338]">Nuevos trabajos Java</h2>
      <p className="mt-1 text-xs text-[#4A5562]">
       {activeGroup.subject} · Período {activeGroup.period}
      </p>
     </div>
     <Button variant="secondary" size="sm" icon="chevronLeft" onClick={handleBackToOverview}>
      Volver al resumen
     </Button>
    </div>
    {noticeBanner}
   </>
  )
 } else if (screen === 'student') {
  content = (
   <>
    <Breadcrumbs items={crumbs()} />
    {noticeBanner}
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
      groupStats={groupStats}
      readOnly={readOnly}
      onBack={handleBackToOverview}
     />
    )}
   </>
  )
 } else {
  content = (
   <>
    <Breadcrumbs items={crumbs()} />

    <section aria-labelledby="titulo-resumen-general" className="rounded-none border border-border bg-white p-4 sm:p-5">
     <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0">
       <p className="text-[11px] font-light uppercase tracking-[0.18em] text-[#4A5562]">
        Grupo activo · NRC {activeGroup.nrc}
       </p>
       <h2 id="titulo-resumen-general" className="mt-1 text-xl font-light uppercase tracking-[0.04em] text-[#122338]">
        {activeGroup.subject}
       </h2>
       <p className="mt-1 text-xs text-[#4A5562]">
        Período {activeGroup.period} · Docente {teacherName(activeGroup.teacherId)} · {groupStudents.length}{' '}
        estudiante(s) · {diagnosisCount} con diagnóstico
       </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
       {readOnly ? null : (
        <Button variant="ghost" size="sm" icon="edit" onClick={() => onEditGroup?.(activeGroup)}>
         Editar grupo
        </Button>
       )}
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
        <span className="inline-flex items-center rounded-none border border-white/20 bg-[#F0F9FF] px-2.5 py-1 text-[11px] font-semibold text-[#4A5562]">
         Supervisión en solo lectura
        </span>
       ) : (
        <Button icon="upload" onClick={handleOpenUpload}>
         Cargar entregas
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

    {noticeBanner}

    <GroupSummaryView
     group={activeGroup}
     students={students}
     diagnosesByStudent={diagnosesByStudent}
     readOnly={readOnly}
     onOpenStudent={handleOpenStudent}
     onDeleteStudent={readOnly ? undefined : onDeleteStudent}
     onUpload={readOnly ? undefined : handleOpenUpload}
    />
   </>
  )
 }

 const onUploadScreen = screen === 'upload' && !readOnly
 // El cargador se mantiene montado mientras tenga archivos pendientes: si el usuario sale con «Atrás»
 // del navegador, no pierde la lista y puede volver a ella desde el aviso.
 const uploadGroup = (pendingUploads > 0 && groups.find((group) => group.id === uploadGroupId)) || activeGroup
 const uploaderVisible = onUploadScreen && uploadGroup.id === activeGroup.id
 const keepUploader = !readOnly && (onUploadScreen || pendingUploads > 0)

 return (
  <div className="space-y-4">
   {content}
   {!uploaderVisible && pendingUploads > 0 ? (
    <MethodologicalBanner tone="estimation" title="Tiene archivos sin analizar" role="status">
     Hay {pendingUploads} archivo(s) del NRC {uploadGroup.nrc} en la carga que todavía no se analizaron.
     <span className="mt-2 flex flex-wrap gap-2">
      <Button size="sm" icon="upload" onClick={() => go({ groupId: uploadGroup.id, screen: 'upload' })}>
       Volver a la carga
      </Button>
      <Button variant="ghost" size="sm" onClick={discardUploads}>
       Descartar archivos
      </Button>
     </span>
    </MethodologicalBanner>
   ) : null}
   {keepUploader ? (
    <div hidden={!uploaderVisible}>
     <SourceFileUploader
      key={uploaderKey}
      group={uploadGroup}
      existingStudents={studentsByGroup[uploadGroup.id] ?? []}
      onComplete={handleUploadComplete}
      onPendingChange={handlePendingChange}
     />
    </div>
   ) : null}
   <ConfirmDialog
    isOpen={Boolean(confirmLeave)}
    title="¿Salir sin analizar los archivos?"
    confirmLabel="Salir y descartar"
    cancelLabel="Seguir en la carga"
    onCancel={() => setConfirmLeave(null)}
    onConfirm={() => {
     const action = confirmLeave
     setConfirmLeave(null)
     discardUploads()
     action?.()
    }}
   >
    Hay {pendingUploads} archivo(s) en la lista que todavía no se analizaron. Si sale ahora, tendrá que
    seleccionarlos de nuevo.
   </ConfirmDialog>
  </div>
 )
}
