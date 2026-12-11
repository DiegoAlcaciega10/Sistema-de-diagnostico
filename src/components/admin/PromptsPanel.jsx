import { useId, useState } from 'react'
import Button from '../ui/Button'
import ConfirmDialog from '../ui/ConfirmDialog'
import Disclosure from '../ui/Disclosure'
import GhBox from '../ui/GhBox'
import MethodologicalBanner from '../ui/MethodologicalBanner'

const MIN_CHARS = 20
const MAX_CHARS = 8000

const inputClass =
 'w-full rounded-none border border-[rgba(18,35,56,0.12)] bg-white px-3 py-2 text-sm text-[#122338] focus:border-[#122338] focus:outline-none focus:ring-2 focus:ring-[#122338]/10 disabled:bg-[#E9F0F5] disabled:text-[#4A5562]'

const noticeStyles = {
 success: 'border-[#2F7A1F]/25 bg-[#EDF7EA] text-[#2F7A1F]',
 error: 'border-[rgba(187,27,56,0.25)] bg-[#FDECEF] text-[#BB1B38]',
}

const formatDate = (value) => {
 const date = new Date(value)
 return Number.isNaN(date.getTime())
  ? '—'
  : date.toLocaleString('es-EC', { dateStyle: 'medium', timeStyle: 'short' })
}

function VersionHistory({ prompt, onCopy, onActivate, busy }) {
 const [confirming, setConfirming] = useState(null)
 return (
  <>
   <ol className="space-y-2">
    {prompt.versiones.map((version) => (
     <li key={version.id} className="border border-[rgba(18,35,56,0.08)] bg-white p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
       <p className="text-xs text-[#122338]">
        <span className="font-mono font-semibold">v{version.version}</span>
        <span className="text-[#4A5562]">
         {' '}
         · {formatDate(version.creado_en)} · {version.creado_por ?? 'Sistema'}
        </span>
        {version.activo ? (
         <span className="ml-2 rounded-full bg-[#2952FF]/10 px-2 py-0.5 text-[10px] font-semibold text-[#2952FF]">
          Activa
         </span>
        ) : null}
       </p>
       <div className="flex flex-wrap gap-1.5">
        <Button variant="ghost" size="sm" icon="edit" onClick={() => onCopy(version.instrucciones)}>
         Copiar al editor
        </Button>
        {version.activo ? null : (
         <Button variant="outline" size="sm" icon="refresh" disabled={busy} onClick={() => setConfirming(version)}>
          Usar esta versión
         </Button>
        )}
       </div>
      </div>
      {version.nota ? <p className="mt-1 text-xs italic text-[#4A5562]">{version.nota}</p> : null}
      <p className="mt-2 line-clamp-3 whitespace-pre-line font-mono text-[11px] leading-relaxed text-[#4A5562]">
       {version.instrucciones}
      </p>
     </li>
    ))}
   </ol>
   <ConfirmDialog
    isOpen={Boolean(confirming)}
    title={`¿Usar la versión v${confirming?.version ?? ''}?`}
    confirmLabel="Usar esta versión"
    tone="primary"
    onCancel={() => setConfirming(null)}
    onConfirm={() => {
     const version = confirming
     setConfirming(null)
     onActivate(version.id)
    }}
   >
    Los próximos análisis usarán estas instrucciones. Los análisis ya guardados no cambian.
   </ConfirmDialog>
  </>
 )
}

