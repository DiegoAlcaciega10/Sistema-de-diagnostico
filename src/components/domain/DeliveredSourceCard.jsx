import { useEffect, useState } from 'react'
import { analysisApi } from '../../services/apiClient'
import CodeLineViewer from '../ui/CodeLineViewer'
import GhBox from '../ui/GhBox'

/**
 * Código fuente real de la entrega, guardado en la base de datos junto con el análisis.
 * Resalta las líneas donde el analizador encontró instanceof para que el docente las revise.
 */
export default function DeliveredSourceCard({ deliveryId, classes = [] }) {
  const [state, setState] = useState({ deliveryId: null, files: [], error: '' })
  const [chosenPath, setChosenPath] = useState(null)

  useEffect(() => {
    if (!deliveryId) return undefined
    let cancelled = false
    analysisApi
      .deliveryFiles(deliveryId)
      .then((files) => {
        if (!cancelled) setState({ deliveryId, files, error: '' })
      })
      .catch((caught) => {
        if (!cancelled) setState({ deliveryId, files: [], error: caught.message })
      })
    return () => {
      cancelled = true
    }
  }, [deliveryId])

  if (!deliveryId) return null
  const loaded = state.deliveryId === deliveryId
  const file = state.files.find((item) => item.ruta === chosenPath) ?? state.files[0]
  const highlightLines = file
    ? classes.filter((cls) => cls.filePath === file.ruta).flatMap((cls) => cls.instanceofLines ?? [])
    : []

  return (
    <GhBox
      title="Código entregado"
      subtitle={loaded ? `${state.files.length} archivo(s) .java guardados con el análisis` : 'Cargando código…'}
      actions={
        state.files.length > 1 ? (
          <select
            value={file?.ruta ?? ''}
            onChange={(event) => setChosenPath(event.target.value)}
            aria-label="Archivo a mostrar"
            className="max-w-64 rounded-md border border-slate-300 bg-white px-2 py-1 font-mono text-[11px] text-slate-700"
          >
            {state.files.map((item) => (
              <option key={item.ruta} value={item.ruta}>
                {item.ruta}
              </option>
            ))}
          </select>
        ) : null
      }
      bodyClassName="p-4"
    >
      {state.error && loaded ? (
        <p role="alert" className="text-xs text-rose-700">
          {state.error}
        </p>
      ) : null}
      {file ? (
        <CodeLineViewer
          title="Visor de código · entrega del estudiante"
          fileName={file.ruta}
          code={file.contenido}
          highlightLines={highlightLines}
        />
      ) : null}
    </GhBox>
  )
}
