import { useId } from 'react'

const levelColors = {
  Deficiente: '#be123c',
  'En desarrollo': '#b45309',
  Satisfactorio: '#0f766e',
}

const hexPoints = (centerX, centerY, radius) =>
  Array.from({ length: 6 }, (_, index) => {
    const angle = (Math.PI / 3) * index - Math.PI / 6
    return `${centerX + radius * Math.cos(angle)},${centerY + radius * Math.sin(angle)}`
  }).join(' ')

const shortLabels = {
  Descomposición: 'Descomposición',
  'Abstracción PC': 'Abstracción PC',
  'Reformulación / Generalización': 'Reformulación',
}

/** Nodos hexagonales conectados para las dimensiones de pensamiento computacional. */
export default function HexagonalNodesChart({ dimensions = [], title = 'Dimensiones del pensamiento computacional' }) {
  const gradientId = useId().replace(/:/g, '')
  const summary = dimensions
    .map((dimension) => `${dimension.name}: ${dimension.level ?? 'sin estimación'}`)
    .join(', ')
  const step = 440 / Math.max(dimensions.length + 1, 4)
  const positions = dimensions.map((_, index) => ({ x: step * (index + 1), y: 92 }))

  return (
    <figure>
      {title ? <figcaption className="sr-only">{title}</figcaption> : null}
      <svg
        viewBox="0 0 440 184"
        className="mt-2 h-44 w-full"
        role="img"
        aria-label={`Estimación interpretativa de pensamiento computacional. ${summary}`}
      >
        <title>{title}</title>
        <desc>{summary}</desc>
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#1f9eb3" />
            <stop offset="100%" stopColor="#43d4e8" />
          </linearGradient>
        </defs>

        <line x1="24" y1="92" x2="416" y2="92" stroke="#e4e9f2" strokeDasharray="4 6" />
        {positions.slice(0, -1).map((position, index) => {
          const next = positions[index + 1]
          return (
            <line
              key={`link-${index}`}
              x1={position.x + 42}
              y1={position.y}
              x2={next.x - 42}
              y2={next.y}
              stroke={`url(#${gradientId})`}
              strokeWidth="3"
              strokeLinecap="round"
            />
          )
        })}

        {dimensions.map((dimension, index) => {
          const position = positions[index]
          const fill = levelColors[dimension.level] ?? '#64748b'
          return (
            <g key={dimension.name}>
              <title>{`${dimension.name}: ${dimension.level ?? 'sin estimación'}. ${dimension.evidence ?? ''}`}</title>
              <circle cx={position.x} cy={position.y} r="48" fill="#f1f5f9" />
              <polygon
                points={hexPoints(position.x, position.y, 40)}
                fill={fill}
                fillOpacity="0.14"
                stroke={`url(#${gradientId})`}
                strokeWidth="2.5"
              />
              <circle cx={position.x} cy={position.y} r="6" fill={fill} />
              <text x={position.x} y={position.y - 58} textAnchor="middle" fontSize="10" fontWeight="700" fill="#061822">
                {shortLabels[dimension.name] ?? dimension.name.slice(0, 14)}
              </text>
              <text x={position.x} y={position.y + 62} textAnchor="middle" fontSize="9" fill="#10303f">
                {dimension.level ?? '—'}
              </text>
            </g>
          )
        })}
      </svg>
    </figure>
  )
}
