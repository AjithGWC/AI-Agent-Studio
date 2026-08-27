import { useEffect, useMemo, useState } from 'react'
import { Provider } from 'react-redux'
import './App.css'
import { store } from './store/store'
import { useAppSelector } from './store/hooks'
import { useApiKey } from './store/apiKeySlice'
import { useAnyModalOpen } from './store/modalVisibilitySlice'
import { NeuralSynapseBackground } from './components/NeuralSynapseBackground'
import { LoadingScreen } from './components/LoadingScreen'
import { Navbar } from './components/Navbar'
import { ConnectPage } from './pages/ConnectPage'
import { DashboardPage } from './pages/DashboardPage'
import { AgentsPage } from './pages/AgentsPage'
import { AgentBuilderPage } from './pages/AgentBuilderPage'
import { SkillsPage } from './pages/SkillsPage'
import { FilesPage } from './pages/FilesPage'
import { EnvironmentsPage } from './pages/EnvironmentsPage'
import { VaultsPage } from './pages/VaultsPage'
import { UsersPage } from './pages/UsersPage'
import { AuditLogPage } from './pages/AuditLogPage'
import { SettingsPage } from './pages/SettingsPage'
import { api, ApiError, hasActiveSession } from './api/client'
import { mapAgent, mapEnvironment, mapFile, mapSession, mapSkill, mapVault } from './api/mappers'
import type { Agent, AgentConnector, AttachedSkill, Environment, FileAsset, Session, Skill, Vault, ViewName } from './types'

