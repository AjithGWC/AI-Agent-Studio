import { useState, useMemo, type CSSProperties } from 'react'
import type { Skill } from '../types'
import { EmptyState } from '../components/EmptyState'
import { CreateSkillModal } from '../components/CreateSkillModal'
import {
  SearchIcon,
  SkillsIcon,
} from '../components/icons'
import { formatRelativeTime } from '../utils/time'

interface SkillsPageProps {
  skills: Skill[]
  onCreate: (input: { display_title: string; content: string }) => void
  onDelete: (id: string) => void
}

export function SkillsPage({ skills, onCreate, onDelete }: SkillsPageProps) {
  const [showCreate, setShowCreate] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  const filteredSkills = useMemo(() => {
    return skills.filter((s) => {
      const q = searchQuery.toLowerCase()
      return s.display_title.toLowerCase().includes(q) || s.source.toLowerCase().includes(q) || s.id.toLowerCase().includes(q)
    })
  }, [skills, searchQuery])

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Your capabilities</h1>
          <p className="page-subtitle">
            Reusable know-how you can teach any agent — a set of instructions and reference material it can draw on
            whenever it's relevant.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setShowCreate(true)}>
          Create capability
        </button>
      </div>

      <div className="filter-search-toolbar">
        <div className="search-input-wrap">
          <SearchIcon size="sm" />
          <input
            type="text"
            placeholder="Search capabilities…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="search-input"
          />
        </div>
      </div>

      {filteredSkills.length === 0 ? (
        <EmptyState
          message={searchQuery ? 'No matching capabilities found.' : 'No capabilities yet.'}
          actionLabel="Create capability"
          onAction={() => setShowCreate(true)}
        />
      ) : (
        <div className="card-grid">
          {filteredSkills.map((skill) => (
            <div key={skill.id} className="card">
              <div className="card-top">
                <div className="card-title-group">
                  <span className="icon-chip icon-chip-sm" style={{ '--icon-accent': 'var(--violet)' } as CSSProperties}>
                    <SkillsIcon />
                  </span>
                  <h3>{skill.display_title}</h3>
                </div>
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
