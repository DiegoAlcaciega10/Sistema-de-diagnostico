import { useEffect, useRef, useState } from 'react'
import { PIPELINE_STEPS } from '../../data/mockData'
import { useSourceFileValidator } from '../../hooks/useSourceFileValidator'
import { analysisApi } from '../../services/apiClient'
import ChevronPipeline from '../charts/ChevronPipeline'
import Button from '../ui/Button'
import GhBox from '../ui/GhBox'
import Icon from '../ui/Icon'
import MethodologicalBanner from '../ui/MethodologicalBanner'

const formatSize = (bytes) => `${(bytes / 1024).toFixed(1)} KB`

export default function SourceFileUploader({ group, onComplete, onPendingChange }) {
 const inputRef = useRef(null)
 const [dragging, setDragging] = useState(false)
 const [analyzing, setAnalyzing] = useState(false)
 const [activeStep, setActiveStep] = useState(-1)
 const [progress, setProgress] = useState(0)
 const [completed, setCompleted] = useState(false)
 const [apiError, setApiError] = useState('')
 // SonarCloud es opcional: complementa QMOOD, pero el escáner puede tardar varios minutos.
 const [includeSonar, setIncludeSonar] = useState(true)
 const validator = useSourceFileValidator()
 const pendingCount = validator.entries.length

 // El contenedor usa este número para confirmar antes de salir con archivos sin analizar.
 useEffect(() => {
  onPendingChange?.(pendingCount)
 }, [pendingCount, onPendingChange])

 useEffect(() => {
  if (!analyzing) return undefined
  const timer = setInterval(() => {
   setActiveStep((current) => Math.min(current + 1, PIPELINE_STEPS.length - 1))
   setProgress((current) => Math.min(90, Math.max(current, 15) + 2))
  }, 1800)
  return () => clearInterval(timer)
 }, [analyzing])

 const handleDrop = (event) => {
  event.preventDefault()
  setDragging(false)
  validator.addFiles(event.dataTransfer.files)
 }

 // Cada archivo se analiza y se guarda en el backend. Si uno falla (formato, tamaño, sin conexión),
 // los demás continúan y el que falló queda en la lista con su motivo para corregirlo.
 const handleAnalyze = async () => {
  if (!validator.isReady || analyzing) return
  setApiError('')
  setCompleted(false)
  setAnalyzing(true)
  setActiveStep(0)
  setProgress(5)

  const entries = validator.entries
  const saved = []
  const failures = []
  for (let idx = 0; idx < entries.length; idx += 1) {
   const entry = entries[idx]
   setActiveStep(Math.min(idx + 1, PIPELINE_STEPS.length - 1))
   try {
    saved.push(
     await analysisApi.uploadDelivery(group.id, entry.file, entry.studentName.trim(), { includeSonar }),
    )
    validator.removeEntry(entry.id)
   } catch (error) {
    const message = error?.message ?? 'No se pudo analizar el archivo.'
    failures.push(message.includes(entry.file.name) ? message : `${entry.file.name}: ${message}`)
   }
   setProgress((current) => Math.max(current, Math.round(((idx + 1) / entries.length) * 100)))
  }

  setAnalyzing(false)
  setActiveStep(failures.length === 0 ? PIPELINE_STEPS.length - 1 : -1)
  setCompleted(failures.length === 0)
  if (failures.length > 0) setApiError(failures.join('\n'))
  if (saved.length > 0) onComplete(saved, { remaining: failures.length })
 }

 return (
  <GhBox
   title="Carga de trabajos Java"
   subtitle={`Grupo NRC ${group.nrc} · ${group.subject}`}
   actions={
    <span className="rounded-none border border-[rgba(18,35,56,0.08)] bg-white px-2 py-0.5 font-mono text-[10px] text-[#122338]">
     {validator.entries.length} archivo(s)
    </span>
   }
   bodyClassName="p-4"
  >
   <p className="text-xs text-[#52525B]">
    Sube archivos <code className="rounded bg-sky-50 px-1.5 py-0.5 font-mono text-[#2952FF]">.java</code> (máx. 1 MB) o{' '}
    <code className="rounded bg-sky-50 px-1.5 py-0.5 font-mono text-[#2952FF]">.zip</code> (máx. 10 MB).
   </p>

   <div
    onDragEnter={(event) => {
     event.preventDefault()
     setDragging(true)
    }}
    onDragOver={(event) => event.preventDefault()}
    onDragLeave={() => setDragging(false)}
    onDrop={handleDrop}
    className={`mt-4 rounded-2xl border-2 border-dashed px-5 py-8 text-center transition-colors ${
     dragging
      ? 'border-[#2952FF] bg-sky-100/80'
      : 'border-sky-300/90 bg-sky-50/70 hover:border-[#2952FF]/60 hover:bg-sky-50'
    }`}
   >
    <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-sky-200 bg-white text-[#2952FF] shadow-xs">
     <Icon name="upload" className="h-5 w-5" />
    </span>
    <p className="mt-3 text-sm font-semibold text-[#0A0A0A]">Arrastra aquí los archivos</p>
    <p className="mt-1 text-xs text-[#52525B]">Puedes cargar varios archivos a la vez</p>
    <input
     ref={inputRef}
     type="file"
     multiple
     accept=".java,.zip"
     aria-label="Seleccionar archivos Java .java o proyectos .zip"
     className="hidden"
     onChange={(event) => {
      validator.addFiles(event.target.files)
      event.target.value = ''
     }}
    />
    <Button
     variant="outline"
     size="sm"
     icon="archive"
     className="mt-4 border-sky-200 bg-white text-[#2952FF] hover:border-[#2952FF] hover:bg-sky-50"
     onClick={() => inputRef.current?.click()}
    >
     Seleccionar archivos
    </Button>
   </div>

   {validator.errors.length > 0 ? (
    <div className="mt-4 rounded-none border border-[rgba(216,122,74,0.35)] bg-[#F0F9FF] p-3" role="alert">
     <div className="flex items-center justify-between gap-2">
      <p className="flex items-center gap-2 text-xs font-bold text-[#D87A4A]">
       <Icon name="circleAlert" className="h-4 w-4" />
       Archivos rechazados
      </p>
      <button
       type="button"
       onClick={validator.clearErrors}
       className="text-[11px] font-bold text-[#D87A4A] underline underline-offset-2"
      >
       Limpiar avisos
      </button>
     </div>
     <ul className="mt-2 space-y-1 text-[11px] text-[#D87A4A]">
      {validator.errors.map((error) => (
       <li key={error}>· {error}</li>
      ))}
     </ul>
     <p className="mt-2 text-[10px] text-[#D87A4A]">
      Extensiones rechazadas con frecuencia: <code className="font-mono">.py</code>,{' '}
      <code className="font-mono">.cs</code>, <code className="font-mono">.txt</code>.
     </p>
    </div>
   ) : null}

   {validator.entries.length > 0 ? (
    <h4 className="mt-5 text-xs font-semibold uppercase tracking-[0.12em] text-[#4A5562]">
     2 · Indique el estudiante de cada archivo
    </h4>
   ) : null}
   {validator.entries.length > 0 ? (
    <ul className="mt-2 space-y-2">
     {validator.entries.map((entry) => (
      <li key={entry.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-[rgba(18,35,56,0.08)] bg-white p-3">
       <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-50 text-[#2952FF]">
        <Icon name={entry.file.name.toLowerCase().endsWith('.zip') ? 'archive' : 'java'} className="h-4 w-4" />
       </span>
       <div className="min-w-0 flex-1">
        <p className="truncate font-mono text-[11px] font-semibold text-ink">{entry.file.name}</p>
        <p className="text-[10px] text-[#52525B]">{formatSize(entry.file.size)}</p>
       </div>
       <label className="flex items-center gap-2 text-[11px] text-[#52525B]">
        Estudiante
        <input
         type="text"
         value={entry.studentName}
         onChange={(event) => validator.updateStudentName(entry.id, event.target.value)}
         placeholder="Nombre completo"
         aria-label={`Nombre del estudiante para ${entry.file.name}`}
         className="w-44 rounded-lg border border-sky-200 bg-sky-50/40 px-2.5 py-1.5 text-xs text-[#0A0A0A] focus:border-[#2952FF] focus:bg-white focus:outline-none"
        />
       </label>
       <button
        type="button"
        onClick={() => validator.removeEntry(entry.id)}
        aria-label={`Quitar ${entry.file.name}`}
        className="btn-tactile rounded-lg p-1.5 text-[#52525B] hover:bg-rose-50 hover:text-rose-600"
       >
        <Icon name="close" className="h-4 w-4" />
       </button>
      </li>
     ))}
    </ul>
   ) : null}

   <div className="mt-6 border-t border-border pt-5">
    <h4 className="mb-3 text-xs font-semibold uppercase tracking-[0.12em] text-[#4A5562]">
     {validator.entries.length > 0 ? '3' : '2'} · Analice y revise el progreso
    </h4>
    <ChevronPipeline
     steps={PIPELINE_STEPS}
     activeIndex={activeStep}
     completed={completed}
     title="Progreso del análisis"
    />
    {analyzing ? (
     <div className="mt-3">
      <MethodologicalBanner
       tone="interpretation"
       title={includeSonar ? 'Analizando el código y revisando calidad con SonarCloud' : 'Analizando el código'}
       role="status"
       aria-live="polite"
      >
       {includeSonar
        ? 'Se está revisando la estructura del proyecto y luego ejecutando SonarCloud. Esto puede tardar unos minutos; no cierres esta pantalla.'
        : 'Se está revisando la estructura del proyecto. Suele tardar unos segundos por entrega.'}
      </MethodologicalBanner>
     </div>
    ) : null}
    {apiError ? (
     <div
      className="mt-3 whitespace-pre-line rounded-none border border-[rgba(216,122,74,0.35)] bg-[#F0F9FF] px-3 py-2 text-xs text-[#D87A4A]"
      role="alert"
     >
      {apiError}
     </div>
    ) : null}
    <div className="mt-4 flex flex-wrap items-center gap-4">
     <progress
      className="progress-editorial min-w-48 flex-1"
      value={progress}
      max="100"
      aria-label="Progreso del análisis de entregables"
     />
     <span className="font-mono text-xs font-bold text-[#122338]">{progress}%</span>
     <label className="flex items-start gap-2 text-xs text-[#4A5562]">
      <input
       type="checkbox"
       checked={includeSonar}
       onChange={(event) => setIncludeSonar(event.target.checked)}
       disabled={analyzing}
       aria-describedby="ayuda-sonar"
       className="mt-0.5 h-4 w-4 accent-[#3B6682]"
      />
      <span>
       Incluir SonarCloud
       <span id="ayuda-sonar" className="block text-[10px] text-[#4A5562]">
        Más hallazgos de calidad, pero tarda más.
       </span>
      </span>
     </label>
     <Button icon="sparkles" onClick={handleAnalyze} disabled={!validator.isReady || analyzing}>
      {analyzing ? (includeSonar ? 'Analizando con SonarCloud…' : 'Analizando…') : 'Analizar entregables'}
     </Button>
    </div>
    {!validator.isReady && validator.entries.length > 0 ? (
     <p className="mt-2 text-[11px] text-[#4A5562]">Asigne el nombre del estudiante a cada archivo para continuar.</p>
    ) : null}
   </div>
  </GhBox>
 )
}