function Workspace() {
  const { disconnect } = useApiKey()
  const anyModalOpen = useAnyModalOpen()
  const [view, setView] = useState<ViewName>('dashboard')
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null)
  const [builderMode, setBuilderMode] = useState<'create' | 'edit'>('create')

  const [agents, setAgents] = useState<Agent[]>([])
  const [skills, setSkills] = useState<Skill[]>([])
  const [files, setFiles] = useState<FileAsset[]>([])
  const [environments, setEnvironments] = useState<Environment[]>([])
  const [vaults, setVaults] = useState<Vault[]>([])
  const [agentSessions, setAgentSessions] = useState<Record<string, Session[]>>({})
  const [toolOptions, setToolOptions] = useState<string[]>([])

  const [loading, setLoading] = useState(true)
  const [loadingAgentDetail, setLoadingAgentDetail] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    async function loadAll() {
      setLoading(true)
      setError(null)
      try {
        const [agentsRes, skillsRes, filesRes, environmentsRes, vaultsRes, toolOptionsRes] = await Promise.all([
          api.agents.list(),
          api.skills.list(),
          api.files.list(),
          api.environments.list(),
          api.vaults.list(),
          api.agents.toolOptions(),
        ])
        if (cancelled) return

        setToolOptions(toolOptionsRes.tools)
        setAgents(agentsRes.agents.map((a) => mapAgent(a, toolOptionsRes.tools)))
        setSkills(skillsRes.skills.map(mapSkill))
        setFiles(filesRes.files.map(mapFile))
        setEnvironments(environmentsRes.environments.map(mapEnvironment))

        const vaultsWithCounts = await Promise.all(
          vaultsRes.vaults.map(async (v) => {
            try {
              const creds = await api.vaults.credentials(v.id)
              return mapVault(v, creds.credentials.length)
            } catch {
              return mapVault(v, null)
            }
          }),
        )
        if (!cancelled) setVaults(vaultsWithCounts)
      } catch (err) {
        if (!cancelled) setError(err instanceof ApiError ? err.message : 'Failed to load workspace data.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadAll()
    return () => {
      cancelled = true
    }
  }, [])

  const selectedAgent = useMemo(() => agents.find((a) => a.id === selectedAgentId) ?? null, [agents, selectedAgentId])

  function goTo(nextView: ViewName) {
    if (!hasActiveSession()) {
      disconnect()
      return
    }
    setView(nextView)
  }

  function openNewAgentBuilder() {
    setSelectedAgentId(null)
    setBuilderMode('create')
    setView('agent-builder')
  }

  async function openAgent(id: string) {
    setSelectedAgentId(id)
    setBuilderMode('edit')
    setView('agent-builder')
    setLoadingAgentDetail(true)
    try {
      const [detail, sessionsRes] = await Promise.all([api.agents.get(id), api.sessions.list({ agentId: id })])
      setAgents((prev) => prev.map((a) => (a.id === id ? mapAgent(detail, toolOptions) : a)))
      setAgentSessions((prev) => ({ ...prev, [id]: sessionsRes.sessions.map(mapSession) }))
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load agent details.')
    } finally {
      setLoadingAgentDetail(false)
    }
  }

  async function createAgent(input: {
    name: string
    description: string
    model: string
    skills: AttachedSkill[]
    connectors: AgentConnector[]
    instructions: string
    enabledTools: string[]
  }) {
    try {
      const created = await api.agents.create({
        name: input.name,
        model: input.model,
        description: input.description || null,
        system: input.instructions || null,
        skills: input.skills.map((s) => ({ skill_id: s.id, version: s.version })),
        mcp_servers: input.connectors.map((c) => ({ name: c.name, url: c.url, type: c.type })),
        enabled_tools: input.enabledTools,
      })
      const agent = mapAgent(created, toolOptions)
      setAgents((prev) => [agent, ...prev])
      openAgent(agent.id)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to create agent.')
    }
  }

  async function saveAgent(updated: Agent) {
    try {
      const result = await api.agents.update(updated.id, {
        version: updated.version,
        system: updated.instructions,
        skills: updated.skills.map((s) => ({ skill_id: s.id, version: s.version })),
        mcp_servers: updated.connectors.map((c) => ({ name: c.name, url: c.url, type: c.type })),
        enabled_tools: updated.enabledTools,
      })
      setAgents((prev) => prev.map((a) => (a.id === updated.id ? mapAgent(result, toolOptions) : a)))
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to save agent.')
    }
  }

  async function deleteAgent(id: string) {
    try {
      await api.agents.archive(id)
      setAgents((prev) => prev.filter((a) => a.id !== id))
      setSelectedAgentId(null)
      setView('agents')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to delete agent.')
    }
  }

  async function runAgent(id: string) {
    try {
      const session = await api.sessions.create({ agent_id: id })
      setAgentSessions((prev) => ({
        ...prev,
        [id]: [mapSession(session), ...(prev[id] ?? [])],
      }))
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to start a run for this agent.')
    }
  }

  // The test-run session is created directly inside AgentBuilderPage (it
  // needs to stream the response there), so it reports back the session it
  // made rather than App.tsx creating one itself — record it against
  // whichever agent is currently open.
  function recordTestRunSession(session: Session) {
    if (!selectedAgentId) return
    setAgentSessions((prev) => ({
      ...prev,
      [selectedAgentId]: [session, ...(prev[selectedAgentId] ?? [])],
    }))
  }

  async function createSkillBundle(input: {
    display_title: string | null
    files: { path: string; content: string }[]
  }): Promise<Skill | void> {
    try {
      const result = await api.skills.create({ display_title: input.display_title, files: input.files })
      const skill: Skill = {
        id: result.skill_id,
        display_title: input.display_title ?? result.version.name,
        source: 'Manual entry',
        latestVersion: result.version.version,
        updated_at: new Date().toISOString(),
      }
      setSkills((prev) => [skill, ...prev])
      return skill
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to create skill.')
    }
  }

  function recordSkillVersionSaved(skillId: string, version: string) {
    setSkills((prev) =>
      prev.map((s) => (s.id === skillId ? { ...s, latestVersion: version, updated_at: new Date().toISOString() } : s)),
    )
  }

  async function deleteSkill(id: string) {
    try {
      await api.skills.delete(id)
      setSkills((prev) => prev.filter((s) => s.id !== id))
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to delete skill.')
    }
  }

  async function uploadFile(file: File) {
    try {
      const result = await api.files.upload(file)
      setFiles((prev) => [mapFile(result), ...prev])
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to upload file.')
    }
  }

  async function deleteFile(id: string) {
    try {
      await api.files.delete(id)
      setFiles((prev) => prev.filter((f) => f.id !== id))
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to delete file.')
    }
  }

  async function createEnvironment(input: { name: string; description?: string }) {
    try {
      const result = await api.environments.create({ name: input.name, description: input.description || null })
      setEnvironments((prev) => [mapEnvironment(result), ...prev])
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to create environment.')
    }
  }

  async function createVault(input: { name: string }) {
    try {
      const result = await api.vaults.create({ display_name: input.name })
      setVaults((prev) => [mapVault(result, 0), ...prev])
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to create vault.')
    }
  }

  async function addSecret(id: string, input: { name: string; value: string }) {
    try {
      await api.vaults.addCredential(id, {
        type: 'environment_variable',
        display_name: input.name,
        secret_name: input.name,
        secret_value: input.value,
      })
      setVaults((prev) =>
        prev.map((v) => (v.id === id ? { ...v, secretCount: (v.secretCount ?? 0) + 1, updated_at: new Date().toISOString() } : v)),
      )
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to add secret.')
    }
  }

  return (
    <div className="app-shell">
      <NeuralSynapseBackground />
      <div className="ambient-background-mesh" aria-hidden="true">
        <div className="ambient-orb ambient-orb-1" />
        <div className="ambient-orb ambient-orb-2" />
        <div className="ambient-orb ambient-orb-3" />
        <div className="ambient-grid-lines" />
      </div>

      {!anyModalOpen && <Navbar activeView={view} onNavigate={goTo} onSignOut={disconnect} />}

      <main className="app-main">
        {error && (
          <div className="api-error-banner">
            <span>{error}</span>
            <button type="button" onClick={() => setError(null)}>
              Dismiss
            </button>
          </div>
        )}

        {loading ? (
          <LoadingScreen />
        ) : (
          <>
            {view === 'dashboard' && (
              <DashboardPage
                agents={agents}
                skills={skills}
                files={files}
                vaults={vaults}
                toolOptions={toolOptions}
                onCreateAgent={createAgent}
                onCreateSkillBundle={createSkillBundle}
                onSkillVersionSaved={recordSkillVersionSaved}
                onOpenAgent={openAgent}
                onViewAllAgents={() => setView('agents')}
              />
            )}

            {view === 'agents' && <AgentsPage agents={agents} onOpenAgent={openAgent} onCreateAgent={openNewAgentBuilder} />}

            {view === 'agent-builder' && builderMode === 'edit' && selectedAgent && loadingAgentDetail && <LoadingScreen />}

            {view === 'agent-builder' && (builderMode === 'create' || selectedAgent) && !(builderMode === 'edit' && loadingAgentDetail) && (
              <AgentBuilderPage
                mode={builderMode}
                agent={builderMode === 'edit' ? selectedAgent : null}
                skills={skills}
                toolOptions={toolOptions}
                sessions={selectedAgent ? agentSessions[selectedAgent.id] ?? [] : []}
                onBack={() => setView('agents')}
                onCreate={createAgent}
                onSave={saveAgent}
                onDelete={deleteAgent}
                onRun={runAgent}
                onCreateSkillBundle={createSkillBundle}
                onSkillVersionSaved={recordSkillVersionSaved}
                onSessionCreated={recordTestRunSession}
              />
            )}

            {view === 'skills' && (
              <SkillsPage skills={skills} onCreate={createSkillBundle} onVersionSaved={recordSkillVersionSaved} onDelete={deleteSkill} />
            )}

            {view === 'files' && (
              <FilesPage
                files={files}
                onUpload={(input) => uploadFile(input.file)}
                onDelete={deleteFile}
              />
            )}

            {view === 'environments' && <EnvironmentsPage environments={environments} onCreate={createEnvironment} />}

            {view === 'vaults' && (
              <VaultsPage vaults={vaults} onCreate={createVault} onAddSecret={addSecret} />
            )}

            {view === 'users' && <UsersPage />}

            {view === 'audit' && <AuditLogPage />}

            {view === 'settings' && <SettingsPage />}
          </>
        )}
      </main>
    </div>
  )
}

function Gate() {
  const { isConnected } = useApiKey()
  return isConnected ? <Workspace /> : <ConnectPage />
}

// Syncs the `data-theme` DOM attribute from the redux theme slice — must run
// once near the app root regardless of how many components call useTheme().
function AppShell() {
  const theme = useAppSelector((state) => state.theme)
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
  }, [theme])
  return <Gate />
}

function App() {
  return (
    <Provider store={store}>
      <AppShell />
    </Provider>
  )
}

export default App
