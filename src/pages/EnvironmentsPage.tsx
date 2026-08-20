import { useState } from 'react'
import type { CSSProperties } from 'react'
import type { Environment } from '../types'
import { EmptyState } from '../components/EmptyState'
import { EnvironmentModal } from '../components/EnvironmentModal'
import { EnvironmentsIcon } from '../components/icons'
import { formatRelativeTime } from '../utils/time'

interface EnvironmentsPageProps {
  environments: Environment[]
  onCreate: (input: { name: string; description?: string }) => void
}

export function EnvironmentsPage({ environments, onCreate }: EnvironmentsPageProps) {
  const [showCreate, setShowCreate] = useState(false)

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Workspaces</h1>
          <p className="page-subtitle">Runtime settings and configuration contexts for your agents.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setShowCreate(true)}>
          Add workspace
        </button>
      </div>

      {environments.length === 0 ? (
        <EmptyState message="No workspaces configured." actionLabel="Add workspace" onAction={() => setShowCreate(true)} />
      ) : (
        <div className="card-grid">
          {environments.map((env) => (
            <div key={env.id} className="card">
              <div className="card-top">
                <div className="card-title-group">
                  <span className="icon-chip icon-chip-sm" style={{ '--icon-accent': 'var(--blue)' } as CSSProperties}>
                    <EnvironmentsIcon />
                  </span>
                  <h3>{env.name}</h3>
                </div>
              </div>
              <div className="card-meta">
                <span>
                  <span className="meta-label">Scope</span> {env.type}
                </span>
              </div>
              <div className="card-footer">
                <span className="mini-list-time">Updated {formatRelativeTime(env.updated_at)}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {showCreate && (
        <EnvironmentModal
          title="Add workspace"
          submitLabel="Add workspace"
          onClose={() => setShowCreate(false)}
          onSubmit={(input) => {
            onCreate(input)
            setShowCreate(false)
          }}
        />
      )}
    </div>
  )
}
