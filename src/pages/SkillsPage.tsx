import { useState } from 'react'
import type { Skill } from '../types'
import { EmptyState } from '../components/EmptyState'
import { CreateSkillModal } from '../components/CreateSkillModal'
import { formatRelativeTime } from '../utils/time'

interface SkillsPageProps {
  skills: Skill[]
  onCreate: (input: { display_title: string; content: string }) => void
  onDelete: (id: string) => void
}

export function SkillsPage({ skills, onCreate, onDelete }: SkillsPageProps) {
  const [showCreate, setShowCreate] = useState(false)

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Your skills</h1>
          <p className="page-subtitle">
            Reusable know-how you can teach any agent — a set of instructions and reference material it can draw on
            whenever it's relevant.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setShowCreate(true)}>
          Create skill
        </button>
      </div>

      {skills.length === 0 ? (
        <EmptyState message="No skills yet." actionLabel="Create skill" onAction={() => setShowCreate(true)} />
      ) : (
        <div className="card-grid">
          {skills.map((skill) => (
            <div key={skill.id} className="card">
              <div className="card-top">
                <h3>{skill.display_title}</h3>
              </div>
              <div className="card-meta">
                <span>
                  <span className="meta-label">Source</span> {skill.source || 'Unknown'}
                </span>
                <span>
                  <span className="meta-label">ID</span> {skill.id}
                </span>
              </div>
              <div className="card-footer">
                <span className="mini-list-time">Updated {formatRelativeTime(skill.updated_at)}</span>
                <button type="button" className="link-btn link-btn-danger" onClick={() => onDelete(skill.id)}>
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showCreate && (
        <CreateSkillModal
          onClose={() => setShowCreate(false)}
          onCreate={(input) => {
            onCreate(input)
            setShowCreate(false)
          }}
        />
      )}
    </div>
  )
}
