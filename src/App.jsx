import { useCallback, useEffect, useState } from 'react'
import SessionExpiryBanner from './components/layout/SessionExpiryBanner'
import TopNavbar from './components/layout/TopNavbar'
import { ROLES } from './data/mockData'
import { useAuth } from './hooks/useAuth'
import { useDiagnosisStore } from './hooks/useDiagnosisStore'
import { useHashRoute } from './hooks/useHashRoute'
import AdminDashboard from './pages/AdminDashboard'
import LandingPage from './pages/LandingPage'
import LoginPage from './pages/LoginPage'
import TeacherDashboard from './pages/TeacherDashboard'

export default function App() {
 const auth = useAuth()
 const store = useDiagnosisStore(auth.user)
 const { view, tab: adminTab, goTo } = useHashRoute()
 const [chosenGroupId, setSelectedGroupId] = useState(null)

 // Los grupos llegan del backend: si no se eligió uno (o ya no existe) se usa el primero.
 const activeGroup = store.groups.find((group) => group.id === chosenGroupId) ?? store.groups[0]
 const selectedGroupId = activeGroup?.id
 const breadcrumb =
  view === 'teacher'
   ? ['docente', `NRC-${activeGroup?.nrc ?? '—'}-${activeGroup?.subject?.split(' ')[0] ?? 'POO'}`]
   : view === 'admin'
    ? ['admin', 'gobernanza']
    : view === 'login'
     ? ['acceso', 'login']
     : ['sistema', 'QMOOD / Java']

 const homeView = auth.user?.role === ROLES.ADMIN ? 'admin' : 'teacher'

 // Con sesión iniciada, la pantalla de ingreso y los paneles de otro rol llevan al panel propio.
 // Mientras se verifica la sesión guardada no se redirige: así una pestaña nueva no pide ingresar otra vez.
 useEffect(() => {
  if (auth.isRestoring || !auth.user) return
  const wrongPanel = (view === 'admin' || view === 'teacher') && view !== homeView
  if (view === 'login' || wrongPanel) goTo(homeView, null, { replace: true })
 }, [auth.isRestoring, auth.user, view, homeView, goTo])

 const navigate = useCallback(
  (nextView, tab) => {
   // «login» o un panel sin sesión muestran el ingreso; con sesión, el efecto anterior redirige.
   goTo(nextView, tab ?? null)
   window.scrollTo({ top: 0, behavior: 'smooth' })
  },
  [goTo],
 )

 const handleLogin = async (email, password) => {
  const account = await auth.login(email, password)
  if (!account) return false
  const target = account.role === ROLES.ADMIN ? 'admin' : 'teacher'
  // Si se pidió el panel de este rol (p. ej. #/admin/cuentas) se respeta la pestaña.
  goTo(target, view === target ? adminTab : null, { replace: true })
  window.scrollTo({ top: 0, behavior: 'smooth' })
  return true
 }

 const handleLogout = async () => {
  await auth.logout()
  goTo('landing', null, { replace: true })
 }

 const renderView = () => {
  if (auth.isRestoring) {
   return <p className="px-4 py-24 text-center text-[11px] font-semibold uppercase tracking-[0.12em] text-[#4A5562]">Verificando la sesión…</p>
  }
  // También se muestra el ingreso si la sesión expira dentro de un panel protegido.
  if (view === 'login' || ((view === 'admin' || view === 'teacher') && !auth.user)) {
   return <LoginPage onLogin={handleLogin} error={auth.error} onNavigate={navigate} />
  }
  if (view === 'admin' && auth.user?.role === ROLES.ADMIN) {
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
  if (view === 'teacher' && auth.user?.role === ROLES.TEACHER) {
   return (
    <TeacherDashboard
     store={store}
     currentUser={auth.user}
     selectedGroupId={selectedGroupId}
     onSelectGroup={setSelectedGroupId}
    />
   )
  }
  return <LandingPage onNavigate={navigate} isAuthenticated={Boolean(auth.user)} onOpenPanel={() => navigate(homeView)} />
 }

 return (
  <div className="min-h-dvh bg-white text-[#122338]">
   <div className="flex min-h-dvh flex-col">
    {/* Saltar al contenido: botón (no enlace #) porque la navegación usa el hash de la URL. */}
    <button
     type="button"
     onClick={() => document.getElementById('contenido')?.focus()}
     className="sr-only z-50 bg-[#0E0E0E] px-4 py-2 text-sm font-semibold text-white focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
    >
     Saltar al contenido
    </button>
    <TopNavbar
     user={auth.user}
     breadcrumb={breadcrumb}
     onNavigate={navigate}
     onOpenPanel={() => navigate(homeView)}
     onLogout={handleLogout}
    />
    {auth.user && auth.isExpiringSoon ? (
     <SessionExpiryBanner expiresAt={auth.expiresAt} onRenew={auth.renew} />
    ) : null}
    <div id="contenido" tabIndex={-1} className="flex-1 focus:outline-none">
     {renderView()}
    </div>
    <footer className="border-t border-[rgba(18,35,56,0.08)] bg-white">
     <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-6 text-[11px] sm:px-6 lg:flex-row lg:items-end lg:justify-between lg:px-8">
      <div>
       <p className="font-[Archivo] text-[12px] font-bold uppercase tracking-[0.08em] text-[#122338]">
        QMOOD <span className="text-[#D87A4A]">Lab</span>
       </p>
       <p className="mt-1 text-[#4A5562]">Prototipo académico · estimaciones pedagógicas, no calificaciones.</p>
      </div>
      <p className="font-mono text-[10px] tracking-[0.04em] text-[#4A5562]">
       QMOOD L3/L12 · OQI · TDPI · Java AST · SonarCloud · PostgreSQL
      </p>
     </div>
    </footer>
   </div>
  </div>
 )
}
