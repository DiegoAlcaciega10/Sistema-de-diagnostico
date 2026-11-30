import { useId } from 'react'

const gridValues = [0, 25, 50, 75, 100]

export default function GridLineBarChart({ pillars = [], title = 'Desempeño estructural' }) {
  const gradientId = useId().replace(/:/g, '')
  const areaId = useId().replace(/:/g, '')
  const base = 168
  const plotHeight = 140
  const step = 420 / Math.max(pillars.length + 1, 5)
  const barWidth = Math.min(46, step * 0.52)
  const summary = pillars
    .map((pillar) => `${pillar.name}: ${Math.round((pillar.score ?? 0) * 100)} %`)
    .join(', ')

  const xFor = (index) => step * (index + 1) - barWidth / 2
  const points = pillars.map((pillar, index) => `${xFor(index) + barWidth / 2},${base - pillar.score * plotHeight}`).join(' ')

  return (
    <figure>
      {title ? <figcaption className="sr-only">{title}</figcaption> : null}
      <svg
        viewBox="0 0 420 200"
        className="mt-2 h-52 w-full"
        role="img"
        aria-label={`Desempeño estructural por pilar. ${summary}`}
      >
        <title>{title}</title>
        <desc>{summary}</desc>
        <defs>
          <linearGradient id={gradientId} x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor="#5b5ce6" stopOpacity="0.25" />
            <stop offset="100%" stopColor="#06b6a4" stopOpacity="0.75" />
          </linearGradient>
          <linearGradient id={areaId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#5b5ce6" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#5b5ce6" stopOpacity="0" />
          </linearGradient>
        </defs>

        {gridValues.map((value) => {
          const y = base - (value / 100) * plotHeight
          return (
            <g key={value}>
              <line x1="36" y1={y} x2="410" y2={y} className="chart-grid-line" />
              <text x="30" y={y + 3} textAnchor="end" fontSize="9" fill="#94a3b8">
                {value}
              </text>
            </g>
          )
        })}

        {pillars.map((pillar, index) => {
          const x = xFor(index)
          const height = Math.max(2, (pillar.score ?? 0) * plotHeight)
          return (
            <g key={pillar.id}>
              <rect x={x} y={base - height} width={barWidth} height={height} rx="5" fill={`url(#${gradientId})`} />
              <text x={x + barWidth / 2} y="190" textAnchor="middle" fontSize="10" fontWeight="600" fill="#475569">
                {(pillar.shortName ?? pillar.name).slice(0, 5)}
              </text>
            </g>
          )
        })}

        {pillars.length > 0 ? (
          <polygon points={`${xFor(0) + barWidth / 2},${base} ${points} ${xFor(pillars.length - 1) + barWidth / 2},${base}`} fill={`url(#${areaId})`} />
        ) : null}
        <polyline points={points} fill="none" stroke="#5b5ce6" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        {pillars.map((pillar, index) => (
          <circle
            key={`${pillar.id}-node`}
            cx={xFor(index) + barWidth / 2}
            cy={base - (pillar.score ?? 0) * plotHeight}
            r="4.5"
            fill="#ffffff"
            stroke="#5b5ce6"
            strokeWidth="2.5"
          />
        ))}
      </svg>
    </figure>
  )
}
