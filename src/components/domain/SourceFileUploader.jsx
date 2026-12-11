import { useEffect, useId, useRef, useState } from 'react'
import { useSourceFileValidator } from '../../hooks/useSourceFileValidator'
import { analysisApi } from '../../services/apiClient'
import Button from '../ui/Button'
import GhBox from '../ui/GhBox'
import Icon from '../ui/Icon'
import MethodologicalBanner from '../ui/MethodologicalBanner'

const formatSize = (bytes) => `${(bytes / 1024).toFixed(1)} KB`

// El backend reconoce al estudiante por su nombre sin distinguir mayúsculas ni espacios repetidos.
const sameName = (value) => value.trim().replace(/\s+/g, ' ').toLowerCase()
// Para detectar nombres parecidos (tildes o mayúsculas distintas) y avisar antes de crear un duplicado.
const looseName = (value) =>
 sameName(value)
  .normalize('NFD')
  .replace(/[̀-ͯ]/g, '')

const stepTitle = 'text-xs font-semibold uppercase tracking-[0.12em] text-[#4A5562]'

function StudentMatchHint({ name, existingStudents, onUse }) {
 if (!name.trim()) return null
 const exact = existingStudents.find((student) => sameName(student.name) === sameName(name))
 if (exact) {
  return (
   <p className="text-[11px] text-[#2F7A1F]">
    <Icon name="check" className="mr-1 inline h-3.5 w-3.5" />
    Se agregará a «{exact.name}», que ya está en este grupo.
   </p>
  )
 }
 const similar = existingStudents.find((student) => looseName(student.name) === looseName(name))
 if (similar) {
  return (
   <p className="text-[11px] text-[#B45309]">
    ¿Se refiere a «{similar.name}»? Si lo deja así se creará otro estudiante.{' '}
    <button type="button" onClick={() => onUse(similar.name)} className="font-semibold underline underline-offset-2">
     Usar «{similar.name}»
    </button>
   </p>
  )
 }
 return <p className="text-[11px] text-[#4A5562]">Estudiante nuevo en este grupo.</p>
}

