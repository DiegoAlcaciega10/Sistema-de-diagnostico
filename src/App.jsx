import { lazy, Suspense, useCallback, useState } from 'react'
import SessionExpiryBanner from './components/layout/SessionExpiryBanner'
import TopNavbar from './components/layout/TopNavbar'
import { ROLES } from './data/mockData'
import { useAuth } from './hooks/useAuth'
import { useDiagnosisStore } from './hooks/useDiagnosisStore'
import AdminDashboard from './pages/AdminDashboard'
import LandingPage from './pages/LandingPage'
import LoginPage from './pages/LoginPage'
import TeacherDashboard from './pages/TeacherDashboard'

const LowPolyAstBackdrop = lazy(() => import('./components/visuals/LowPolyAstBackdrop'))

export default function App() {
  const store = useDiagnosisStore()
  const auth = useAuth()
  const [view, setView] = useState('landing')
  const [adminTab, setAdminTab] = useState(null)
  const [selectedGroupId, setSelectedGroupId] = useState(store.groups[0]?.id)

  // La ruta inicial es pública, pero una sesión restaurada siempre abre el
  // espacio del rol correspondiente en vez de mostrar el formulario de acceso.
  const resolvedView =
    !auth.isRestoring && auth.user && (view === 'landing' || view === 'login')
      ? auth.user.role === ROLES.ADMIN
        ? 'admin'
        : 'teacher'
      : view

  const activeGroup = store.groups.find((group) => group.id === selectedGroupId) ?? store.groups[0]
  const breadcrumb =
    resolvedView === 'teacher'
      ? ['docente', `NRC-${activeGroup?.nrc ?? '…'}-${activeGroup?.subject?.split(' ')[0] ?? 'POO'}`]
      : resolvedView === 'admin'
        ? ['admin', 'gobernanza']
        : resolvedView === 'login'
          ? ['acceso', 'login']
          : ['sistema', 'QMOOD / Java']

  const navigate = useCallback(
    (nextView, tab) => {
      const role = auth.user?.role
      if (nextView === 'admin' && role !== ROLES.ADMIN) {
        setView('login')
        return
      }
      if (nextView === 'teacher' && role !== ROLES.TEACHER) {
        setView('login')
        return
      }
      if (tab) setAdminTab(tab)
      setView(nextView)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    },
    [auth.user],
  )

  const handleLogin = async (email, password) => {
    const account = await auth.login(email, password)
    if (!account) return false
    setAdminTab(null)
    setView(account.role === ROLES.ADMIN ? 'admin' : 'teacher')
    window.scrollTo({ top: 0, behavior: 'smooth' })
    return true
  }

  const handleLogout = async () => {
    await auth.logout()
    setAdminTab(null)
    setView('landing')
  }

  const renderView = () => {
    if (auth.isRestoring) {
      return <p className="px-4 py-16 text-center text-sm text-[#10303f]">Verificando la sesión…</p>
    }
    // También se muestra el ingreso si la sesión expira dentro de un panel protegido.
    if (resolvedView === 'login' || ((resolvedView === 'admin' || resolvedView === 'teacher') && !auth.user)) {
      return <LoginPage onLogin={handleLogin} error={auth.error} onNavigate={navigate} />
    }
    if (resolvedView === 'admin' && auth.user?.role === ROLES.ADMIN) {
      return (
        <AdminDashboard
          key={adminTab ?? 'default'}
          store={store}
          currentUser={auth.user}
          initialTab={adminTab}
          selectedGroupId={selectedGroupId}
          onSelectGroup={setSelectedGroupId}
        />
      )
    }
    if (resolvedView === 'teacher' && auth.user?.role === ROLES.TEACHER) {
      return (
        <TeacherDashboard
          store={store}
          currentUser={auth.user}
          selectedGroupId={selectedGroupId}
          onSelectGroup={setSelectedGroupId}
        />
      )
    }
    return <LandingPage onNavigate={navigate} />
  }

  return (
    <div className="relative flex min-h-dvh flex-col">
      <Suspense fallback={null}>
        <LowPolyAstBackdrop variant={auth.user ? 'panel' : 'public'} />
      </Suspense>
      <div className="relative z-10 flex min-h-dvh flex-col">
        <TopNavbar user={auth.user} breadcrumb={breadcrumb} onNavigate={navigate} onLogout={handleLogout} />
        {auth.user && auth.isExpiringSoon ? (
          <SessionExpiryBanner expiresAt={auth.expiresAt} onRenew={auth.renew} />
        ) : null}
        <div className="flex-1">{renderView()}</div>
        <footer className="border-t border-slate-200/80 bg-white/70 backdrop-blur-sm">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 text-[11px] text-[#10303f]/80 sm:px-6 lg:px-8">
            <p>Prototipo académico · estimaciones pedagógicas, no calificaciones.</p>
            <p className="font-mono text-[#1f9eb3]">QMOOD L3/L12 · OQI · TDPI · Java AST · datos simulados en esta fase</p>
          </div>
        </footer>
      </div>
    </div>
  )
}
