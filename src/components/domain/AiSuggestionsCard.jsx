import { useState } from 'react'
import Button from '../ui/Button'
import Disclosure from '../ui/Disclosure'
import GhBox from '../ui/GhBox'
import MethodologicalBanner from '../ui/MethodologicalBanner'

// Texto limpio para pegar en un correo, el aula virtual o un documento.
const toPlainText = (items, heading) =>
 [
  heading,
  '',
  ...items.map((item, index) =>
   [
    `${index + 1}. ${item.pillar ? `${item.pillar}: ` : ''}${item.title}`,
    `   ${item.detail}`,
    item.evidenceRef ? `   Referencia: ${item.evidenceRef}` : null,
   ]
    .filter(Boolean)
    .join('\n'),
  ),
 ].join('\n')

export default function AiSuggestionsCard({ suggestions, heading = 'Sugerencias de mejora' }) {
 const items = suggestions?.items ?? []
 const aiStatus = suggestions?.aiStatus
 const aiError = suggestions?.aiError
 const [copyState, setCopyState] = useState('')

 const copy = async () => {
  try {
   await navigator.clipboard.writeText(toPlainText(items, heading))
   setCopyState('Sugerencias copiadas al portapapeles.')
  } catch {
   setCopyState('No se pudo copiar. Seleccione el texto y cópielo manualmente.')
  }
 }

 return (
  <GhBox
   title="Sugerencias de mejora"
   subtitle="Recomendaciones prácticas basadas en el código entregado"
   actions={
    <div className="flex flex-wrap items-center gap-1.5">
     <span className="rounded-full bg-[#EEF2FF] px-2.5 py-0.5 text-[10px] font-semibold text-[#2952FF]">
      {aiStatus === 'ok' ? 'Generadas con IA' : 'Sugerencias base (sin IA)'}
     </span>
     {items.length > 0 ? (
      <Button variant="outline" size="sm" icon="fileText" onClick={copy}>
       Copiar sugerencias
      </Button>
     ) : null}
    </div>
   }
   bodyClassName="space-y-3 p-4"
  >
   {copyState ? (
    <p role="status" className="text-[11px] text-[#4A5562]">
     {copyState}
    </p>
   ) : null}

   {aiStatus === 'unavailable' ? (
    <MethodologicalBanner tone="estimation" title="La IA no respondió en esta entrega">
     <p>Se muestran sugerencias base calculadas por el sistema. Puede volver a cargar la entrega más tarde.</p>
     {aiError ? (
      <Disclosure title="Detalle técnico" subtitle="Mensaje del servicio de IA, útil para soporte" icon="terminal" className="mt-2">
       <code className="block whitespace-pre-wrap break-all font-mono text-[11px] text-[#4A5562]">{aiError}</code>
      </Disclosure>
     ) : null}
    </MethodologicalBanner>
   ) : null}

   {items.length === 0 ? (
    <p className="rounded-xl border border-slate-200 bg-[#F6F8FF] p-4 text-center text-xs text-[#4A5562]">
     No se pudieron generar sugerencias para esta entrega.
    </p>
   ) : (
    <ol className="space-y-2.5">
     {items.map((item, index) => (
      <li key={item.id ?? index} className="rounded-2xl border border-[rgba(18,35,56,0.07)] bg-[#F6F7F9] p-3.5">
       <div className="flex flex-wrap items-center gap-2">
        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#122338] text-[10px] font-bold text-white">
         {index + 1}
        </span>
        <span className="rounded-full bg-[#EEF2FF] px-2.5 py-0.5 text-[10px] font-semibold text-[#2952FF]">
         {item.pillar}
        </span>
        <h4 className="text-xs font-semibold text-[#122338]">{item.title}</h4>
       </div>
       <p className="mt-2 text-xs leading-relaxed text-[#4A5562]">{item.detail}</p>
       {item.evidenceRef ? (
        <p className="mt-2 font-mono text-[10px] text-[#4A5562]">Referencia: {item.evidenceRef}</p>
       ) : null}
      </li>
     ))}
    </ol>
   )}
  </GhBox>
 )
}
