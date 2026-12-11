// Cliente HTTP del backend (FastAPI). Si VITE_API_URL está vacío, usa rutas relativas /api
// que Vite redirige a http://localhost:8000 (permite exponer toda la app por un solo túnel).
const API_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')
const LOGIN_PATH = '/api/auth/login'
const LOGOUT_PATH = '/api/auth/logout'
const DEFAULT_TIMEOUT_MS = 15000
// Análisis AST/QMOOD solo. Con SonarCloud, sonar-scanner puede tardar hasta 5 min en el backend.
const ANALYSIS_TIMEOUT_MS = 90000
const SONAR_TIMEOUT_MS = 6 * 60 * 1000
// Claves de localStorage. Se comparten entre pestañas del mismo navegador.
export const SESSION_TOKEN_KEY = 'diagnostico_poo_token'
const SESSION_EXPIRY_KEY = 'diagnostico_poo_expira'

// Se emite cuando el backend rechaza el token (expiró o la cuenta fue desactivada).
export const SESSION_EXPIRED_EVENT = 'diagnostico:sesion-expirada'

export class ApiError extends Error {
 constructor(status, message) {
  super(message)
  this.name = 'ApiError'
  this.status = status
 }
}

// La sesión se guarda en localStorage para que todas las pestañas la compartan hasta que venza o se
// cierre. El vencimiento se guarda en milisegundos desde la época Unix.
export const sessionToken = {
 read: () => window.localStorage.getItem(SESSION_TOKEN_KEY),
 readExpiry: () => {
  const value = Number(window.localStorage.getItem(SESSION_EXPIRY_KEY))
  return Number.isFinite(value) && value > 0 ? value : null
 },
 // El vencimiento se escribe antes que el token: las otras pestañas reaccionan al cambio del token.
 save: (token, expiresAt) => {
  window.localStorage.setItem(SESSION_EXPIRY_KEY, String(expiresAt))
  window.localStorage.setItem(SESSION_TOKEN_KEY, token)
 },
 clear: () => {
  window.localStorage.removeItem(SESSION_TOKEN_KEY)
  window.localStorage.removeItem(SESSION_EXPIRY_KEY)
 },
}

const FIELD_HINTS = {
 nombre: 'nombre',
 correo: 'correo electrónico (formato nombre@dominio.ec)',
 contrasena: 'contraseña (mínimo 10 caracteres)',
 rol: 'rol',
 activo: 'estado',
 nrc: 'NRC (solo letras y números, hasta 10)',
 periodo: 'período (formato 2026-A)',
 asignatura: 'asignatura',
 estudiante: 'nombre del estudiante',
 archivo: 'archivo .java o .zip',
 instrucciones: 'instrucciones (entre 20 y 8000 caracteres)',
 nota: 'nota (hasta 300 caracteres)',
}

// FastAPI responde 422 con una lista de errores por campo; se resume en un mensaje en español.
function validationMessage(detail) {
 const fields = [...new Set(detail.map((item) => item?.loc?.at(-1)).filter((field) => FIELD_HINTS[field]))]
 if (fields.length === 0) return 'Revise los datos ingresados.'
 return `Revise: ${fields.map((field) => FIELD_HINTS[field]).join(', ')}.`
}

function errorMessage(status, data) {
 if (typeof data?.detail === 'string') return data.detail
 if (status === 422 && Array.isArray(data?.detail)) return validationMessage(data.detail)
 return 'No se pudo completar la solicitud. Intente de nuevo.'
}

async function fetchWithTimeout(url, options, timeoutMs) {
 const controller = new AbortController()
 const timer = setTimeout(() => controller.abort(), timeoutMs)
 try {
  return await fetch(url, { ...options, signal: controller.signal })
 } catch (error) {
  if (error?.name === 'AbortError') {
   throw new ApiError(
    0,
    `La solicitud excedió el tiempo máximo de espera (${Math.round(timeoutMs / 1000)} s). ` +
     'Si era una entrega, el servidor pudo terminar de guardarla: recargue el grupo antes de volver a subirla.',
   )
  }
  throw error
 } finally {
  clearTimeout(timer)
 }
}

