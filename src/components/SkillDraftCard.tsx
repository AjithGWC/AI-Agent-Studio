import type { CSSProperties } from 'react'
import { SkillsIcon } from './icons'

interface SkillDraftCardProps {
  title: string
  fileCount: number
  onClick: () => void
}

// A capability the copilot just drafted, not yet created — distinct from the
// generic draft bubble so it reads as "needs your review" rather than
// "already applied", and from the attach_skill suggestion chip since this one
// doesn't exist in the library yet.
export function SkillDraftCard({ title, fileCount, onClick }: SkillDraftCardProps) {
  return (
    <button type="button" className="builder-skill-draft-card" onClick={onClick}>
      <span className="icon-chip icon-chip-sm" style={{ '--icon-accent': 'var(--positive)' } as CSSProperties}>
        <SkillsIcon />
      </span>
      <span className="builder-skill-draft-card-body">
        <span className="builder-skill-draft-card-label">Capability drafted</span>
        <span className="builder-skill-draft-card-title">{title}</span>
        <span className="builder-skill-draft-card-meta">
          {fileCount} file{fileCount === 1 ? '' : 's'} · click to review & create
        </span>
      </span>
    </button>
  )
}
