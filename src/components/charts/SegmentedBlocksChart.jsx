const levelColors = {
  Deficiente: '#be123c',
  'En desarrollo': '#b45309',
  Satisfactorio: '#0f766e',
}

const legend = [
  { key: 'Deficiente', label: 'Deficiente' },
  { key: 'En desarrollo', label: 'En desarrollo' },
  { key: 'Satisfactorio', label: 'Satisfactorio' },
]

export default function SegmentedBlocksChart({ distributions = [], title = 'Distribución por pilar' }) {
  const blockCount = 8
  const count = Math.max(distributions.length, 1)
  const step = 360 / count
  const blockWidth = Math.min(52, step - 26)

  const blocksFor = (item) => {
    const total = item.total || 0
    if (total === 0) return Array.from({ length: blockCount }, () => 'Vacio')
    const deficient = Math.round(((item.counts?.Deficiente ?? 0) / total) * blockCount)
    const developing = Math.round(((item.counts?.['En desarrollo'] ?? 0) / total) * blockCount)
    return Array.from({ length: blockCount }, (_, index) => {
      if (index < deficient) return 'Deficiente'
      if (index < deficient + developing) return 'En desarrollo'
      if (index < blockCount) return 'Satisfactorio'
      return 'Vacio'
    })
  }

  const summary = distributions
    .map((item) => `${item.name}: ${item.counts?.Deficiente ?? 0} deficientes`)
    .join(', ')

  return (
    <figure>
      {title ? <figcaption className="sr-only">{title}</figcaption> : null}
      <svg
        viewBox="0 0 360 210"
        className="mt-2 h-52 w-full"
        role="img"
        aria-label={`Distribución de estudiantes por pilar. ${summary}`}
      >
        <title>{title}</title>
        <desc>{summary}</desc>
        {distributions.map((item, index) => {
          const x = step * index + (step - blockWidth) / 2
          return (
            <g key={item.id}>
              <rect x={x - 4} y="9" width={blockWidth + 8} height="166" rx="8" fill="#f1f5f9" />
              {blocksFor(item).map((level, row) => {
                const y = 14 + row * 19
                return (
                  <rect
                    key={`${item.id}-${row}`}
                    x={x}
                    y={y}
                    width={blockWidth}
                    height="13"
                    rx="3"
                    fill={level === 'Vacio' ? '#e8eef2' : levelColors[level]}
                    opacity={level === 'Vacio' ? 1 : 0.95}
                  />
                )
              })}
              <text x={x + blockWidth / 2} y="190" textAnchor="middle" fontSize="10" fontWeight="600" fill="#10303f">
                {item.name.slice(0, 5)}
              </text>
              <text x={x + blockWidth / 2} y="203" textAnchor="middle" fontSize="9" fill="#64748b">
                n={item.total}
              </text>
            </g>
          )
        })}
      </svg>
      <ul className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
        {legend.map((item) => (
          <li key={item.key} className="flex items-center gap-1.5 text-[10px] text-[#10303f]/60">
            <span className="h-2 w-2 rounded-sm" style={{ backgroundColor: levelColors[item.key] }} aria-hidden="true" />
            {item.label}
          </li>
        ))}
      </ul>
    </figure>
  )
}