function PromptEditor({ prompt, onSave, onActivate, onUseSystem }) {
 const activeText = prompt.activa?.instrucciones ?? ''
 const activeId = prompt.activa?.id ?? null
 const [draft, setDraft] = useState(activeText)
 const [syncedId, setSyncedId] = useState(activeId)
 const [note, setNote] = useState('')
 const [busy, setBusy] = useState(false)
 const [notice, setNotice] = useState(null)
 const textareaId = useId()
 const noteId = useId()
 const helpId = useId()

 // Si cambia la versión activa (guardado o restauración), el editor muestra su texto.
 if (activeId !== syncedId) {
  setSyncedId(activeId)
  setDraft(activeText)
 }

 const trimmed = draft.trim()
 const changed = trimmed !== activeText.trim()
 const validLength = trimmed.length >= MIN_CHARS && trimmed.length <= MAX_CHARS
 const preview = `${trimmed}\n\n${prompt.formato_respuesta}\n\n${prompt.encabezado_datos}\n{ …datos de la entrega que arma el sistema… }`

 const run = async (action) => {
  setBusy(true)
  setNotice(null)
  const result = await action()
  setBusy(false)
  setNotice({ tone: result.ok ? 'success' : 'error', message: result.message })
  return result
 }

 const handleSave = async () => {
  const result = await run(() => onSave(prompt.clave, trimmed, note.trim()))
  if (result.ok) setNote('')
 }

 return (
  <GhBox
   title={prompt.nombre}
   subtitle={prompt.descripcion}
   actions={
    prompt.activa ? (
     <span className="rounded-none border border-[#122338]/20 bg-[#E9F0F5] px-2 py-1 font-mono text-xs font-semibold text-[#122338]">
      Activa: v{prompt.activa.version}
     </span>
    ) : null
   }
   bodyClassName="space-y-4 p-4"
  >
   <div className="flex flex-wrap items-center justify-between gap-2">
    {prompt.activa ? (
     <p className="text-xs text-[#4A5562]">
      Versión activa del {formatDate(prompt.activa.creado_en)} · {prompt.activa.creado_por ?? 'Sistema'}
     </p>
    ) : null}
    {prompt.usa_texto_sistema ? (
     <span className="rounded-full bg-[#EEF2FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#2952FF]">
      Usa el prompt del sistema
     </span>
    ) : (
     <Button
      variant="outline"
      size="sm"
      icon="refresh"
      disabled={busy}
      onClick={() => run(() => onUseSystem(prompt.clave))}
     >
      Usar prompt del sistema
     </Button>
    )}
   </div>

   <div>
    <label htmlFor={textareaId} className="text-xs font-semibold text-[#4A5562]">
     Instrucciones para la IA
    </label>
    <textarea
     id={textareaId}
     value={draft}
     onChange={(event) => setDraft(event.target.value)}
     rows={12}
     maxLength={MAX_CHARS}
     aria-describedby={helpId}
     className={`${inputClass} mt-1.5 font-mono text-[12px] leading-relaxed`}
     disabled={busy}
    />
    <p id={helpId} className="mt-1 flex flex-wrap justify-between gap-2 text-[11px] text-[#4A5562]">
     <span>Escriba el rol, el tono y las reglas. No hace falta pedir el formato JSON: lo agrega el sistema.</span>
     <span className={validLength ? '' : 'font-semibold text-[#BB1B38]'}>
      {trimmed.length} / {MAX_CHARS} (mínimo {MIN_CHARS})
     </span>
    </p>
   </div>

   <div>
    <label htmlFor={noteId} className="text-xs font-semibold text-[#4A5562]">
     Nota del cambio (opcional)
    </label>
    <input
     id={noteId}
     type="text"
     value={note}
     onChange={(event) => setNote(event.target.value)}
     maxLength={300}
     placeholder="Ej.: lenguaje más sencillo para primer nivel"
     className={`${inputClass} mt-1.5`}
     disabled={busy}
    />
   </div>

   <div className="flex flex-wrap items-center gap-2">
    <Button icon="check" onClick={handleSave} disabled={busy || !changed || !validLength}>
     {busy ? 'Guardando…' : 'Guardar como nueva versión'}
    </Button>
    <Button variant="ghost" icon="close" onClick={() => setDraft(activeText)} disabled={busy || !changed}>
     Descartar cambios
    </Button>
    {changed ? <span className="text-[11px] text-[#4A5562]">Hay cambios sin guardar.</span> : null}
   </div>

   {notice ? (
    <p role="status" className={`rounded-none border p-3 text-xs ${noticeStyles[notice.tone]}`}>
     {notice.message}
    </p>
   ) : null}

   <Disclosure title="Vista previa del texto enviado" subtitle="Cómo se arma el prompt que recibe Gemini" icon="eye">
    <pre className="max-h-96 overflow-auto whitespace-pre-wrap rounded-none border border-[rgba(18,35,56,0.08)] bg-white p-3 font-mono text-[11px] leading-relaxed text-[#4A5562]">
     {preview}
    </pre>
   </Disclosure>

   <Disclosure
    title="Historial de versiones"
    subtitle="Copie una versión anterior al editor o vuelva a usarla"
    icon="clock"
    badge={prompt.versiones.length}
   >
    <VersionHistory
     prompt={prompt}
     busy={busy}
     onCopy={(text) => {
      setDraft(text)
      setNotice(null)
     }}
     onActivate={(versionId) => run(() => onActivate(prompt.clave, versionId))}
    />
   </Disclosure>
  </GhBox>
 )
}

export default function PromptsPanel({ prompts, status, loadError, onReload, onSave, onActivate, onUseSystem }) {
 return (
  <div className="space-y-4">
   <MethodologicalBanner tone="interpretation" title="Prompts que usa la IA (Gemini)">
    Lo que escriba aquí se envía a Gemini en cada análisis nuevo. El sistema agrega siempre el formato de respuesta y
    los datos de la entrega. Si no edita un prompt, se usa el del sistema; si lo edita, se conserva su versión, y con
    «Usar prompt del sistema» puede volver al del sistema cuando quiera. Cada análisis guarda el texto exacto enviado.
   </MethodologicalBanner>

   {status === 'loading' ? <p className="py-6 text-center text-sm text-[#4A5562]">Cargando prompts…</p> : null}
   {status === 'error' ? (
    <MethodologicalBanner tone="readonly" title="No se pudieron cargar los prompts">
     <span className="block">{loadError}</span>
     <Button variant="secondary" size="sm" className="mt-2" onClick={onReload}>
      Reintentar
     </Button>
    </MethodologicalBanner>
   ) : null}

   {status === 'ready' ? (
    <div className="grid gap-4 xl:grid-cols-2">
     {prompts.map((prompt) => (
      <PromptEditor
       key={prompt.clave}
       prompt={prompt}
       onSave={onSave}
       onActivate={onActivate}
       onUseSystem={onUseSystem}
      />
     ))}
    </div>
   ) : null}
  </div>
 )
}
