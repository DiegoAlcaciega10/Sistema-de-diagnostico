import Button from '../components/ui/Button'
import Icon from '../components/ui/Icon'

const GRAFANA_URL = (import.meta.env.VITE_GRAFANA_URL ?? 'http://localhost:3000').trim()

const PILLAR_CARDS = [
  {
    id: 'abstraction',
    number: '01',
    title: 'Abstracción',
    description: 'Clases e interfaces claras, pensadas para modelar el problema real.',
    icon: 'layers',
    tint: 'bg-white border-[rgba(10,10,10,0.08)]',
  },
  {
    id: 'encapsulation',
    number: '02',
    title: 'Encapsulación',
    description: 'Protección del estado interno y relaciones limpias entre clases.',
    icon: 'lock',
    tint: 'bg-[#F0F9FF] border-sky-200/80',
  },
  {
    id: 'inheritance',
    number: '03',
    title: 'Herencia',
    description: 'Jerarquías simples y reutilizables pensadas para crecer sin enredos.',
    icon: 'branch',
    tint: 'bg-white border-[rgba(10,10,10,0.08)]',
  },
  {
    id: 'polymorphism',
    number: '04',
    title: 'Polimorfismo',
    description: 'Contratos flexibles que reemplazan condicionales repetitivos.',
    icon: 'network',
    tint: 'bg-[#F0F9FF] border-sky-200/80',
  },
]

export default function LandingPage({ onNavigate, isAuthenticated = false, onOpenPanel }) {
  const handleEnter = () => (isAuthenticated ? onOpenPanel() : onNavigate('login'))

  return (
    <main className="panel-enter bg-white text-[#0A0A0A]">
      {/* Hero centrado */}
      <section className="mx-auto max-w-4xl px-4 pb-12 pt-14 text-center sm:px-6 sm:pt-20 lg:px-8">
        <span className="inline-flex items-center gap-2 rounded-full border border-sky-200 bg-[#F0F9FF] px-3.5 py-1 text-xs font-semibold text-[#2952FF]">
          Diagnóstico formativo en Java
        </span>
        <h1 className="mt-5 font-[Plus_Jakarta_Sans] text-[clamp(2.25rem,5vw,4rem)] font-extrabold leading-[1.06] tracking-[-0.035em] text-[#0A0A0A]">
          Diagnóstico que funciona.{' '}
          <span className="inline-block font-[Archivo] font-extrabold tracking-[-0.02em] text-[#2952FF]">
            Punto.
          </span>
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-base font-normal leading-7 text-[#52525B] sm:text-lg">
          Sube entregas en Java y obtén una lectura clara del diseño orientado a objetos para acompañar a tus estudiantes.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Button icon="chevronRight" iconPosition="right" onClick={handleEnter}>
            {isAuthenticated ? 'Ir a mi panel' : 'Acceder al sistema'}
          </Button>
          <a
            href={GRAFANA_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-tactile inline-flex items-center justify-center gap-2 rounded-full border border-[rgba(10,10,10,0.16)] bg-white px-5 py-2.5 text-[13px] font-semibold text-[#0A0A0A] hover:border-[#2952FF] hover:text-[#2952FF]"
          >
            <Icon name="activity" className="h-4 w-4 text-[#2952FF]" />
            Salud del sistema
            <Icon name="external" className="h-3.5 w-3.5 opacity-60" />
          </a>
        </div>
      </section>

      {/* Tarjetas serenas y equilibradas */}
      <section className="mx-auto max-w-7xl px-4 pb-14 sm:px-6 lg:px-8">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PILLAR_CARDS.map((card) => (
            <article
              key={card.id}
              className={`card-interactive flex min-h-[210px] flex-col justify-between rounded-2xl border p-6 shadow-[var(--shadow-card)] ${card.tint}`}
            >
              <div className="flex items-start justify-between gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-sky-200/80 bg-white text-[#2952FF]">
                  <Icon name={card.icon} className="h-4 w-4" />
                </span>
                <span className="font-mono text-xs font-semibold text-[#52525B]/60">{card.number}</span>
              </div>

              <div className="mt-6">
                <h2 className="text-base font-bold tracking-[-0.02em] text-[#0A0A0A]">{card.title}</h2>
                <p className="mt-1.5 text-xs leading-relaxed text-[#52525B]">{card.description}</p>
              </div>

              <div className="mt-5 pt-3 border-t border-[rgba(10,10,10,0.06)]">
                <button
                  type="button"
                  onClick={handleEnter}
                  className="btn-tactile inline-flex items-center gap-1 text-xs font-semibold text-[#2952FF] hover:text-[#1D40D8]"
                >
                  Ver más
                  <Icon name="chevronRight" className="h-3.5 w-3.5" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Cierre sereno */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-5 rounded-2xl border border-sky-200/80 bg-[#F0F9FF] px-6 py-7 sm:flex-row sm:items-center sm:px-8">
          <div>
            <p className="text-xs font-semibold text-[#2952FF]">Evaluación formativa</p>
            <h2 className="mt-1 text-lg font-bold tracking-[-0.02em] text-[#0A0A0A] sm:text-xl">
              Sube un archivo .java o .zip y obtén el diagnóstico al instante.
            </h2>
          </div>
          <Button
            variant="primary"
            icon="chevronRight"
            iconPosition="right"
            className="shrink-0"
            onClick={handleEnter}
          >
            {isAuthenticated ? 'Ir a mi panel' : 'Empezar ahora'}
          </Button>
        </div>
      </section>
    </main>
  )
}
