import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { QMOOD_L1 } from '../../data/qmood'
import Icon from '../ui/Icon'

const ATTRIBUTE_HINTS = {
  reutilizacion: 'Facilidad para reaprovechar las clases en otros proyectos. Sube con buena cohesión e interfaces claras; baja con alto acoplamiento.',
  flexibilidad: 'Facilidad para adaptar el diseño a cambios. Sube con encapsulación, composición y polimorfismo; baja con acoplamiento.',
  comprensibilidad: 'Qué tan fácil es entender el diseño. Puede ser negativa cuando el proyecto tiene muchas clases, métodos o acoplamiento.',
  funcionalidad: 'Capacidad de las clases para ofrecer servicios útiles a través de sus interfaces y jerarquías.',
  extensibilidad: 'Facilidad para agregar nuevas funcionalidades sin modificar lo existente (herencia y polimorfismo).',
  efectividad: 'Grado en que el diseño aprovecha los principios de la POO para resolver el problema.',
}

const interpretValue = (val) => {
  if (val > 0.05) return { text: 'Favorable', badge: 'bg-[#F0F9FF] text-[#2952FF]', num: 'text-[#122338]' }
  if (val < -0.05) return { text: 'A mejorar', badge: 'bg-[#FDECEF] text-[#BB1B38]', num: 'text-[#BB1B38]' }
  return { text: 'Neutro', badge: 'bg-slate-100 text-[#4A5562]', num: 'text-[#4A5562]' }
}

const pointFor = (index, count, radius, cx, cy) => {
  const angle = (Math.PI * 2 * index) / count - Math.PI / 2
  return [cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)]
}

const polygon = (points) => points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')

function RadarSvg({ l1, title, summary, large = false }) {
  const cx = 175
  const cy = 135
  const radius = 84
  const axes = QMOOD_L1.length
  const values = QMOOD_L1.map((attribute) => Math.max(4, Math.min(100, (((l1[attribute.id] ?? 0) + 4) / 12) * 100)))
  const dataPoints = values.map((value, index) => pointFor(index, axes, (radius * value) / 100, cx, cy))
  const rings = [25, 50, 75, 100]
  const zeroRing = (4 / 12) * 100

  return (
    <svg
      viewBox="0 0 350 270"
      className={large ? 'h-auto w-full max-w-[380px]' : 'h-auto w-full max-w-[230px]'}
      role="img"
      aria-label={`Dimensiones de calidad. ${summary}`}
    >
      <title>{title}</title>
      <desc>{summary}</desc>

      {rings.map((ring) => (
        <polygon
          key={ring}
          points={polygon(QMOOD_L1.map((_, index) => pointFor(index, axes, (radius * ring) / 100, cx, cy)))}
          fill="none"
          stroke="#e2e8f0"
          strokeWidth="1"
        />
      ))}

      <polygon
        points={polygon(QMOOD_L1.map((_, index) => pointFor(index, axes, (radius * zeroRing) / 100, cx, cy)))}
        fill="none"
        stroke="#94a3b8"
        strokeWidth="1.2"
        strokeDasharray="3 3"
      />

      {QMOOD_L1.map((attribute, index) => {
        const [x, y] = pointFor(index, axes, radius, cx, cy)
        return <line key={attribute.id} x1={cx} y1={cy} x2={x} y2={y} stroke="#e2e8f0" strokeWidth="1" />
      })}

      <polygon
        points={polygon(dataPoints)}
        fill="rgba(41, 82, 255, 0.14)"
        stroke="#2952FF"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {dataPoints.map(([x, y], index) => (
        <circle
          key={QMOOD_L1[index].id}
          cx={x}
          cy={y}
          r={large ? '4.5' : '3.5'}
          fill="#ffffff"
          stroke={QMOOD_L1[index].color}
          strokeWidth="2"
        />
      ))}

      {QMOOD_L1.map((attribute, index) => {
        const [x, y] = pointFor(index, axes, radius + 16, cx, cy)
        return (
          <text
            key={`${attribute.id}-label`}
            x={x}
            y={y}
            textAnchor={x < cx - 12 ? 'end' : x > cx + 12 ? 'start' : 'middle'}
            dominantBaseline="middle"
            fontFamily="JetBrains Mono, monospace"
            fontSize={large ? '10.5' : '9.5'}
            fontWeight="600"
            fill="#4A5562"
          >
            {attribute.label}
          </text>
        )
      })}
    </svg>
  )
}

