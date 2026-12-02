import Button from '../ui/Button'
import MethodologicalBanner from '../ui/MethodologicalBanner'

/** Aviso mientras se cargan los grupos desde el backend o si la carga falló. */
export default function WorkspaceStatus({ status, error, onRetry }) {
  if (status === 'loading') {
    return <p className="py-6 text-center text-sm text-slate-500">Cargando grupos y diagnósticos…</p>
  }
  if (status !== 'error') return null
  return (
    <MethodologicalBanner tone="readonly" title="No se pudieron cargar los grupos">
      <span className="block">{error}</span>
      <Button variant="secondary" size="sm" className="mt-2" onClick={onRetry}>
        Reintentar
      </Button>
    </MethodologicalBanner>
  )
}
