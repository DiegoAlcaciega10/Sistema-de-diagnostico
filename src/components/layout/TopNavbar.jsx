import { ROLES } from '../../data/mockData'
import Icon from '../ui/Icon'

export default function TopNavbar({ user, breadcrumb = [], onNavigate, onOpenPanel, onLogout }) {
  const roleLabel = user?.role === ROLES.ADMIN ? 'Administrador' : 'Docente'

  return (
    <header className="sticky top-0 z-30 bg-black text-white">
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-5">
          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="btn-tactile group flex shrink-0 items-center gap-0.5 text-left"
            aria-label="Ir al inicio"
          >
            <span className="font-[Archivo] text-[20px] font-extrabold tracking-[-0.04em] text-white">QM</span>
            <span
              className="mx-0.5 inline-block h-[13px] w-[26px] rounded-full border-[2.5px] border-white transition-colors duration-200 group-hover:border-[#2952FF]"
              aria-hidden="true"
            />
            <span className="font-[Plus_Jakarta_Sans] text-[20px] font-light tracking-[-0.02em] text-white/90">
              Lab
            </span>
          </button>

          {breadcrumb.length > 0 ? (
            <>
              <span className="hidden h-4 w-px bg-white/15 md:block" aria-hidden="true" />
              <ol className="hidden min-w-0 items-center gap-2 md:flex">
                {breadcrumb.map((item, index) => (
                  <li key={`${item}-${index}`} className="flex shrink-0 items-center gap-2">
                    <span
                      className={`truncate text-xs ${
                        index === breadcrumb.length - 1 ? 'font-medium text-white' : 'text-zinc-400'
                      }`}
                    >
                      {item}
                    </span>
                    {index < breadcrumb.length - 1 ? (
                      <span className="text-zinc-600" aria-hidden="true">/</span>
                    ) : null}
                  </li>
                ))}
              </ol>
            </>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-3">
          {user ? (
            <>
              <span className="hidden items-center gap-2 text-xs text-zinc-300 lg:flex">
                <span className="font-medium text-zinc-400">{roleLabel}</span>
                <span className="text-zinc-600" aria-hidden="true">·</span>
                <span className="max-w-36 truncate font-medium text-white">{user.name}</span>
              </span>
              <button
                type="button"
                onClick={onOpenPanel}
                className="btn-tactile inline-flex items-center gap-1.5 rounded-full bg-[#2952FF] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#1D40D8]"
              >
                <Icon name="chart" className="h-3.5 w-3.5" />
                <span>Mi panel</span>
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="btn-tactile inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-zinc-300 hover:bg-white/10 hover:text-white"
              >
                <Icon name="logout" className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Salir</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="btn-tactile rounded-full bg-[#2952FF] px-5 py-2 text-xs font-semibold text-white hover:bg-[#1D40D8]"
            >
              Acceder
            </button>
          )}
        </div>
      </nav>
    </header>
  )
}
