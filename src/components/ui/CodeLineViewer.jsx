import Icon from './Icon'

const evidencePattern =
 /(private|protected|@Override|instanceof|extends|implements|interface|static|abstract|class\s+\w+|public\s+[\w<>,\s]+\s+\w+\()/

const formatAstNode = (node) => {
 if (typeof node === 'string') return node
 if (node && typeof node === 'object') {
  const label = node.label ?? 'ast_node'
  const detail = node.type ?? ''
  return detail ? `${label}: ${detail}` : label
 }
 return String(node ?? '')
}

const astTokens = (astNodes = []) =>
 astNodes
  .map((node) => {
   const text = formatAstNode(node)
   return text.split(':').slice(1).join(':').trim() || text
  })
  .filter((token) => token.length > 2)

export default function CodeLineViewer({
 title = 'Visor de código Java',
 fileName,
 code = '',
 astNodes = [],
 highlightLines = [],
 lineTags = {},
 startLine = 1,
 showAstFooter = true,
 showLineNumbers = true,
 bodyMaxHeightClass = '',
}) {
 const lines = code.replace(/\n$/, '').split('\n')
 const explicit = new Set(highlightLines)
 const tokens = astTokens(astNodes)

 const isEvidenceLine = (line, lineNumber) =>
  explicit.has(lineNumber) || evidencePattern.test(line) || tokens.some((token) => line.includes(token))

 return (
  <div className="overflow-hidden rounded-none bg-[#122338] text-[#F0F9FF]">
   <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-3">
    <p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.1em] text-[#A9C1D6]">
     <Icon name="code" className="h-4 w-4" />
     {title}
    </p>
    {fileName ? <code className="font-mono text-[11px] text-[#E8A27A]">{fileName}</code> : null}
   </div>

   <div className={`overflow-x-auto py-2 ${bodyMaxHeightClass}`}>
    <table className="w-full border-collapse font-mono text-[11px] leading-relaxed">
     <caption className="sr-only">Evidencia de código Java con líneas detectadas por el análisis AST</caption>
     <tbody>
      {lines.map((line, index) => {
       const lineNumber = startLine + index
       const highlighted = isEvidenceLine(line, lineNumber)
       return (
        <tr key={lineNumber} className={highlighted ? 'bg-white/[0.06]' : ''}>
         {showLineNumbers ? (
          <td className="w-12 select-none border-r border-white/10 px-3 text-right align-top text-[#A9C1D6]/55 tabular-nums">
           {lineNumber}
          </td>
         ) : null}
         <td className={`whitespace-pre px-4 align-top ${highlighted ? 'text-[#F0F9FF]' : 'text-[#A9C1D6]'}`}>
          {line || ' '}
         </td>
         {lineTags[lineNumber] ? (
          <td className="whitespace-nowrap px-3 align-top text-right text-[10px] text-[#E8A27A]">
           {lineTags[lineNumber]}
          </td>
         ) : (
          <td />
         )}
        </tr>
       )
      })}
     </tbody>
    </table>
   </div>

   {showAstFooter && astNodes.length > 0 ? (
    <div className="border-t border-white/10 px-4 py-3">
     <p className="mb-2 font-sans text-[10px] font-semibold uppercase tracking-[0.1em] text-[#A9C1D6]">
      Estructuras detectadas
     </p>
     <div className="flex flex-wrap gap-1.5">
      {astNodes.map((node) => {
       const text = formatAstNode(node)
       return (
        <span key={text} className="border border-white/15 bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] text-[#F0F9FF]">
         {text}
        </span>
       )
      })}
     </div>
    </div>
   ) : null}
  </div>
 )
}
