/** Medidor circular para índices globales (OQI / TDPI). */
export default function IndexGaugeChart({
  value = 0,
  max = 10,
  label = 'Índice',
  hint = '',
  decimals = 1,
  color = '#1f9eb3',
  compact = false,
}) {
  const center = 70
  const radius = 54
  const circumference = 2 * Math.PI * radius
  const ratio = Math.max(0, Math.min(1, value / max))
  const display = Number.isFinite(value) ? value.toFixed(decimals) : '—'

  return (
    <figure className="flex items-center gap-3.5">
      <svg
        viewBox="0 0 140 140"
        className={compact ? 'h-20 w-20 shrink-0' : 'h-24 w-24 shrink-0'}
        role="img"
        aria-label={`${label}: ${display} de ${max}. ${hint}`}
      >
        <title>{label}</title>
        <desc>{`${display} de ${max}. ${hint}`}</desc>
        <circle cx={center} cy={center} r={radius} fill="none" stroke="#e2e8f0" strokeWidth="10" />
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={`${circumference * ratio} ${circumference}`}
          transform={`rotate(-90 ${center} ${center})`}
        />
        <text
          x={center}
          y={center + 3}
          textAnchor="middle"
          fontFamily="JetBrains Mono, monospace"
          fontSize="21"
          fontWeight="700"
          fill="#061822"
        >
          {display}
        </text>
        <text
          x={center}
          y={center + 19}
          textAnchor="middle"
          fontFamily="JetBrains Mono, monospace"
          fontSize="9"
          fill="#10303f"
        >
          / {max}
        </text>
      </svg>
      <figcaption className="min-w-0">
        <p className="text-xs font-semibold text-[#061822]">{label}</p>
        <p className="mt-0.5 text-xs leading-relaxed text-[#10303f]/70">{hint}</p>
      </figcaption>
    </figure>
  )
}