/** Radar de las seis dimensiones de calidad del diseño con modal ampliable. */
export default function QmoodRadarChart({ l1 = {}, title = 'Perfil de calidad', compact = false }) {
  const [expanded, setExpanded] = useState(false)
  const summary = QMOOD_L1.map((attribute) => `${attribute.label}: ${l1[attribute.id] ?? 0}`).join(', ')

  useEffect(() => {
    if (!expanded) return undefined
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setExpanded(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [expanded])

  return (
    <figure className="space-y-3">
      {title ? <figcaption className="sr-only">{title}</figcaption> : null}
      <div className={`flex flex-col items-center ${compact ? 'gap-3 sm:flex-row' : 'gap-4 sm:flex-row'}`}>
        <button
          type="button"
          onClick={() => setExpanded(true)}
          title="Pulse para ampliar el gráfico"
          className="group relative flex shrink-0 flex-col items-center rounded-xl p-1 transition hover:bg-[#F0F9FF]/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2952FF]"
        >
          <RadarSvg l1={l1} title={title} summary={summary} />
          <span className="mt-0.5 inline-flex items-center gap-1 rounded-full bg-[#F0F9FF] px-2 py-0.5 text-[10px] font-semibold text-[#2952FF] transition group-hover:bg-[#2952FF] group-hover:text-white">
            <Icon name="search" className="h-2.5 w-2.5" />
            Ampliar
          </span>
        </button>

        <ul className={`w-full flex-1 ${compact ? 'space-y-1.5' : 'space-y-2'}`}>
          {QMOOD_L1.map((attribute) => {
            const val = l1[attribute.id] ?? 0
            const status = interpretValue(val)
            return (
              <li
                key={attribute.id}
                title={ATTRIBUTE_HINTS[attribute.id] ?? attribute.label}
                className={`flex cursor-help items-center justify-between gap-2 border-b border-[rgba(18,35,56,0.06)] text-xs last:border-b-0 ${compact ? 'pb-1' : 'pb-1.5'}`}
              >
                <span className="flex min-w-0 items-center gap-2 text-[#4A5562]">
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: attribute.color }}
                    aria-hidden="true"
                  />
                  <span className="truncate font-medium text-[#122338]">{attribute.label}</span>
                </span>
                <span className="flex shrink-0 items-center gap-1.5">
                  <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${status.badge}`}>
                    {status.text}
                  </span>
                  <span className={`tabular-nums font-mono font-semibold ${status.num}`}>
                    {val > 0 ? '+' : ''}
                    {val.toFixed(2)}
                  </span>
                </span>
              </li>
            )
          })}
        </ul>
      </div>

      <p className="text-[11px] text-[#4A5562]">
        Línea punteada = <span className="font-mono font-semibold text-[#122338]">0</span> ·{' '}
        <strong className="text-[#2952FF]">(+)</strong> Favorable ·{' '}
        <strong className="text-[#BB1B38]">(−)</strong> A mejorar{' '}
        <span className="text-[#4A5562]/80">(común en Comprensibilidad)</span>
      </p>

      {expanded && typeof document !== 'undefined'
        ? createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-label={title}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
              onClick={() => setExpanded(false)}
            >
              <div
                className="w-full max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
                onClick={(event) => event.stopPropagation()}
              >
                <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-3">
                  <div>
                    <h3 className="text-base font-bold text-[#122338]">{title}</h3>
                    <p className="mt-0.5 text-xs text-[#4A5562]">
                      Línea punteada = 0 · Positivos (+) son favorables · Negativos (−) indican oportunidad de mejora
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setExpanded(false)}
                    aria-label="Cerrar vista ampliada"
                    className="btn-tactile rounded-full border border-slate-200 p-1.5 text-[#4A5562] hover:bg-slate-100 hover:text-[#122338]"
                  >
                    <Icon name="close" className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-5 grid items-center gap-6 md:grid-cols-[1.15fr_1fr]">
                  <div className="flex justify-center">
                    <RadarSvg l1={l1} title={title} summary={summary} large />
                  </div>
                  <ul className="space-y-2.5">
                    {QMOOD_L1.map((attribute) => {
                      const val = l1[attribute.id] ?? 0
                      const status = interpretValue(val)
                      return (
                        <li
                          key={attribute.id}
                          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="flex items-center gap-2 text-xs font-semibold text-[#122338]">
                              <span
                                className="h-2.5 w-2.5 shrink-0 rounded-full"
                                style={{ backgroundColor: attribute.color }}
                                aria-hidden="true"
                              />
                              {attribute.label}
                            </span>
                            <span className="flex items-center gap-1.5">
                              <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${status.badge}`}>
                                {status.text}
                              </span>
                              <span className={`tabular-nums font-mono text-xs font-bold ${status.num}`}>
                                {val > 0 ? '+' : ''}
                                {val.toFixed(2)}
                              </span>
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] leading-4 text-[#4A5562]">
                            {ATTRIBUTE_HINTS[attribute.id]}
                          </p>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </figure>
  )
}
