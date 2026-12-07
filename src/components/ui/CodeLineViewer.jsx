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
  title = 'Visor de código · AST Java',
  fileName,
  code = '',
  astNodes = [],
  highlightLines = [],
  lineTags = {},
  startLine = 1,
  showAstFooter = true,
  bodyMaxHeightClass = '',
}) {
  const lines = code.replace(/\n$/, '').split('\n')
  const explicit = new Set(highlightLines)
  const tokens = astTokens(astNodes)

  const isEvidenceLine = (line, lineNumber) =>
    explicit.has(lineNumber) || evidencePattern.test(line) || tokens.some((token) => line.includes(token))

  return (
    <div className="overflow-hidden rounded-md border border-[#193b3e] bg-[#061822]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#193b3e] bg-[#10303f] px-3 py-2">
        <p className="flex items-center gap-2 text-xs font-semibold text-cyan-50">
          <Icon name="file" className="h-3.5 w-3.5 text-[#43d4e8]" />
          {title}
        </p>
        {fileName ? <code className="font-mono text-[11px] text-[#43d4e8]">{fileName}</code> : null}
      </div>

      <div className={`overflow-x-auto py-2 ${bodyMaxHeightClass}`}>
        <table className="w-full border-collapse font-mono text-[11px] leading-relaxed">
          <caption className="sr-only">Evidencia de código Java con líneas detectadas por el análisis AST</caption>
          <tbody>
            {lines.map((line, index) => {
              const lineNumber = startLine + index
              const highlighted = isEvidenceLine(line, lineNumber)
              return (
                <tr key={lineNumber} className={highlighted ? 'border-l-2 border-[#43d4e8] bg-[#1f9eb3]/20' : ''}>
                  <td className="w-12 select-none border-r border-[#193b3e] px-2 text-right align-top text-cyan-100/40">
                    {lineNumber}
                  </td>
                  <td className={`whitespace-pre px-3 align-top ${highlighted ? 'text-white' : 'text-cyan-50/80'}`}>
                    {line || ' '}
                  </td>
                  {lineTags[lineNumber] ? (
                    <td className="whitespace-nowrap px-2 align-top text-right text-[10px] text-[#43d4e8]">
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
        <div className="border-t border-[#193b3e] bg-[#10303f] px-3 py-2">
          <p className="mb-1.5 font-sans text-[10px] font-semibold uppercase tracking-[0.12em] text-cyan-100/50">
            Nodos AST detectados
          </p>
          <div className="flex flex-wrap gap-1.5">
            {astNodes.map((node) => {
              const text = formatAstNode(node)
              return (
                <span
                  key={text}
                  className="rounded-full border border-[#1f9eb3]/50 bg-[#0a2530] px-2 py-0.5 font-mono text-[10px] text-[#43d4e8]"
                >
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
