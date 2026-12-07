import { useState } from 'react'
import AccountsPanel from '../components/admin/AccountsPanel'
import CriteriaPanel from '../components/admin/CriteriaPanel'
import PromptsPanel from '../components/admin/PromptsPanel'
import ServicesPanel from '../components/admin/ServicesPanel'
import DiagnosisWorkspace from '../components/domain/DiagnosisWorkspace'
import WorkspaceStatus from '../components/domain/WorkspaceStatus'
import PageHeader from '../components/layout/PageHeader'
import RepoTabsHeader from '../components/layout/RepoTabsHeader'
import { useAccounts } from '../hooks/useAccounts'

export default function AdminDashboard({ store, currentUser, initialTab, selectedGroupId, onSelectGroup }) {
  const [activeTab, setActiveTab] = useState(initialTab ?? 'cuentas')
  const [selectedStudent, setSelectedStudent] = useState(null)
  const [supervisionScreen, setSupervisionScreen] = useState('overview')
  // Cuentas, grupos y diagnósticos vienen del backend; el administrador ve todos los grupos.
  const accounts = useAccounts()
  const focusedSupervision = activeTab === 'supervision' && supervisionScreen !== 'overview'

  const tabs = [
    { id: 'cuentas', label: 'Cuentas y roles', icon: 'users', count: accounts.accounts.length },
    { id: 'servicios', label: 'Servicios', icon: 'server', count: store.services.length },
    { id: 'criterios', label: 'Criterios y umbrales', icon: 'settings', count: store.criteria.length },
    { id: 'prompts', label: 'Prompts de IA', icon: 'robot', count: store.prompts.length },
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
      selectedGroupId={selectedGroupId}
      onSelectGroup={onSelectGroup}
      selectedStudent={selectedStudent}
      onSelectStudent={setSelectedStudent}
      onClearStudent={() => setSelectedStudent(null)}
      onScreenChange={setSupervisionScreen}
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
    servicios: <ServicesPanel services={store.services} />,
    criterios: <CriteriaPanel criteria={store.criteria} />,
    prompts: <PromptsPanel prompts={store.prompts} />,
    supervision,
  }

  const handleTabChange = (tabId) => {
    setActiveTab(tabId)
    setSupervisionScreen('overview')
    setSelectedStudent(null)
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {focusedSupervision ? null : (
        <PageHeader
          eyebrow="Panel de administración"
          title="Gobernanza y"
          emphasis="supervisión"
          suffix="del sistema"
          description="Administre cuentas, supervise servicios, consulte los criterios QMOOD y revise diagnósticos Java sin alterarlos."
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
