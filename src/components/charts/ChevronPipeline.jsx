import { useId } from 'react'

export default function ChevronPipeline({
  steps = [],
  activeIndex = -1,
  completed = [],
  title = 'Pipeline de análisis',
  compact = false,
}) {
  const gradientId = useId().replace(/:/g, '')
  const stepWidth = 164
  const height = 56
  const arrow = 16
  const width = steps.length * stepWidth + arrow
  const summary = steps.map((step, index) => `${index + 1}. ${step.label}`).join(' → ')
  const doneIds = Array.isArray(completed) ? completed : completed ? steps.map((step) => step.id) : []

  return (
    <figure>
      {title ? <figcaption className="sr-only">{title}</figcaption> : null}
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className={compact ? 'h-12 w-full' : 'h-16 w-full'}
        preserveAspectRatio="xMinYMid meet"
        role="img"
        aria-label={summary}
      >
        <title>{title}</title>
        <desc>{summary}</desc>
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1f9eb3" />
            <stop offset="100%" stopColor="#43d4e8" />
          </linearGradient>
        </defs>
        {steps.map((step, index) => {
          const x = index * stepWidth
          const done = doneIds.includes(step.id)
          const active = activeIndex === index
          const fill = done ? `url(#${gradientId})` : active ? '#ecfeff' : '#ffffff'
          const stroke = done ? '#1f9eb3' : active ? '#1f9eb3' : '#e2e8f0'
          const textFill = done ? '#ffffff' : '#061822'
          const path = `M ${x} 4 H ${x + stepWidth - arrow} L ${x + stepWidth} ${height / 2} L ${
            x + stepWidth - arrow
          } ${height - 4} H ${x} L ${x + arrow} ${height / 2} Z`

          return (
            <g key={step.id} className={active ? 'animate-pulse-soft' : undefined}>
              <path d={path} fill={fill} stroke={stroke} strokeWidth="1.6" />
              <text x={x + arrow + 8} y="25" fontSize="11" fontWeight="700" fill={textFill}>
                {`${index + 1}. ${step.shortLabel ?? step.label}`}
              </text>
              {!compact && step.detail ? (
                <text x={x + arrow + 8} y="40" fontSize="9" fill={done ? '#ecfeff' : '#10303f'}>
                  {step.detail.length > 24 ? `${step.detail.slice(0, 23)}…` : step.detail}
                </text>
              ) : null}
            </g>
          )
        })}
      </svg>
    </figure>
  )
}
