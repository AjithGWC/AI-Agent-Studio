import { useState } from 'react'
import type { Agent, Session, Skill } from '../types'
import { Badge, statusTone } from '../components/Badge'
import { EmptyState } from '../components/EmptyState'
import { ChevronLeftIcon } from '../components/icons'

interface AgentDetailPageProps {
  agent: Agent
  skills: Skill[]
  sessions: Session[]
  onBack: () => void
  onSave: (agent: Agent) => void
  onDelete: (id: string) => void
  onRun: (id: string) => void
}

export function AgentDetailPage({ agent, skills, sessions, onBack, onSave, onDelete, onRun }: AgentDetailPageProps) {
  const [instructions, setInstructions] = useState(agent.instructions ?? '')
  const [showLogs, setShowLogs] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const attachedSkills = skills.filter((skill) => agent.skillIds.includes(skill.id))
  const isDirty = instructions !== (agent.instructions ?? '')

  return (
    <div className="page">
      <button type="button" className="back-link" onClick={onBack}>
        <ChevronLeftIcon /> Back to agents
      </button>

      <div className="page-header">
        <div>
          <h1>Agent details</h1>
          <p className="page-subtitle">{agent.name}</p>
        </div>
        <div className="button-row">
          <button type="button" className="btn btn-secondary" onClick={() => setShowLogs(true)}>
            View logs
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => onRun(agent.id)}>
            Run
          </button>
          <button type="button" className="btn btn-danger" onClick={() => setConfirmDelete(true)}>
            Delete
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={!isDirty}
            onClick={() => onSave({ ...agent, instructions })}
          >
            Save
          </button>
        </div>
      </div>

      <div className="detail-grid">
        <section className="panel">
          <label className="field-label">Name</label>
          <p className="detail-static-value">{agent.name}</p>

          <label className="field-label">Description</label>
          <p className="detail-static-value">{agent.description || 'No description yet.'}</p>

          <div className="field-row">
            <div>
              <label className="field-label">Model</label>
              <p className="detail-static-value">{agent.model}</p>
            </div>
            <div>
              <label className="field-label">Version</label>
              <p className="detail-static-value">v{agent.version}</p>
            </div>
            <div>
              <label className="field-label">Status</label>
              <Badge label={agent.status} tone={statusTone(agent.status)} />
            </div>
          </div>

          <label className="field-label" htmlFor="detail-instructions">
            Instructions / system prompt
          </label>
          <textarea
            id="detail-instructions"
            className="text-input mono"
            rows={8}
            placeholder="No instructions added yet."
            value={instructions}
            onChange={(event) => setInstructions(event.target.value)}
          />
        </section>

        <section className="panel">
          <div className="panel-header">
            <h2>Associated capabilities</h2>
          </div>
          {attachedSkills.length === 0 ? (
            <EmptyState message="No capabilities attached." />
          ) : (
            <ul className="mini-list">
              {attachedSkills.map((skill) => (
                <li key={skill.id} className="mini-list-item">
                  <div>
                    <div className="mini-list-title">{skill.display_title}</div>
                    <div className="mini-list-subtitle">{skill.source}</div>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <div className="panel-header panel-header-spaced">
            <h2>Recent sessions</h2>
          </div>
          {sessions.length === 0 ? (
            <EmptyState message="No sessions yet." />
          ) : (
            <ul className="mini-list">
              {sessions.map((session) => (
                <li key={session.id} className="mini-list-item">
                  <div>
                    <div className="mini-list-title">{session.id}</div>
                  </div>
                  <Badge
                    label={session.status}
                    tone={
                      session.status.toLowerCase() === 'failed'
                        ? 'danger'
                        : session.status.toLowerCase() === 'running'
                          ? 'warning'
                          : 'positive'
                    }
                  />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {confirmDelete && (
        <div className="modal-overlay" onClick={() => setConfirmDelete(false)}>
          <div className="modal modal-small" onClick={(event) => event.stopPropagation()}>
            <div className="modal-header">
              <h2>Delete this agent?</h2>
            </div>
            <p>This action can't be undone.</p>
            <div className="modal-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setConfirmDelete(false)}>
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => {
                  onDelete(agent.id)
                  setConfirmDelete(false)
                }}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {showLogs && (
        <div className="modal-overlay" onClick={() => setShowLogs(false)}>
          <div className="modal" onClick={(event) => event.stopPropagation()}>
            <div className="modal-header">
              <h2>Logs — {agent.name}</h2>
              <button type="button" className="modal-close" onClick={() => setShowLogs(false)} aria-label="Close">
                ×
              </button>
            </div>
            {sessions.length === 0 ? (
              <EmptyState message="No sessions yet." />
            ) : (
              <pre className="log-view">
                {sessions
                  .map((session) => `[${session.started_at}] session ${session.id} — ${session.status}`)
                  .join('\n')}
              </pre>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
