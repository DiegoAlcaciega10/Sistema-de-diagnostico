import GhBox from '../ui/GhBox'
import MethodologicalBanner from '../ui/MethodologicalBanner'

export default function AiSuggestionsCard({ suggestions }) {
  const items = suggestions?.items ?? []
  const aiStatus = suggestions?.aiStatus
  const aiError = suggestions?.aiError

  return (
    <GhBox
      title="Sugerencias de mejora"
      subtitle="Recomendaciones prácticas basadas en el código entregado"
      actions={
        <div className="flex items-center gap-1.5">
          {aiStatus === 'ok' ? (
            <span className="rounded-full bg-[#F0F9FF] px-2.5 py-0.5 text-[10px] font-semibold text-[#2952FF]">
              Generado con IA
            </span>
          ) : null}
          <span className="rounded-full bg-[#F0F9FF] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#0A0A0A]">
            {items.length} punto(s)
          </span>
        </div>
      }
      bodyClassName="space-y-3 p-4"
    >
      {aiStatus === 'unavailable' ? (
        <MethodologicalBanner tone="estimation" title="No se pudo obtener respuesta de la IA">
          <p>
            No se logró conectar con Gemini para esta entrega. Se muestran sugerencias base para que puedas continuar sin
            problemas.
          </p>
          {aiError ? <p className="mt-1 font-mono text-[10px] text-amber-900/80">{aiError}</p> : null}
        </MethodologicalBanner>
      ) : null}

      {items.length === 0 ? (
        <p className="rounded-xl border border-slate-200 bg-[#F0F9FF]/50 p-4 text-center text-xs text-[#52525B]">
          No se pudieron generar sugerencias para esta entrega.
        </p>
      ) : (
        <ol className="space-y-2.5">
          {items.map((item, index) => (
            <li
              key={item.id}
              className="rounded-2xl border border-[rgba(10,10,10,0.07)] bg-[#F6F7F9] p-3.5"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-black text-[10px] font-bold text-white">
                  {index + 1}
                </span>
                <span className="rounded-full bg-[#EEF2FF] px-2.5 py-0.5 text-[10px] font-semibold text-[#2952FF]">
                  {item.pillar}
                </span>
                <h4 className="text-xs font-semibold text-[#0A0A0A]">{item.title}</h4>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#52525B]">{item.detail}</p>
              {item.evidenceRef ? (
                <p className="mt-2 font-mono text-[10px] text-[#52525B]">Referencia: {item.evidenceRef}</p>
              ) : null}
            </li>
          ))}
        </ol>
      )}
    </GhBox>
  )
}
