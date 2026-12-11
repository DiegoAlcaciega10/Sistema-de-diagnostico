import { useCallback, useEffect, useState } from 'react'

// Rutas de la aplicación guardadas en el hash de la URL, por ejemplo:
//   #/docente/grupo/12/estudiante/34   #/docente/grupo/12/carga   #/admin/prompts
//   #/admin/supervision/grupo/12/estudiante/34
// Así el botón «Atrás» del navegador vuelve a la pantalla anterior y una recarga conserva el lugar.
const VIEW_BY_SEGMENT = { '': 'landing', login: 'login', docente: 'teacher', admin: 'admin' }
const SEGMENT_BY_VIEW = { landing: '', login: 'login', teacher: 'docente', admin: 'admin' }

function readRoute() {
 const [segment = '', ...rest] = window.location.hash.replace(/^#\/?/, '').split('/')
 const segments = rest.filter(Boolean).map((part) => decodeURIComponent(part))
 return { view: VIEW_BY_SEGMENT[segment] ?? 'landing', tab: segments[0] ?? null, segments }
}

/** Pantalla del espacio de trabajo (grupo, carga o estudiante) a partir de los segmentos de la URL. */
export function parseWorkspaceRoute(segments = []) {
 const index = segments.indexOf('grupo')
 if (index === -1) return { groupId: null, screen: 'overview', studentId: null }
 const groupId = segments[index + 1] ?? null
 const next = segments[index + 2]
 if (next === 'carga') return { groupId, screen: 'upload', studentId: null }
 if (next === 'estudiante') return { groupId, screen: 'student', studentId: segments[index + 3] ?? null }
 return { groupId, screen: 'overview', studentId: null }
}

/** Segmentos de URL para una pantalla del espacio de trabajo. */
export function workspaceSegments({ groupId, screen, studentId }) {
 if (groupId === null || groupId === undefined) return []
 const parts = ['grupo', String(groupId)]
 if (screen === 'upload') parts.push('carga')
 if (screen === 'student' && studentId !== null && studentId !== undefined) parts.push('estudiante', String(studentId))
 return parts
}

export function useHashRoute() {
 const [route, setRoute] = useState(readRoute)

 useEffect(() => {
  const handleChange = () => setRoute(readRoute())
  window.addEventListener('hashchange', handleChange)
  window.addEventListener('popstate', handleChange)
  return () => {
   window.removeEventListener('hashchange', handleChange)
   window.removeEventListener('popstate', handleChange)
  }
 }, [])

 // replace: true cambia la URL sin agregar una entrada al historial (redirecciones).
 const goToPath = useCallback((view, segments = [], { replace = false } = {}) => {
  const segment = SEGMENT_BY_VIEW[view] ?? ''
  const tail = segments.filter((part) => part !== null && part !== undefined && part !== '')
  const hash = segment ? `#/${[segment, ...tail.map((part) => encodeURIComponent(part))].join('/')}` : ''
  const url = `${window.location.pathname}${window.location.search}${hash}`
  if (`${window.location.hash}` === hash) return
  if (replace) window.history.replaceState(null, '', url)
  else window.history.pushState(null, '', url)
  setRoute({ view, tab: tail[0] ?? null, segments: tail })
 }, [])

 const goTo = useCallback((view, tab = null, options = {}) => goToPath(view, tab ? [tab] : [], options), [goToPath])

 return { ...route, goTo, goToPath }
}
