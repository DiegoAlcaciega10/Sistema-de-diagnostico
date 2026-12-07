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

export default function SourceFileUploader({ group, onComplete }) {
  const inputRef = useRef(null)
  const [dragging, setDragging] = useState(false)
  const [analyzing, setAnalyzing] = useState(false)
  const [activeStep, setActiveStep] = useState(-1)
  const [progress, setProgress] = useState(0)
  const [completed, setCompleted] = useState(false)
  const [apiError, setApiError] = useState('')
  const validator = useSourceFileValidator()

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

  const handleAnalyze = async () => {
    if (!validator.isReady || analyzing) return
    setApiError('')
    setCompleted(false)
    setAnalyzing(true)
    setActiveStep(0)
    setProgress(15)

    try {
      const results = []
      const total = validator.entries.length
      for (let idx = 0; idx < total; idx += 1) {
        const entry = validator.entries[idx]
        const report = await analysisApi.analyzeFile(entry.file)
        results.push({
          studentName: entry.studentName,
          fileName: entry.file.name,
          report,
        })
        setProgress((current) => Math.max(current, Math.round(((idx + 1) / total) * 100)))
      }

      setActiveStep(PIPELINE_STEPS.length - 1)
      setCompleted(true)
      onComplete(results)
      validator.reset()
    } catch (error) {
      setApiError(error?.message ?? 'No se pudo analizar el archivo en el backend.')
      setProgress(0)
      setActiveStep(-1)
    } finally {
      setAnalyzing(false)
    }
  }

  return (
    <GhBox
      title="Carga de trabajos Java"
      subtitle={`Grupo NRC ${group.nrc} · ${group.subject}`}
      actions={
        <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 font-mono text-[10px] text-[#1f9eb3]">
          {validator.entries.length} archivo(s)
        </span>
      }
      bodyClassName="p-4"
    >
      <MethodologicalBanner tone="readonly" title="Alcance de la carga">
        Se aceptan archivos <code className="font-mono">.java</code> y proyectos <code className="font-mono">.zip</code>.
        El analizador <code className="font-mono">tree-sitter-java</code> ignora <code className="font-mono">/target</code>,{' '}
        <code className="font-mono">/build</code>, <code className="font-mono">/bin</code>,{' '}
        <code className="font-mono">.git</code> y pruebas <code className="font-mono">*Test.java</code>. Además se
        consulta SonarQube Cloud para complementar el diagnóstico con hallazgos de calidad. Los resultados se calculan
        en tiempo real sin guardarse en base de datos por ahora.
      </MethodologicalBanner>

      <div
        onDragEnter={(event) => {
          event.preventDefault()
          setDragging(true)
        }}
        onDragOver={(event) => event.preventDefault()}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={`mt-4 rounded-md border-2 border-dashed px-5 py-8 text-center transition-colors ${
          dragging ? 'border-[#1f9eb3] bg-cyan-50/70' : 'border-slate-300 bg-slate-50/60 hover:border-[#1f9eb3]/60'
        }`}
      >
        <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-md border border-slate-200 bg-white text-[#1f9eb3]">
          <Icon name="upload" className="h-5 w-5" />
        </span>
        <p className="mt-3 text-sm font-semibold text-[#061822]">Arrastre aquí los entregables</p>
        <p className="mt-1 text-xs text-[#10303f]/60">Carga múltiple · .java o .zip · sin enlaces externos</p>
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
        <Button variant="secondary" size="sm" icon="archive" className="mt-4" onClick={() => inputRef.current?.click()}>
          Seleccionar archivos
        </Button>
      </div>

      {validator.errors.length > 0 ? (
        <div className="mt-4 rounded-md border border-rose-200 bg-rose-50 p-3" role="alert">
          <div className="flex items-center justify-between gap-2">
            <p className="flex items-center gap-2 text-xs font-bold text-rose-800">
              <Icon name="circleAlert" className="h-4 w-4" />
              Archivos rechazados
            </p>
            <button
              type="button"
              onClick={validator.clearErrors}
              className="text-[11px] font-bold text-rose-800 underline underline-offset-2"
            >
              Limpiar avisos
            </button>
          </div>
          <ul className="mt-2 space-y-1 text-[11px] text-rose-800">
            {validator.errors.map((error) => (
              <li key={error}>· {error}</li>
            ))}
          </ul>
          <p className="mt-2 text-[10px] text-rose-700">
            Extensiones rechazadas con frecuencia: <code className="font-mono">.py</code>,{' '}
            <code className="font-mono">.cs</code>, <code className="font-mono">.txt</code>.
          </p>
        </div>
      ) : null}

      {validator.entries.length > 0 ? (
        <ul className="mt-4 space-y-2">
          {validator.entries.map((entry) => (
            <li key={entry.id} className="flex flex-wrap items-center gap-3 rounded-md border border-slate-200 bg-white/[0.92] p-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-md bg-cyan-50 text-[#1f9eb3]">
                <Icon name={entry.file.name.toLowerCase().endsWith('.zip') ? 'archive' : 'java'} className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-mono text-[11px] font-semibold text-ink">{entry.file.name}</p>
                <p className="text-[10px] text-[#10303f]/60">{formatSize(entry.file.size)}</p>
              </div>
              <label className="flex items-center gap-2 text-[11px] text-[#10303f]/60">
                Estudiante
                <input
                  type="text"
                  value={entry.studentName}
                  onChange={(event) => validator.updateStudentName(entry.id, event.target.value)}
                  placeholder="Nombre completo"
                  aria-label={`Nombre del estudiante para ${entry.file.name}`}
                  className="w-44 rounded-md border border-slate-200 px-2.5 py-1.5 text-xs text-[#061822] focus:border-[#1f9eb3] focus:outline-none focus:ring-2 focus:ring-[#1f9eb3]/15"
                />
              </label>
              <button
                type="button"
                onClick={() => validator.removeEntry(entry.id)}
                aria-label={`Quitar ${entry.file.name}`}
                className="rounded-md p-1.5 text-[#10303f]/60 hover:bg-rose-50 hover:text-rose-700"
              >
                <Icon name="close" className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      <div className="mt-6 border-t border-slate-200/80 pt-5">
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
              title="Analizando estructura del código y calidad con SonarCloud"
            >
              Se está ejecutando el análisis estructural AST/QMOOD y la inspección de calidad en
              SonarCloud. Este proceso puede tomar entre 15 y 25 segundos por entrega.
            </MethodologicalBanner>
          </div>
        ) : null}
        {apiError ? (
          <div className="mt-3 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800" role="alert">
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
          <span className="font-mono text-xs font-bold text-[#1f9eb3]">{progress}%</span>
          <Button icon="sparkles" onClick={handleAnalyze} disabled={!validator.isReady || analyzing}>
            {analyzing ? 'Analizando AST + SonarCloud…' : 'Analizar entregables'}
          </Button>
        </div>
        {!validator.isReady && validator.entries.length > 0 ? (
          <p className="mt-2 text-[11px] text-[#10303f]/60">Asigne el nombre del estudiante a cada archivo para continuar.</p>
        ) : null}
      </div>
    </GhBox>
  )
}
