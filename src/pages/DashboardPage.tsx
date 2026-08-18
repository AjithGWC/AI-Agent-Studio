import type { Agent, FileAsset, Skill, Vault } from '../types'
import { EmptyState } from '../components/EmptyState'
import { StatCard } from '../components/StatCard'
import { formatRelativeTime } from '../utils/time'

interface DashboardPageProps {
  agents: Agent[]
  skills: Skill[]
  files: FileAsset[]
  vaults: Vault[]
  onCreateAgent: () => void
  onOpenAgent: (id: string) => void
  onViewAllAgents: () => void
}

export function DashboardPage({ agents, skills, files, vaults, onCreateAgent, onOpenAgent, onViewAllAgents }: DashboardPageProps) {
  const activity = [
    ...agents.map((a) => ({ id: a.id, type: 'Agent' as const, name: a.name, updated_at: a.updated_at })),
    ...skills.map((s) => ({ id: s.id, type: 'Capability' as const, name: s.display_title, updated_at: s.updated_at })),
  ]
    .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
    .slice(0, 6)

  const topAgents = [...agents]
    .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
    .slice(0, 4)

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Dashboard</h1>
          <p className="page-subtitle">A real-time overview of what you've built so far.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={onCreateAgent}>
          New agent
        </button>
      </div>

      <div className="stat-grid">
        <StatCard label="Agents" value={agents.length} />
        <StatCard label="Capabilities" value={skills.length} />
        <StatCard label="Files" value={files.length} />
        <StatCard label="Credentials" value={vaults.length} />
      </div>

      <div className="panel-grid">
        <section className="panel">
          <div className="panel-header">
            <h2>Your agents</h2>
            {agents.length > 0 && (
              <button type="button" className="link-btn" onClick={onViewAllAgents}>
                Manage all
              </button>
            )}
          </div>

          {topAgents.length === 0 ? (
            <EmptyState message="No agents yet — create your first one to get started." actionLabel="New agent" onAction={onCreateAgent} />
          ) : (
            <ul className="mini-list">
              {topAgents.map((agent) => (
                <li key={agent.id} className="mini-list-item clickable" onClick={() => onOpenAgent(agent.id)}>
                  <div>
                    <div className="mini-list-title">{agent.name}</div>
                    <div className="mini-list-subtitle">{agent.model}</div>
                  </div>
                  <span className="mini-list-time">{formatRelativeTime(agent.updated_at)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="panel">
          <div className="panel-header">
            <h2>Recently updated</h2>
          </div>

          {activity.length === 0 ? (
            <EmptyState message="Nothing updated yet." />
          ) : (
            <ul className="mini-list">
              {activity.map((item) => (
                <li key={`${item.type}-${item.id}`} className="mini-list-item">
                  <div>
                    <span className={`badge badge-${item.type === 'Agent' ? 'positive' : 'neutral'}`}>{item.type}</span>
                    <span className="mini-list-title inline">{item.name}</span>
                  </div>
                  <span className="mini-list-time">{formatRelativeTime(item.updated_at)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