async function request(path, { method = 'GET', body, timeoutMs = DEFAULT_TIMEOUT_MS } = {}) {
 const headers = {}
 const token = sessionToken.read()
 if (token) headers.Authorization = `Bearer ${token}`
 // Con FormData (archivos) el navegador pone el Content-Type multipart con su delimitador.
 const isForm = body instanceof FormData
 if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json'

 let response
 try {
  response = await fetchWithTimeout(
   `${API_URL}${path}`,
   {
    method,
    headers,
    body: body === undefined || isForm ? body : JSON.stringify(body),
   },
   timeoutMs,
  )
 } catch (error) {
  if (error instanceof ApiError) throw error
  throw new ApiError(0, 'No se pudo conectar con el servidor. Verifique que el backend esté en ejecución.')
 }

 if (response.status === 204) return null
 const data = await response.json().catch(() => null)
 if (!response.ok) {
  if (response.status === 401 && path !== LOGIN_PATH && path !== LOGOUT_PATH) {
   sessionToken.clear()
   window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT))
  }
  throw new ApiError(response.status, errorMessage(response.status, data))
 }
 return data
}

export const authApi = {
 login: (correo, contrasena) => request(LOGIN_PATH, { method: 'POST', body: { correo, contrasena } }),
 currentSession: () => request('/api/auth/sesion'),
 logout: () => request(LOGOUT_PATH, { method: 'POST' }),
 renew: () => request('/api/auth/renovar', { method: 'POST' }),
}

export const usersApi = {
 list: () => request('/api/usuarios'),
 create: (user) => request('/api/usuarios', { method: 'POST', body: user }),
 update: (id, changes) => request(`/api/usuarios/${id}`, { method: 'PATCH', body: changes }),
 remove: (id) => request(`/api/usuarios/${id}`, { method: 'DELETE' }),
}

export const groupsApi = {
 list: () => request('/api/grupos'),
 create: (group) => request('/api/grupos', { method: 'POST', body: group }),
 update: (id, changes) => request(`/api/grupos/${id}`, { method: 'PATCH', body: changes }),
 remove: (id) => request(`/api/grupos/${id}`, { method: 'DELETE' }),
 students: (id) => request(`/api/grupos/${id}/estudiantes`),
 removeStudent: (studentId) => request(`/api/estudiantes/${studentId}`, { method: 'DELETE' }),
}

export const analysisApi = {
 // Analiza la entrega con QMOOD (y SonarCloud si se pide) y la guarda en PostgreSQL para el
 // estudiante (se crea si no existe). Con SonarCloud el análisis puede tardar varios minutos.
 uploadDelivery: (groupId, file, studentName, { includeSonar = false } = {}) => {
  const form = new FormData()
  form.append('archivo', file)
  form.append('estudiante', studentName)
  return request(`/api/grupos/${groupId}/entregas?include_sonar=${includeSonar ? 'true' : 'false'}`, {
   method: 'POST',
   body: form,
   timeoutMs: includeSonar ? SONAR_TIMEOUT_MS : ANALYSIS_TIMEOUT_MS,
  })
 },
 // Código fuente guardado de una entrega, para revisar las evidencias.
 deliveryFiles: (deliveryId) => request(`/api/entregas/${deliveryId}/archivos`),
}

// Prompts de Gemini editables por el administrador. Cada guardado crea una versión nueva y activa.
export const promptsApi = {
 list: () => request('/api/prompts-ia'),
 saveVersion: (clave, instrucciones, nota) =>
  request(`/api/prompts-ia/${encodeURIComponent(clave)}/versiones`, {
   method: 'POST',
   body: { instrucciones, nota: nota || null },
  }),
 // Vuelve a usar el prompt que trae el sistema (la versión del administrador queda en el historial).
 restoreSystem: (clave) => request(`/api/prompts-ia/${encodeURIComponent(clave)}/sistema`, { method: 'POST' }),
 activate: (clave, versionId) =>
  request(`/api/prompts-ia/${encodeURIComponent(clave)}/versiones/${versionId}/activar`, { method: 'POST' }),
}
