import { lazy, Suspense, useState } from 'react'
import DiagnosisWorkspace from '../components/domain/DiagnosisWorkspace'
import GroupEditor from '../components/domain/GroupEditor'
import WorkspaceStatus from '../components/domain/WorkspaceStatus'
import PageHeader from '../components/layout/PageHeader'
import Button from '../components/ui/Button'

const AstPolyhedron = lazy(() => import('../components/visuals/AstPolyhedron'))

export default function TeacherDashboard({ store, selectedGroupId, onSelectGroup }) {
 const [selectedStudent, setSelectedStudent] = useState(null)
 const [workspaceScreen, setWorkspaceScreen] = useState('overview')
 const [dialog, setDialog] = useState(null)

 // Las operaciones se guardan en el backend; si fallan, el diálogo sigue abierto con el motivo.
 const saveGroup = async (form) => {
  const result = dialog?.group ? await store.updateGroup(dialog.group.id, form) : await store.addGroup(form)
  if (result.ok) {
   if (!dialog?.group) onSelectGroup(result.value.id)
   setDialog(null)
  }
  return result
 }

 const removeGroup = async () => {
  const removedId = dialog?.group?.id
  const result = await store.deleteGroup(removedId)
  if (result.ok) {
   if (removedId === selectedGroupId) {
    onSelectGroup(null)
    setSelectedStudent(null)
   }
   setDialog(null)
  }
  return result
 }

 return (
  <main className={`mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 ${workspaceScreen === 'student' ? 'py-5' : 'py-10'}`}>
   {workspaceScreen === 'overview' ? (
    <PageHeader
     eyebrow="Panel docente"
     title="Diagnóstico de"
     emphasis="grupos y entregas"
     description="Seleccione un grupo NRC, suba las entregas en Java (.java o .zip) y revise el desempeño de cada estudiante."
     leading={
      <Suspense fallback={<div className="h-[68px] w-[68px] bg-[#F0F9FF]" aria-hidden="true" />}>
       <AstPolyhedron size={68} className="border border-[rgba(18,35,56,0.06)]" />
      </Suspense>
     }
     actions={
      <Button icon="plus" onClick={() => setDialog({ mode: 'form', group: null })}>
       Nuevo grupo
      </Button>
     }
    />
   ) : null}

   <div className={workspaceScreen === 'overview' ? 'mt-8' : ''}>
    <WorkspaceStatus status={store.status} error={store.loadError} onRetry={store.reload} />
    <DiagnosisWorkspace
     groups={store.groups}
     students={store.students}
     studentsByGroup={store.studentsByGroup}
     diagnosesByStudent={store.diagnosesByStudent}
     users={store.users}
     selectedGroupId={selectedGroupId}
     onSelectGroup={onSelectGroup}
     selectedStudent={selectedStudent}
     onSelectStudent={setSelectedStudent}
     onClearStudent={() => setSelectedStudent(null)}
     onEditGroup={(group) => setDialog({ mode: 'form', group })}
     onDeleteGroup={(group) => setDialog({ mode: 'delete', group })}
     onAddUploads={(students) => store.addUploadedDiagnoses(students)}
     onScreenChange={setWorkspaceScreen}
    />
   </div>

   <GroupEditor
    key={dialog ? `${dialog.mode}-${dialog.group?.id ?? 'new'}` : 'closed'}
    dialog={dialog?.mode}
    group={dialog?.group}
    onClose={() => setDialog(null)}
    onSave={saveGroup}
    onDelete={removeGroup}
   />
  </main>
 )
}
