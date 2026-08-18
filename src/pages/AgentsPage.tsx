import { useState } from 'react'
import type { Agent } from '../types'
import { EmptyState } from '../components/EmptyState'
import { Badge, statusTone } from '../components/Badge'
import { CreateAgentModal } from '../components/CreateAgentModal'
import { AgentsIcon } from '../components/icons'

interface AgentsPageProps {
  agents: Agent[]
  onOpenAgent: (id: string) => void
  onCreateAgent: (input: { name: string; description: string; model: string }) => void
}

export function AgentsPage({ agents, onOpenAgent, onCreateAgent }: AgentsPageProps) {
  const [showCreate, setShowCreate] = useState(false)

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Your agents</h1>
          <p className="page-subtitle">
            The AI assistants you've built — each with its own purpose, instructions, and capabilities.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setShowCreate(true)}>
          Create agent
        </button>
      </div>

      {agents.length === 0 ? (
        <EmptyState message="No agents found for this API key." actionLabel="Create agent" onAction={() => setShowCreate(true)} />
      ) : (
        <div className="card-grid">
          {agents.map((agent) => (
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

      {showCreate && (
        <CreateAgentModal
          onClose={() => setShowCreate(false)}
          onCreate={(input) => {
            onCreateAgent(input)
            setShowCreate(false)
          }}
        />
      )}
    </div>
  )
}
