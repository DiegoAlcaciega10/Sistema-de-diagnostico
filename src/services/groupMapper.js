import { mapReportToDiagnosis } from './qmoodMapper'

// Conversión entre el formato de la API (español) y el de la interfaz (inglés del prototipo).
export const toUiGroup = (apiGroup) => ({
  id: apiGroup.id,
  nrc: apiGroup.nrc,
  subject: apiGroup.asignatura,
  period: apiGroup.periodo,
  teacherId: apiGroup.docente_id,
  teacherName: apiGroup.docente_nombre,
  studentCount: apiGroup.total_estudiantes,
})

export const toApiGroup = (form) => ({
  nrc: form.nrc.trim(),
  asignatura: form.subject.trim(),
  periodo: form.period.trim(),
})

export const toUiStudent = (apiStudent) => ({
  id: apiStudent.id,
  name: apiStudent.nombre,
  email: apiStudent.correo,
  groupId: apiStudent.grupo_id,
})

/** Diagnóstico del análisis más reciente del estudiante, o null si todavía no tiene entregas. */
export const toUiDiagnosis = (apiStudent) => {
  const latest = apiStudent.ultimo_analisis
  if (!latest) return null
  const diagnosis = mapReportToDiagnosis({
    studentId: apiStudent.id,
    fileName: latest.nombre_archivo,
    report: latest.reporte,
  })
  return {
    ...diagnosis,
    id: `dia-${latest.id}`,
    analysisId: latest.id,
    deliveryId: latest.entrega_id,
    analyzedAt: latest.analizado_en.slice(0, 10),
  }
}
