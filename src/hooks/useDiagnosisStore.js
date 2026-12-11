import { useCallback, useEffect, useMemo, useState } from 'react'
import { groupsApi } from '../services/apiClient'
import { toApiGroup, toUiDiagnosis, toUiGroup, toUiStudent } from '../services/groupMapper'

const EMPTY = { userId: null, groups: [], students: [], diagnoses: [], error: '' }

// Grupos con sus estudiantes y el diagnóstico de la entrega más reciente de cada uno.
async function fetchWorkspace() {
 const apiGroups = await groupsApi.list()
 const perGroup = await Promise.all(apiGroups.map((group) => groupsApi.students(group.id)))
 const apiStudents = perGroup.flat()
 return {
  groups: apiGroups.map(toUiGroup),
  students: apiStudents.map(toUiStudent),
  diagnoses: apiStudents.map(toUiDiagnosis).filter(Boolean),
 }
}

/**
 * Datos de trabajo guardados en PostgreSQL: grupos NRC, estudiantes y diagnósticos QMOOD.
 * Se cargan al iniciar sesión, así que se ven igual en cualquier pestaña o tras recargar.
 * Los prompts de IA del administrador se cargan aparte (usePromptsIA).
 */
export function useDiagnosisStore(user) {
 const userId = user?.id ?? null
 const [data, setData] = useState(EMPTY)

 const load = useCallback(
  (forUserId) =>
   fetchWorkspace()
    .then((workspace) => setData({ userId: forUserId, ...workspace, error: '' }))
    .catch((caught) => setData({ ...EMPTY, userId: forUserId, error: caught.message })),
  [],
 )

 // Carga al iniciar sesión o cambiar de cuenta; el estado se actualiza cuando llega la respuesta.
 useEffect(() => {
  if (userId === null) return undefined
  let cancelled = false
  fetchWorkspace()
   .then((workspace) => {
    if (!cancelled) setData({ userId, ...workspace, error: '' })
   })
   .catch((caught) => {
    if (!cancelled) setData({ ...EMPTY, userId, error: caught.message })
   })
  return () => {
   cancelled = true
  }
 }, [userId])

 // Los datos de otra cuenta (o de antes de cerrar sesión) no se muestran.
 const current = data.userId === userId && userId !== null ? data : EMPTY
 const status = userId === null ? 'idle' : data.userId === userId ? (data.error ? 'error' : 'ready') : 'loading'
 const reload = useCallback(() => (userId === null ? Promise.resolve() : load(userId)), [load, userId])

 // Cada operación devuelve { ok, message, value } para que la vista muestre el resultado.
 const run = useCallback(async (action, apply) => {
  try {
   const value = await action()
   setData((previous) => apply(previous, value))
   return { ok: true, message: '', value }
  } catch (caught) {
   return { ok: false, message: caught.message }
  }
 }, [])

 const addGroup = useCallback(
  (form) =>
   run(
    () => groupsApi.create(toApiGroup(form)).then(toUiGroup),
    (previous, group) => ({ ...previous, groups: [...previous.groups, group] }),
   ),
  [run],
 )

 const updateGroup = useCallback(
  (id, form) =>
   run(
    () => groupsApi.update(id, toApiGroup(form)).then(toUiGroup),
    (previous, group) => ({
     ...previous,
     groups: previous.groups.map((item) => (item.id === id ? group : item)),
    }),
   ),
  [run],
 )

 const deleteGroup = useCallback(
  (id) =>
   run(
    () => groupsApi.remove(id),
    (previous) => {
     const removed = new Set(previous.students.filter((s) => s.groupId === id).map((s) => s.id))
     return {
      ...previous,
      groups: previous.groups.filter((group) => group.id !== id),
      students: previous.students.filter((student) => !removed.has(student.id)),
      diagnoses: previous.diagnoses.filter((diagnosis) => !removed.has(diagnosis.studentId)),
     }
    },
   ),
  [run],
 )

 // Elimina un estudiante con sus entregas y diagnósticos (DELETE /api/estudiantes/{id}).
 const removeStudent = useCallback(
  (id) =>
   run(
    () => groupsApi.removeStudent(id),
    (previous) => {
     const students = previous.students.filter((student) => student.id !== id)
     return {
      ...previous,
      groups: previous.groups.map((group) => ({
       ...group,
       studentCount: students.filter((student) => student.groupId === group.id).length,
      })),
      students,
      diagnoses: previous.diagnoses.filter((diagnosis) => diagnosis.studentId !== id),
     }
    },
   ),
  [run],
 )

 // Incorpora los estudiantes devueltos por POST /api/grupos/{id}/entregas (ya guardados en la base).
 const addUploadedDiagnoses = useCallback((apiStudents) => {
  const newStudents = apiStudents.map(toUiStudent)
  const newDiagnoses = apiStudents.map(toUiDiagnosis).filter(Boolean)
  const ids = new Set(newStudents.map((student) => student.id))
  setData((previous) => {
   const students = [...previous.students.filter((s) => !ids.has(s.id)), ...newStudents]
   const groups = previous.groups.map((group) => ({
    ...group,
    studentCount: students.filter((student) => student.groupId === group.id).length,
   }))
   return {
    ...previous,
    groups,
    students,
    diagnoses: [...previous.diagnoses.filter((d) => !ids.has(d.studentId)), ...newDiagnoses],
   }
  })
  return { newStudents, newDiagnoses }
 }, [])

 const studentsByGroup = useMemo(
  () =>
   current.groups.reduce((accumulator, group) => {
    accumulator[group.id] = current.students.filter((student) => student.groupId === group.id)
    return accumulator
   }, {}),
  [current.groups, current.students],
 )

 const diagnosesByStudent = useMemo(
  () =>
   current.diagnoses.reduce((accumulator, diagnosis) => {
    accumulator[diagnosis.studentId] = diagnosis
    return accumulator
   }, {}),
  [current.diagnoses],
 )

 // Docentes de los grupos visibles, para mostrar el responsable de cada grupo.
 const users = useMemo(() => {
  const byId = new Map(current.groups.map((group) => [group.teacherId, { id: group.teacherId, name: group.teacherName }]))
  return [...byId.values()]
 }, [current.groups])

 return {
  status,
  loadError: current.error,
  reload,
  users,
  groups: current.groups,
  addGroup,
  updateGroup,
  deleteGroup,
  students: current.students,
  studentsByGroup,
  diagnoses: current.diagnoses,
  diagnosesByStudent,
  addUploadedDiagnoses,
  removeStudent,
 }
}
