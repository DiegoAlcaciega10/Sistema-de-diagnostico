import { useState } from 'react'
import Button from '../components/ui/Button'
import Icon from '../components/ui/Icon'

export default function LoginPage({ onLogin, error, onNavigate }) {
  const [credentials, setCredentials] = useState({ email: '', password: '' })
  const [submitting, setSubmitting] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    setSubmitting(true)
    try {
      await onLogin(credentials.email, credentials.password)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="panel-enter mx-auto grid min-h-[calc(100dvh-120px)] max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:px-8">
      <div>
        <span className="inline-flex items-center gap-2 rounded-full bg-[#EEF2FF] px-3.5 py-1 text-xs font-semibold text-[#2952FF]">
          Acceso institucional
        </span>
        <h1 className="mt-5 max-w-xl text-[clamp(2.1rem,4.5vw,3.4rem)] font-extrabold leading-[1.04] tracking-[-0.035em] text-[#122338]">
          Su espacio de{' '}
          <span className="text-[#2952FF]">diagnóstico.</span>
        </h1>
        <p className="mt-4 max-w-md text-base leading-7 text-[#4A5562]">
          Ingrese con su cuenta para gestionar grupos, analizar proyectos en Java y acompañar el progreso de sus estudiantes.
        </p>

        <div className="mt-8 grid max-w-md gap-3">
          {[
            { icon: 'upload', title: 'Carga directa', desc: 'Analice archivos .java o proyectos .zip en segundos.' },
            { icon: 'layers', title: 'Lectura clara', desc: 'Resumen visual por pilar de POO y calidad de código.' },
            { icon: 'lightbulb', title: 'Guía docente', desc: 'Recomendaciones prácticas listas para compartir.' },
          ].map((item) => (
            <div
              key={item.title}
              className="flex items-start gap-3.5 rounded-2xl border border-[rgba(10,10,10,0.07)] bg-[#F6F7F9] p-4"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#2952FF] shadow-xs">
                <Icon name={item.icon} className="h-4 w-4" />
              </span>
              <div>
                <p className="text-xs font-bold text-[#122338]">{item.title}</p>
                <p className="mt-0.5 text-xs text-[#4A5562]">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-center lg:justify-end">
        <div className="w-full max-w-md rounded-3xl border border-[rgba(10,10,10,0.08)] bg-white p-7 shadow-[var(--shadow-card)] sm:p-9">
          <h2 className="text-2xl font-bold tracking-[-0.025em] text-[#122338]">Iniciar sesión</h2>
          <p className="mt-1.5 text-xs text-[#4A5562]">Use las credenciales que le asignó el administrador. Si no tiene cuenta, solicítela al administrador del sistema.</p>

          <form onSubmit={submit} className="mt-7 space-y-5">
            <label className="block">
              <span className="block text-xs font-semibold text-[#122338]">Correo electrónico</span>
              <input
                type="email"
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                enterKeyHint="next"
                autoFocus
                required
                value={credentials.email}
                onChange={(event) => setCredentials({ ...credentials, email: event.target.value })}
                placeholder="nombre@espe.edu.ec"
                className="mt-1.5 w-full rounded-xl border border-[rgba(10,10,10,0.14)] bg-[#F6F7F9] px-4 py-3 text-sm text-[#122338] placeholder:text-[#4A5562]/55 transition-colors focus:border-[#2952FF] focus:bg-white focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-semibold text-[#122338]">Contraseña</span>
              <input
                type="password"
                autoComplete="current-password"
                enterKeyHint="done"
                required
                value={credentials.password}
                onChange={(event) => setCredentials({ ...credentials, password: event.target.value })}
                placeholder="••••••••"
                className="mt-1.5 w-full rounded-xl border border-[rgba(10,10,10,0.14)] bg-[#F6F7F9] px-4 py-3 text-sm text-[#122338] placeholder:text-[#4A5562]/55 transition-colors focus:border-[#2952FF] focus:bg-white focus:outline-none"
              />
            </label>

            {error ? (
              <p role="alert" className="flex items-start gap-2 rounded-xl border border-[#BB1B38]/25 bg-[#FDECEF] px-3.5 py-2.5 text-xs text-[#BB1B38]">
                <Icon name="circleAlert" className="mt-0.5 h-4 w-4 shrink-0 text-[#BB1B38]" />
                {error}
              </p>
            ) : null}

            <Button type="submit" className="w-full justify-center" disabled={submitting}>
              {submitting ? 'Verificando…' : 'Entrar'}
            </Button>
          </form>

          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="btn-tactile mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-[#4A5562] hover:text-[#122338]"
          >
            <Icon name="chevronLeft" className="h-3.5 w-3.5" />
            Volver al inicio
          </button>
        </div>
      </div>
    </main>
  )
}