export default function SourceFileUploader({ group, existingStudents = [], onComplete, onPendingChange }) {
 const inputRef = useRef(null)
 const datalistId = useId()
 const [dragging, setDragging] = useState(false)
 const [analyzing, setAnalyzing] = useState(false)
 // Progreso real: qué archivo se está analizando y el resultado de cada uno.
 const [current, setCurrent] = useState(null)
 const [results, setResults] = useState([])
 // SonarCloud es opcional: complementa QMOOD, pero el escáner puede tardar varios minutos.
 const [includeSonar, setIncludeSonar] = useState(true)
 const validator = useSourceFileValidator()
 const pendingCount = validator.entries.length

 // El contenedor usa este número para avisar antes de salir con archivos sin analizar.
 useEffect(() => {
  onPendingChange?.(pendingCount)
 }, [pendingCount, onPendingChange])

 const handleDrop = (event) => {
  event.preventDefault()
  setDragging(false)
  validator.addFiles(event.dataTransfer.files)
 }

 // Cada archivo se analiza y se guarda en el backend. Si uno falla (formato, tamaño, sin conexión),
 // los demás continúan y el que falló queda en la lista con su motivo para corregirlo.
 const handleAnalyze = async () => {
  if (!validator.isReady || analyzing) return
  setResults([])
  setAnalyzing(true)

  const entries = validator.entries
  const saved = []
  const outcome = []
  let failures = 0
  for (let idx = 0; idx < entries.length; idx += 1) {
   const entry = entries[idx]
   setCurrent({ index: idx + 1, total: entries.length, fileName: entry.file.name })
   try {
    saved.push(await analysisApi.uploadDelivery(group.id, entry.file, entry.studentName.trim(), { includeSonar }))
    validator.removeEntry(entry.id)
    outcome.push({ id: entry.id, fileName: entry.file.name, student: entry.studentName.trim(), ok: true })
   } catch (error) {
    failures += 1
    outcome.push({
     id: entry.id,
     fileName: entry.file.name,
     student: entry.studentName.trim(),
     ok: false,
     message: error?.message ?? 'No se pudo analizar el archivo.',
    })
   }
   setResults([...outcome])
  }

  setCurrent(null)
  setAnalyzing(false)
  if (saved.length > 0) onComplete(saved, { remaining: failures })
 }

 const done = results.length
 const total = current?.total ?? results.length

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
   <h4 className={stepTitle}>1 · Seleccione los archivos</h4>
   <p className="mt-1 text-xs text-[#4A5562]">
    Suba archivos <code className="rounded bg-[#EEF2FF] px-1.5 py-0.5 font-mono text-[#2952FF]">.java</code> (máx. 1 MB) o
    proyectos <code className="rounded bg-[#EEF2FF] px-1.5 py-0.5 font-mono text-[#2952FF]">.zip</code> (máx. 10 MB). El
    código no se ejecuta: solo se analiza su estructura.
   </p>

   <div
    onDragEnter={(event) => {
     event.preventDefault()
     setDragging(true)
    }}
    onDragOver={(event) => event.preventDefault()}
    onDragLeave={() => setDragging(false)}
    onDrop={handleDrop}
    className={`mt-3 rounded-2xl border-2 border-dashed px-5 py-8 text-center transition-colors ${
     dragging ? 'border-[#2952FF] bg-[#EEF2FF]' : 'border-[#2952FF]/30 bg-[#F6F8FF] hover:border-[#2952FF]/60'
    }`}
   >
    <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-[#2952FF]/20 bg-white text-[#2952FF] shadow-xs">
     <Icon name="upload" className="h-5 w-5" />
    </span>
    <p className="mt-3 text-sm font-semibold text-[#122338]">Arrastre aquí los archivos</p>
    <p className="mt-1 text-xs text-[#4A5562]">Puede cargar varios archivos a la vez</p>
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
    <Button variant="outline" size="sm" icon="archive" className="mt-4" onClick={() => inputRef.current?.click()}>
     Seleccionar archivos
    </Button>
   </div>

   {validator.errors.length > 0 ? (
    <div className="mt-4 rounded-xl border border-[#BB1B38]/25 bg-[#FDECEF] p-3" role="alert">
     <div className="flex items-center justify-between gap-2">
      <p className="flex items-center gap-2 text-xs font-bold text-[#BB1B38]">
       <Icon name="circleAlert" className="h-4 w-4" />
       Archivos rechazados
      </p>
      <button
       type="button"
       onClick={validator.clearErrors}
       className="text-[11px] font-bold text-[#BB1B38] underline underline-offset-2"
      >
       Limpiar avisos
      </button>
     </div>
     <ul className="mt-2 space-y-1 text-[11px] text-[#BB1B38]">
      {validator.errors.map((error) => (
       <li key={error}>· {error}</li>
      ))}
     </ul>
    </div>
   ) : null}

   {validator.entries.length > 0 ? (
    <>
     <h4 className={`mt-5 ${stepTitle}`}>2 · Indique el estudiante de cada archivo</h4>
     <p className="mt-1 text-[11px] text-[#4A5562]">
      Al escribir se sugieren los estudiantes que ya están en el grupo, para no crear duplicados.
     </p>
     <datalist id={datalistId}>
      {existingStudents.map((student) => (
       <option key={student.id} value={student.name} />
      ))}
     </datalist>
     <ul className="mt-2 space-y-2">
      {validator.entries.map((entry) => (
       <li key={entry.id} className="rounded-xl border border-[rgba(18,35,56,0.08)] bg-white p-3">
        <div className="flex flex-wrap items-center gap-3">
         <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EEF2FF] text-[#2952FF]">
          <Icon name={entry.file.name.toLowerCase().endsWith('.zip') ? 'archive' : 'java'} className="h-4 w-4" />
         </span>
         <div className="min-w-0 flex-1">
          <p className="truncate font-mono text-[11px] font-semibold text-[#122338]">{entry.file.name}</p>
          <p className="text-[10px] text-[#4A5562]">{formatSize(entry.file.size)}</p>
         </div>
         <label className="flex items-center gap-2 text-[11px] text-[#4A5562]">
          Estudiante
          <input
           type="text"
           list={datalistId}
           value={entry.studentName}
           onChange={(event) => validator.updateStudentName(entry.id, event.target.value)}
           placeholder="Nombre completo"
           aria-label={`Nombre del estudiante para ${entry.file.name}`}
           disabled={analyzing}
           className="w-52 rounded-lg border border-[#2952FF]/20 bg-[#F6F8FF] px-2.5 py-1.5 text-xs text-[#122338] focus:border-[#2952FF] focus:bg-white focus:outline-none"
          />
         </label>
         <button
          type="button"
          onClick={() => validator.removeEntry(entry.id)}
          aria-label={`Quitar ${entry.file.name}`}
          disabled={analyzing}
          className="btn-tactile rounded-lg p-1.5 text-[#4A5562] hover:bg-[#FDECEF] hover:text-[#BB1B38]"
         >
          <Icon name="close" className="h-4 w-4" />
         </button>
        </div>
        <div className="mt-1.5 pl-11">
         <StudentMatchHint
          name={entry.studentName}
          existingStudents={existingStudents}
          onUse={(name) => validator.updateStudentName(entry.id, name)}
         />
        </div>
       </li>
      ))}
     </ul>
    </>
   ) : null}

   <div className="mt-6 border-t border-border pt-5">
    <h4 className={`mb-3 ${stepTitle}`}>{validator.entries.length > 0 || results.length > 0 ? '3' : '2'} · Analice las entregas</h4>

    <div className="flex flex-wrap items-center gap-4">
     <label className="flex items-start gap-2 text-xs text-[#4A5562]">
      <input
       type="checkbox"
       checked={includeSonar}
       onChange={(event) => setIncludeSonar(event.target.checked)}
       disabled={analyzing}
       aria-describedby="ayuda-sonar"
       className="mt-0.5 h-4 w-4 accent-[#2952FF]"
      />
      <span>
       Incluir SonarCloud
       <span id="ayuda-sonar" className="block text-[10px] text-[#4A5562]">
        Más hallazgos de calidad, pero puede tardar varios minutos por entrega.
       </span>
      </span>
     </label>
     <Button icon="sparkles" onClick={handleAnalyze} disabled={!validator.isReady || analyzing}>
      {analyzing ? 'Analizando…' : 'Analizar entregas'}
     </Button>
    </div>
    {!validator.isReady && validator.entries.length > 0 ? (
     <p className="mt-2 text-[11px] text-[#4A5562]">Escriba el nombre del estudiante en cada archivo para continuar.</p>
    ) : null}

    {analyzing && current ? (
     <div className="mt-4 space-y-2" role="status" aria-live="polite">
      <p className="text-xs font-semibold text-[#122338]">
       Analizando {current.index} de {current.total} · <span className="font-mono">{current.fileName}</span>
      </p>
      <progress className="progress-editorial w-full" value={done} max={total} aria-label="Entregas analizadas" />
      <MethodologicalBanner tone="interpretation" title={includeSonar ? 'Análisis con SonarCloud en curso' : 'Análisis en curso'}>
       {includeSonar
        ? 'Cada entrega se revisa por estructura y luego con SonarCloud; puede tardar unos minutos. No cierre esta pantalla.'
        : 'Cada entrega suele tardar unos segundos. No cierre esta pantalla.'}
      </MethodologicalBanner>
     </div>
    ) : null}

    {results.length > 0 ? (
     <ul className="mt-4 space-y-1.5" aria-label="Resultado de cada archivo">
      {results.map((result) => (
       <li
        key={result.id}
        className={`flex flex-wrap items-start gap-2 rounded-xl border px-3 py-2 text-xs ${
         result.ok ? 'border-[#2F7A1F]/25 bg-[#EDF7EA] text-[#2F7A1F]' : 'border-[#BB1B38]/25 bg-[#FDECEF] text-[#BB1B38]'
        }`}
       >
        <Icon name={result.ok ? 'circleCheck' : 'circleAlert'} className="mt-0.5 h-4 w-4 shrink-0" />
        <span className="min-w-0">
         <span className="font-mono font-semibold">{result.fileName}</span> · {result.student}
         <span className="block">
          {result.ok ? 'Guardado.' : `No se pudo analizar: ${result.message} Corrija el archivo y vuelva a intentarlo.`}
         </span>
        </span>
       </li>
      ))}
     </ul>
    ) : null}
   </div>
  </GhBox>
 )
}
