import { useState, useMemo, type CSSProperties } from 'react'
import type { Skill } from '../types'
import { EmptyState } from '../components/EmptyState'
import { SkillEditorOverlay } from '../components/SkillEditorOverlay'
import {
  SearchIcon,
  SkillsIcon,
} from '../components/icons'
import { formatRelativeTime } from '../utils/time'

interface SkillsPageProps {
  skills: Skill[]
  onCreate: (input: { display_title: string | null; files: { path: string; content: string }[] }) => Promise<Skill | void>
  onVersionSaved: (skillId: string, version: string) => void
  onDelete: (id: string) => Promise<void>
}

export function SkillsPage({ skills, onCreate, onVersionSaved, onDelete }: SkillsPageProps) {
  // 'new' opens the overlay in create mode; a skill id opens it in edit mode.
  const [editorTarget, setEditorTarget] = useState<'new' | string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [deletingId, setDeletingId] = useState<string | null>(null)

  async function handleDelete(id: string) {
    setDeletingId(id)
    try {
      await onDelete(id)
    } finally {
      setDeletingId(null)
    }
  }
  const editingSkill = editorTarget && editorTarget !== 'new' ? skills.find((s) => s.id === editorTarget) ?? null : null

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
        <button type="button" className="btn btn-primary" onClick={() => setEditorTarget('new')}>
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
          onAction={() => setEditorTarget('new')}
        />
      ) : (
        <div className="card-grid">
          {filteredSkills.map((skill) => (
            <div
              key={skill.id}
              className="card"
              style={{ cursor: 'pointer' }}
              onClick={() => setEditorTarget(skill.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') setEditorTarget(skill.id)
              }}
            >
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
                  <span className="meta-label">Version</span> {skill.latestVersion ?? '—'}
                </span>
              </div>
              <div className="card-footer">
                <span className="mini-list-time">Updated {formatRelativeTime(skill.updated_at)}</span>
                <button
                  type="button"
                  className="link-btn link-btn-danger"
                  disabled={deletingId === skill.id}
                  onClick={(e) => {
                    e.stopPropagation()
                    handleDelete(skill.id)
                  }}
                >
                  {deletingId === skill.id ? 'Deleting…' : 'Delete'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {editorTarget && (
        <SkillEditorOverlay
          mode={editorTarget === 'new' ? 'create' : 'edit'}
          skill={editingSkill}
          onClose={() => setEditorTarget(null)}
          onCreate={onCreate}
          onVersionSaved={onVersionSaved}
        />
      )}
    </div>
  )
}
