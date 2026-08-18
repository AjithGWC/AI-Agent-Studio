import { useState } from 'react'
import type { Environment } from '../types'
import { EmptyState } from '../components/EmptyState'
import { EnvironmentModal } from '../components/EnvironmentModal'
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
          <h1>Environments</h1>
          <p className="page-subtitle">Runtime settings and configuration contexts for your agents.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setShowCreate(true)}>
          Add environment
        </button>
      </div>

      {environments.length === 0 ? (
        <EmptyState message="No environments configured." actionLabel="Add environment" onAction={() => setShowCreate(true)} />
      ) : (
        <div className="card-grid">
          {environments.map((env) => (
            <div key={env.id} className="card">
              <div className="card-top">
                <h3>{env.name}</h3>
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
          title="Add environment"
          submitLabel="Add environment"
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
