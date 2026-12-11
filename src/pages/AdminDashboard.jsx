import AccountsPanel from '../components/admin/AccountsPanel'
import PromptsPanel from '../components/admin/PromptsPanel'
import DiagnosisWorkspace from '../components/domain/DiagnosisWorkspace'
import WorkspaceStatus from '../components/domain/WorkspaceStatus'
import PageHeader from '../components/layout/PageHeader'
import RepoTabsHeader from '../components/layout/RepoTabsHeader'
import Icon from '../components/ui/Icon'
import { useAccounts } from '../hooks/useAccounts'
import { usePromptsIA } from '../hooks/usePromptsIA'

// «Servicios» y «Criterios y umbrales» se desconectaron (09/12): eran datos de ejemplo sin uso real.
// Sus componentes siguen en components/admin por si se retoman.
const TAB_IDS = ['cuentas', 'prompts', 'supervision']

const GRAFANA_URL = (import.meta.env.VITE_GRAFANA_URL ?? 'http://localhost:3000').trim()

export default function AdminDashboard({ store, currentUser, tab, onTabChange, workspaceRoute, onWorkspaceNavigate }) {
 // La pestaña viene de la URL (#/admin/prompts): «Atrás» y recargar conservan la sección.
 const activeTab = TAB_IDS.includes(tab) ? tab : 'cuentas'
 const supervisionScreen = workspaceRoute?.screen ?? 'overview'
 // Cuentas, grupos y diagnósticos vienen del backend; el administrador ve todos los grupos.
 const accounts = useAccounts()
 const prompts = usePromptsIA()
 const focusedSupervision = activeTab === 'supervision' && supervisionScreen !== 'overview'

 const tabs = [
  { id: 'cuentas', label: 'Cuentas y roles', icon: 'users', count: accounts.accounts.length },
  { id: 'prompts', label: 'Prompts de IA', icon: 'robot', count: prompts.prompts.length },
  { id: 'supervision', label: 'Supervisión global', icon: 'eye', count: store.groups.length },
 ]

 const supervision = (
  <>
  <WorkspaceStatus status={store.status} error={store.loadError} onRetry={store.reload} />
  <DiagnosisWorkspace
   groups={store.groups}
   students={store.students}
   studentsByGroup={store.studentsByGroup}
   diagnosesByStudent={store.diagnosesByStudent}
   users={store.users}
   readOnly
   route={workspaceRoute}
   onNavigate={onWorkspaceNavigate}
  />
  </>
 )

 const panels = {
  cuentas: (
   <AccountsPanel
    users={accounts.accounts}
    status={accounts.status}
    loadError={accounts.loadError}
    onReload={accounts.reload}
    currentUser={currentUser}
    onAdd={accounts.createAccount}
    onUpdate={accounts.updateAccount}
    onToggle={accounts.setAccountActive}
    onDelete={accounts.deleteAccount}
   />
  ),
  prompts: (
   <PromptsPanel
    prompts={prompts.prompts}
    status={prompts.status}
    loadError={prompts.loadError}
    onReload={prompts.reload}
    onSave={prompts.saveVersion}
    onActivate={prompts.activate}
    onUseSystem={prompts.applySystemText}
   />
  ),
  supervision,
 }

 const handleTabChange = (tabId) => onTabChange?.(tabId)

 return (
  <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
   {focusedSupervision ? null : (
    <PageHeader
     eyebrow="Panel de administración"
     title="Gobernanza y"
     emphasis="supervisión"
     suffix="del sistema"
     description="Administre cuentas, redacte los prompts de la IA y revise diagnósticos Java sin alterarlos."
     actions={
      <a
       href={GRAFANA_URL}
       target="_blank"
       rel="noopener noreferrer"
       className="btn-tactile inline-flex items-center gap-2 rounded-full border border-[rgba(18,35,56,0.16)] bg-white px-4 py-2 text-xs font-semibold text-[#122338] hover:border-[#2952FF] hover:text-[#2952FF]"
      >
       <Icon name="activity" className="h-4 w-4 text-[#2952FF]" />
       Salud del sistema (Grafana)
       <Icon name="external" className="h-3.5 w-3.5 opacity-60" />
       <span className="sr-only">(se abre en una pestaña nueva)</span>
      </a>
     }
    />
   )}

   <div className={focusedSupervision ? '' : 'mt-6'}>
    {focusedSupervision ? (
     <div>{supervision}</div>
    ) : (
     <>
      <RepoTabsHeader tabs={tabs} activeId={activeTab} onChange={handleTabChange} label="Secciones de administración" />
      {tabs.map((tab) => (
       <div
        key={tab.id}
        role="tabpanel"
        id={`panel-${tab.id}`}
        aria-labelledby={`tab-${tab.id}`}
        hidden={activeTab !== tab.id}
        tabIndex={0}
       >
        {activeTab === tab.id ? <div className="pt-4">{panels[tab.id]}</div> : null}
       </div>
      ))}
     </>
    )}
   </div>
  </main>
 )
}
