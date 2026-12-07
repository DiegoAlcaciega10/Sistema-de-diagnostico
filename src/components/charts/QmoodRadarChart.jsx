import { QMOOD_L1 } from '../../data/qmood'

const pointFor = (index, count, radius, center) => {
  const angle = (Math.PI * 2 * index) / count - Math.PI / 2
  return [center + radius * Math.cos(angle), center + radius * Math.sin(angle)]
}

const polygon = (points) => points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')

/** Radar de los seis atributos de calidad L1 del modelo QMOOD. */
export default function QmoodRadarChart({ l1 = {}, title = 'Perfil de calidad L1', compact = false }) {
  const center = 130
  const radius = 88
  const axes = QMOOD_L1.length
  const values = QMOOD_L1.map((attribute) => Math.max(4, Math.min(100, (((l1[attribute.id] ?? 0) + 4) / 12) * 100)))
  const dataPoints = values.map((value, index) => pointFor(index, axes, (radius * value) / 100, center))
  const rings = [25, 50, 75, 100]
  const summary = QMOOD_L1.map((attribute) => `${attribute.label}: ${l1[attribute.id] ?? 0}`).join(', ')

  return (
    <figure>
      {title ? <figcaption className="sr-only">{title}</figcaption> : null}
      <div className={`flex flex-col items-center ${compact ? 'gap-2 sm:flex-row' : 'gap-4 sm:flex-row'}`}>
        <svg viewBox="0 0 260 260" className={`${compact ? 'h-40 w-40' : 'h-56 w-56'} shrink-0`} role="img" aria-label={`Atributos L1 de QMOOD. ${summary}`}>
          <title>{title}</title>
          <desc>{summary}</desc>

          {rings.map((ring) => (
            <polygon
              key={ring}
              points={polygon(QMOOD_L1.map((_, index) => pointFor(index, axes, (radius * ring) / 100, center)))}
              fill="none"
              stroke="#e2e8f0"
              strokeWidth="1"
            />
          ))}

          {QMOOD_L1.map((attribute, index) => {
            const [x, y] = pointFor(index, axes, radius, center)
            return <line key={attribute.id} x1={center} y1={center} x2={x} y2={y} stroke="#e2e8f0" strokeWidth="1" />
          })}

          <polygon
            points={polygon(dataPoints)}
            fill="rgb(31 158 179 / 0.16)"
            stroke="#1f9eb3"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {dataPoints.map(([x, y], index) => (
            <circle key={QMOOD_L1[index].id} cx={x} cy={y} r="3.5" fill="#ffffff" stroke={QMOOD_L1[index].color} strokeWidth="2" />
          ))}

          {QMOOD_L1.map((attribute, index) => {
            const [x, y] = pointFor(index, axes, radius + 24, center)
            return (
              <text
                key={`${attribute.id}-label`}
                x={x}
                y={y}
                textAnchor={x < center - 12 ? 'end' : x > center + 12 ? 'start' : 'middle'}
                dominantBaseline="middle"
                fontFamily="JetBrains Mono, monospace"
                fontSize="8.5"
                fontWeight="600"
                fill="#10303f"
              >
                {attribute.label}
              </text>
            )
          })}
        </svg>

        <ul className={`w-full flex-1 ${compact ? 'space-y-1' : 'space-y-2'}`}>
          {QMOOD_L1.map((attribute) => {
            const val = l1[attribute.id] ?? 0
            return (
              <li key={attribute.id} className={`flex items-center justify-between gap-2 border-b border-slate-100 text-xs last:border-b-0 ${compact ? 'pb-1' : 'pb-1.5'}`}>
                <span className="flex min-w-0 items-center gap-2 text-[#10303f]/80">
                  <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: attribute.color }} aria-hidden="true" />
                  <span className="truncate font-medium">{attribute.label}</span>
                </span>
                <span className={`font-mono font-semibold ${val < 0 ? 'text-rose-700' : 'text-[#061822]'}`}>
                  {val > 0 ? '+' : ''}
                  {val.toFixed(2)}
                </span>
              </li>
            )
          })}
        </ul>
      </div>
    </figure>
  )
}
