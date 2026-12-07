import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Icon from '../ui/Icon'

const QUOTES = [
  {
    id: 'dijkstra',
    text: 'La simplicidad es un requisito previo para la confiabilidad.',
    author: 'Edsger W. Dijkstra',
    context: 'Sobre el diseño de software',
  },
  {
    id: 'fowler',
    text: 'Cualquier persona puede escribir código que una máquina entiende. Las buenas programadoras escriben código que las personas entienden.',
    author: 'Martin Fowler',
    context: 'Refactoring',
  },
  {
    id: 'johnson',
    text: 'Primero resuelve el problema. Luego, escribe el código.',
    author: 'John Johnson',
    context: 'Práctica de programación',
  },
  {
    id: 'jobs',
    text: 'El diseño no es solo cómo se ve y se siente. El diseño es cómo funciona.',
    author: 'Steve Jobs',
    context: 'Diseño de producto',
  },
]

const INTERVAL = 7000

export default function HeroSlider() {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const reduce = useMemo(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    [],
  )
  const timer = useRef(null)

  const go = useCallback((next) => {
    setIndex((next + QUOTES.length) % QUOTES.length)
  }, [])

  useEffect(() => {
    if (reduce || paused) return undefined
    timer.current = window.setInterval(() => setIndex((current) => (current + 1) % QUOTES.length), INTERVAL)
    return () => window.clearInterval(timer.current)
  }, [reduce, paused])

  const quote = QUOTES[index]

  return (
    <section
      className="glass relative overflow-hidden rounded-md p-6 sm:p-7"
      role="group"
      aria-roledescription="carrusel"
      aria-label="Citas sobre diseño de software"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-brand/80">
          Principios de diseño
        </span>
        <span className="font-mono text-[10px] text-[#10303f]/60">
          {String(index + 1).padStart(2, '0')} / {String(QUOTES.length).padStart(2, '0')}
        </span>
      </div>

      <blockquote aria-live="polite" className="mt-5 min-h-[7.5rem]">
        <p className="display-tight text-[22px] leading-snug text-ink sm:text-2xl">
          <span className="text-brand">“</span>
          {quote.text}
          <span className="text-brand">”</span>
        </p>
        <footer className="mt-5 flex items-center justify-between gap-3">
          <span className="min-w-0">
            <span className="block truncate font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-[#061822]">
              {quote.author}
            </span>
            <span className="block truncate text-[11px] text-[#10303f]/60">{quote.context}</span>
          </span>
          <span className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => go(index - 1)}
              aria-label="Cita anterior"
              className="rounded-md border border-border/70 bg-surface/60 p-1.5 text-[#10303f]/70 transition hover:border-brand/60 hover:text-brand"
            >
              <Icon name="chevronLeft" className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => go(index + 1)}
              aria-label="Cita siguiente"
              className="rounded-md border border-border/70 bg-surface/60 p-1.5 text-[#10303f]/70 transition hover:border-brand/60 hover:text-brand"
            >
              <Icon name="chevronRight" className="h-3.5 w-3.5" />
            </button>
          </span>
        </footer>
      </blockquote>

      <div className="mt-4 flex items-center gap-1.5" role="tablist" aria-label="Seleccionar cita">
        {QUOTES.map((item, itemIndex) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={itemIndex === index}
            aria-label={`Cita ${itemIndex + 1}: ${item.author}`}
            onClick={() => go(itemIndex)}
            className={`h-1 rounded-full transition-all duration-200 ${
              itemIndex === index ? 'w-6 bg-brand' : 'w-3 bg-slate-400/50 hover:bg-slate-500/70'
            }`}
          />
        ))}
      </div>

      <div
        className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-brand/10 blur-2xl"
        aria-hidden="true"
      />
    </section>
  )
}
