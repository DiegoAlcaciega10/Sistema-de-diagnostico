import { useCallback, useEffect, useState } from 'react'

// Rutas de la aplicación guardadas en el hash de la URL (#/docente, #/admin/cuentas).
// Así una recarga o una pestaña nueva abre la misma pantalla en lugar de volver a la portada.
const VIEW_BY_SEGMENT = { '': 'landing', login: 'login', docente: 'teacher', admin: 'admin' }
const SEGMENT_BY_VIEW = { landing: '', login: 'login', teacher: 'docente', admin: 'admin' }

function readRoute() {
  const [segment = '', tab = null] = window.location.hash.replace(/^#\/?/, '').split('/')
  return { view: VIEW_BY_SEGMENT[segment] ?? 'landing', tab: tab || null }
}

export function useHashRoute() {
  const [route, setRoute] = useState(readRoute)

  useEffect(() => {
    const handleChange = () => setRoute(readRoute())
    window.addEventListener('hashchange', handleChange)
    return () => window.removeEventListener('hashchange', handleChange)
  }, [])

  // replace: true cambia la URL sin agregar una entrada al historial (redirecciones).
  const goTo = useCallback((view, tab = null, { replace = false } = {}) => {
    const segment = SEGMENT_BY_VIEW[view] ?? ''
    const hash = segment ? `#/${segment}${tab ? `/${tab}` : ''}` : ''
    const url = `${window.location.pathname}${window.location.search}${hash}`
    if (replace) window.history.replaceState(null, '', url)
    else window.history.pushState(null, '', url)
    setRoute({ view, tab })
  }, [])

  return { ...route, goTo }
}
