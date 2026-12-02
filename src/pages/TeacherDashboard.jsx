import { useState } from 'react'
import DiagnosisWorkspace from '../components/domain/DiagnosisWorkspace'
import GroupEditor from '../components/domain/GroupEditor'
import WorkspaceStatus from '../components/domain/WorkspaceStatus'
import PageHeader from '../components/layout/PageHeader'
import Button from '../components/ui/Button'

export default function TeacherDashboard({ store, selectedGroupId, onSelectGroup }) {
  const [selectedStudent, setSelectedStudent] = useState(null)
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
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Espacio del docente"
        title="De la entrega de código a la"
        emphasis="evidencia"
        description="Gestione grupos NRC, cargue entregables Java (.java / .zip) y explore métricas QMOOD, diagnósticos por pilar, sugerencias opcionales y pensamiento computacional."
        actions={
          <Button icon="plus" onClick={() => setDialog({ mode: 'form', group: null })}>
            Nuevo grupo
          </Button>
        }
      />

      <div className="mt-6">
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
