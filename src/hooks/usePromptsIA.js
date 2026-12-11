import { useCallback, useEffect, useState } from 'react'
import { promptsApi } from '../services/apiClient'

// Prompts de Gemini guardados en PostgreSQL (tabla prompt_ia), para el panel del administrador.
// Cada operación devuelve { ok, message } para que la vista muestre el resultado.
export function usePromptsIA() {
 const [prompts, setPrompts] = useState([])
 const [status, setStatus] = useState('loading')
 const [loadError, setLoadError] = useState('')

 const reload = useCallback(() => {
  setStatus('loading')
  return promptsApi
   .list()
   .then((data) => {
    setPrompts(data)
    setLoadError('')
    setStatus('ready')
   })
   .catch((caught) => {
    setLoadError(caught.message)
    setStatus('error')
   })
 }, [])

 // Carga inicial: el estado se actualiza cuando llega la respuesta, no dentro del efecto.
 useEffect(() => {
  let cancelled = false
  promptsApi
   .list()
   .then((data) => {
    if (cancelled) return
    setPrompts(data)
    setStatus('ready')
   })
   .catch((caught) => {
    if (cancelled) return
    setLoadError(caught.message)
    setStatus('error')
   })
  return () => {
   cancelled = true
  }
 }, [])

 // Reemplaza un prompt con la versión que devolvió el backend.
 const replace = (updated) => setPrompts((current) => current.map((item) => (item.clave === updated.clave ? updated : item)))

 const saveVersion = async (clave, instrucciones, nota) => {
  try {
   replace(await promptsApi.saveVersion(clave, instrucciones, nota))
   return { ok: true, message: 'Se guardó una versión nueva. Se usará desde el próximo análisis.' }
  } catch (caught) {
   return { ok: false, message: caught.message }
  }
 }

 const activate = async (clave, versionId) => {
  try {
   replace(await promptsApi.activate(clave, versionId))
   return { ok: true, message: 'La versión elegida quedó activa para los próximos análisis.' }
  } catch (caught) {
   return { ok: false, message: caught.message }
  }
 }

 const applySystemText = async (clave) => {
  try {
   replace(await promptsApi.restoreSystem(clave))
   return { ok: true, message: 'Se activó el prompt del sistema. Su versión anterior quedó en el historial.' }
  } catch (caught) {
   return { ok: false, message: caught.message }
  }
 }

 return { prompts, status, loadError, reload, saveVersion, activate, applySystemText }
}
