import { useId } from 'react'

const levelColors = {
  Deficiente: '#be123c',
  'En desarrollo': '#b45309',
  Satisfactorio: '#0f766e',
}

export default function ConcentricArcsChart({ pillars = [], title = 'Dominio por pilar' }) {
  const gradientBase = useId().replace(/:/g, '')
  const center = 110
  const average = pillars.length
    ? pillars.reduce((sum, pillar) => sum + (pillar.score ?? 0), 0) / pillars.length
    : 0
  const summary = pillars
    .map((pillar) => `${pillar.name}: ${Math.round((pillar.score ?? 0) * 100)} %`)
    .join(', ')

  return (
    <figure>
      {title ? <figcaption className="sr-only">{title}</figcaption> : null}
      <div className="mt-1 flex flex-col items-center gap-4 sm:flex-row sm:items-center">
        <svg viewBox="0 0 220 220" className="h-52 w-52 shrink-0" role="img" aria-label={`Dominio por pilar. ${summary}`}>
          <title>{title}</title>
          <desc>{summary}</desc>
          <defs>
            {pillars.map((pillar) => (
              <linearGradient key={pillar.id} id={`${gradientBase}-${pillar.id}`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor={levelColors[pillar.level] ?? '#1f9eb3'} />
                <stop offset="100%" stopColor={pillar.level === 'Satisfactorio' ? '#43d4e8' : '#178294'} />
              </linearGradient>
            ))}
          </defs>

          <circle cx={center} cy={center} r="105" fill="#f1f5f9" />
          {pillars.map((pillar, index) => {
            const radius = 92 - index * 18
            const circumference = 2 * Math.PI * radius
            const progress = Math.max(0, Math.min(1, pillar.score ?? 0))
            return (
              <g key={pillar.id}>
                <circle cx={center} cy={center} r={radius} fill="none" stroke="#e4e9f2" strokeWidth="9" />
                <circle
                  cx={center}
                  cy={center}
                  r={radius}
                  fill="none"
                  stroke={`url(#${gradientBase}-${pillar.id})`}
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeDasharray={`${circumference * progress} ${circumference}`}
                  transform={`rotate(-90 ${center} ${center})`}
                />
              </g>
            )
          })}
          <text x={center} y={center - 2} textAnchor="middle" fontSize="28" fontWeight="800" fill="#061822">
            {Math.round(average * 100)}%
          </text>
          <text x={center} y={center + 17} textAnchor="middle" fontSize="9" fill="#10303f">
            promedio QMOOD
          </text>
        </svg>

        <ul className="w-full flex-1 space-y-2">
          {pillars.map((pillar) => (
            <li key={pillar.id} className="flex items-center justify-between gap-2 border-b border-slate-100 pb-1.5">
              <span className="flex items-center gap-2 text-xs text-[#10303f]/80">
                <span
                  className="h-2.5 w-2.5 rounded-full ring-2 ring-white"
                  style={{ backgroundColor: levelColors[pillar.level] ?? '#1f9eb3' }}
                  aria-hidden="true"
                />
                {pillar.name}
              </span>
              <span className="font-mono text-xs font-bold text-ink">{Math.round((pillar.score ?? 0) * 100)}%</span>
            </li>
          ))}
        </ul>
      </div>
    </figure>
  )
}
