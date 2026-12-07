import ChevronPipeline from '../components/charts/ChevronPipeline'
import Button from '../components/ui/Button'
import GhBox from '../components/ui/GhBox'
import Icon from '../components/ui/Icon'
import { PILLARS, PIPELINE_STEPS } from '../data/mockData'

export default function LandingPage({ onNavigate, isAuthenticated = false, onOpenPanel }) {
  return (
    <main>
      <section className="border-b border-slate-200 bg-white/70">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-[1.15fr_0.85fr] lg:px-8 lg:py-16">
          <div>
            <p className="text-[11px] font-light uppercase tracking-[0.18em] text-[#10303f]">
              diagnóstico-formativo / java / qmood / poo
            </p>
            <h1 className="mt-3 text-4xl font-light uppercase leading-tight tracking-[0.04em] text-[#061822] sm:text-5xl">
              Cuando el código se enreda,{' '}
              <span className="font-semibold text-[#1f9eb3]">se puede diagnosticar</span>
            </h1>
            <p className="mt-5 max-w-2xl text-sm leading-relaxed text-[#10303f]/85">
              Una plataforma académica que transforma cada entrega <code className="font-mono text-[#1f9eb3]">.java</code> o{' '}
              <code className="font-mono text-[#1f9eb3]">.zip</code> en evidencia comprensible mediante el modelo QMOOD
              (11 métricas L3, matriz L12, OQI y TDPI): identifica dificultades en los pilares de la POO y en el
              pensamiento computacional, sin convertir la estimación en una calificación.
            </p>
            <div className="mt-7 flex flex-wrap gap-2">
              <Button
                icon="chevronRight"
                iconPosition="right"
                onClick={() => (isAuthenticated ? onOpenPanel() : onNavigate('login'))}
              >
                {isAuthenticated ? 'Ir a mi panel' : 'Acceder al sistema'}
              </Button>
              <Button
                variant="secondary"
                icon="file"
                onClick={() => (isAuthenticated ? onOpenPanel() : onNavigate('login'))}
              >
                Explorar la demo
              </Button>
            </div>
            <p className="mt-4 text-xs text-[#10303f]/60">
              Accesos institucionales: Administrador y Docente · Análisis AST Java con tree-sitter
            </p>
          </div>

          <GhBox
            title="Pipeline de análisis"
            subtitle="Etapas trazables para proyectos Java (.java / .zip)"
            actions={
              <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 font-mono text-[10px] text-[#1f9eb3]">
                QMOOD
              </span>
            }
            bodyClassName="p-4"
          >
            <ChevronPipeline steps={PIPELINE_STEPS} title="Pipeline de análisis" />
            <p className="mt-4 border-t border-slate-200 pt-3 text-[11px] leading-relaxed text-[#10303f]/70">
              Cada salida se presenta como estimación pedagógica contrastable con evidencias AST y métricas QMOOD,
              nunca como sustituto del juicio docente.
            </p>
          </GhBox>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-light uppercase tracking-[0.18em] text-[#10303f]">cuatro pilares / poo</p>
            <h2 className="mt-1.5 text-2xl font-light uppercase tracking-[0.05em] text-[#061822]">
              Una mirada <span className="font-semibold text-[#1f9eb3]">integral</span> del aprendizaje
            </h2>
          </div>
          <p className="max-w-xl text-xs text-[#10303f]/70">
            Cada pilar se estima a partir de métricas QMOOD L3/L1, evidencias AST en Java y alertas de antipatrones,
            con umbrales de referencia consultables en modo solo lectura.
          </p>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {PILLARS.map((pillar, index) => (
            <GhBox key={pillar.id} bodyClassName="p-4">
              <div className="flex items-center justify-between">
                <span className="flex h-7 w-7 items-center justify-center rounded bg-cyan-50 text-[#1f9eb3]">
                  <Icon name={['layers', 'lock', 'branch', 'network'][index]} className="h-4 w-4" />
                </span>
                <span className="font-mono text-[10px] text-[#10303f]/50">0{index + 1}</span>
              </div>
              <h3 className="mt-3 text-sm font-semibold text-[#061822]">{pillar.name}</h3>
              <p className="mt-1 text-xs leading-relaxed text-[#10303f]/70">{pillar.description}</p>
            </GhBox>
          ))}
        </div>
      </section>
    </main>
  )
}
