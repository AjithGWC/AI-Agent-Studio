import { useState, useMemo } from 'react'
import type { Agent } from '../types'
import { EmptyState } from '../components/EmptyState'
import { Badge, statusTone } from '../components/Badge'
import {
  AgentsIcon,
  SearchIcon,
} from '../components/icons'

interface AgentsPageProps {
  agents: Agent[]
  onOpenAgent: (id: string) => void
  onCreateAgent: () => void
}

export function AgentsPage({ agents, onOpenAgent, onCreateAgent }: AgentsPageProps) {
  const [searchQuery, setSearchQuery] = useState('')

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
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Your agents</h1>
          <p className="page-subtitle">
            The AI assistants you've built — each with its own purpose, instructions, and capabilities.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={onCreateAgent}>
          Create agent
        </button>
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
      </div>

      {filteredAgents.length === 0 ? (
        <EmptyState
          message={searchQuery ? 'No matching agents found.' : 'No agents found for this API key.'}
          actionLabel="Create agent"
          onAction={onCreateAgent}
        />
      ) : (
        <div className="card-grid">
          {filteredAgents.map((agent) => (
            <button key={agent.id} type="button" className="card agent-card" onClick={() => onOpenAgent(agent.id)}>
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
