import { useState, useMemo, type CSSProperties } from 'react'
import type { Agent, AgentConnector, AttachedSkill, FileAsset, Skill, Vault } from '../types'
import { EmptyState } from '../components/EmptyState'
import { Badge, statusTone } from '../components/Badge'
import {
  ActivityIcon,
  AgentsIcon,
  FilesIcon,
  SearchIcon,
  SkillsIcon,
  VaultsIcon,
} from '../components/icons'
import { QuantumWaveVisualizer } from '../components/QuantumWaveVisualizer'
import { AgentBuilderPage } from './AgentBuilderPage'

interface DashboardPageProps {
  agents: Agent[]
  skills: Skill[]
  files: FileAsset[]
  vaults: Vault[]
  toolOptions: string[]
  onCreateAgent: (input: {
    name: string
    description: string
    model: string
    skills: AttachedSkill[]
    connectors: AgentConnector[]
    instructions: string
    enabledTools: string[]
  }) => Promise<void>
  onCreateSkillBundle?: (input: { display_title: string | null; files: { path: string; content: string }[] }) => Promise<Skill | void>
  onSkillVersionSaved?: (skillId: string, version: string) => void
  onOpenAgent: (id: string) => void
  onViewAllAgents: () => void
}

export function DashboardPage({
  agents,
  skills,
  files,
  vaults,
  toolOptions,
  onCreateAgent,
  onCreateSkillBundle,
  onSkillVersionSaved,
  onOpenAgent,
  onViewAllAgents,
}: DashboardPageProps) {
  const [searchQuery, setSearchQuery] = useState('')

  const activeCount = agents.filter((a) => a.status === 'Active').length

  const filteredAgents = useMemo(() => {
    return agents.filter((agent) => {
      const q = searchQuery.toLowerCase()
      const desc = (agent.description ?? '').toLowerCase()
      return (
        agent.name.toLowerCase().includes(q) ||
        desc.includes(q) ||
        agent.model.toLowerCase().includes(q)
      )
    })
  }, [agents, searchQuery])

  return (
    <div className="page dashboard-page">
      <div className="dashboard-hero">
        <div className="dashboard-hero-glow" />
        <div className="eyebrow" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span><span className="dot-live" /> LIVE AUTONOMOUS WORKSPACE</span>
          <QuantumWaveVisualizer size="sm" accent="indigo" bars={5} />
        </div>
        <h1>Build your next agent</h1>
        <p className="page-subtitle">
          Assemble capabilities and connectors onto a core, then bring it to life — right here.
        </p>

        <div className="stat-row">
          <div className="stat-chip stat-chip-accent">
            <div className="stat-chip-top">
              <span className="stat-chip-num">{agents.length}</span>
              <span className="icon-chip icon-chip-sm" style={{ '--icon-accent': 'var(--accent)' } as CSSProperties}>
                <AgentsIcon />
              </span>
            </div>
            <span className="stat-chip-label">Agents</span>
          </div>

          {/* <div className="stat-chip stat-chip-positive">
            <div className="stat-chip-top">
              <span className="stat-chip-num">{activeCount}</span>
              <span className="icon-chip icon-chip-sm" style={{ '--icon-accent': 'var(--positive)' } as CSSProperties}>
                <ActivityIcon />
              </span>
            </div>
            <span className="stat-chip-label">Active</span>
          </div> */}

          <div className="stat-chip stat-chip-violet">
            <div className="stat-chip-top">
              <span className="stat-chip-num">{skills.length}</span>
              <span className="icon-chip icon-chip-sm" style={{ '--icon-accent': 'var(--violet)' } as CSSProperties}>
                <SkillsIcon />
              </span>
            </div>
            <span className="stat-chip-label">Capabilities</span>
          </div>

          <div className="stat-chip stat-chip-teal">
            <div className="stat-chip-top">
              <span className="stat-chip-num">{files.length}</span>
              <span className="icon-chip icon-chip-sm" style={{ '--icon-accent': 'var(--teal)' } as CSSProperties}>
                <FilesIcon />
              </span>
            </div>
            <span className="stat-chip-label">Files</span>
          </div>

          <div className="stat-chip stat-chip-rose">
            <div className="stat-chip-top">
              <span className="stat-chip-num">{vaults.length}</span>
              <span className="icon-chip icon-chip-sm" style={{ '--icon-accent': 'var(--rose)' } as CSSProperties}>
                <VaultsIcon />
              </span>
            </div>
            <span className="stat-chip-label">Credential stores</span>
          </div>
        </div>
      </div>

      <AgentBuilderPage
        mode="create"
        agent={null}
        skills={skills}
        toolOptions={toolOptions}
        sessions={[]}
        embedded
        onCreate={onCreateAgent}
        onCreateSkillBundle={onCreateSkillBundle}
        onSkillVersionSaved={onSkillVersionSaved}
      />

      <div className="section-head">
        <div>
          <h2>Your agents</h2>
          <p className="page-subtitle">Every card is a live core — click through to its own assembly canvas.</p>
        </div>

        <div className="filter-search-toolbar">
          <div className="search-input-wrap">
            <SearchIcon size="sm" />
            <input
              type="text"
              placeholder="Search agents…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="search-input"
            />
          </div>

          {agents.length > 0 && (
            <button type="button" className="btn btn-secondary" onClick={onViewAllAgents}>
              View all →
            </button>
          )}
        </div>
      </div>

      {filteredAgents.length === 0 ? (
        <EmptyState
          message={
            searchQuery
              ? 'No matching agents found.'
              : 'No agents yet — build your first one above.'
          }
        />
      ) : (
        <div className="card-grid">
          {filteredAgents.map((agent) => (
            <button
              key={agent.id}
              type="button"
              className="card agent-card"
              onClick={() => onOpenAgent(agent.id)}
            >
              <div className="card-top">
                <div className="card-title-group">
                  <span className="icon-chip icon-chip-sm">
                    <AgentsIcon />
                  </span>
                  <h3>{agent.name}</h3>
                </div>
                <Badge label={agent.status} tone={statusTone(agent.status)} />
              </div>
              <p className="card-description">{agent.description || 'No description yet.'}</p>
              <div className="card-meta">
                <span>
                  <span className="meta-label">Model</span> {agent.model}
                </span>
                <span>
                  <span className="meta-label">Version</span> v{agent.version}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
