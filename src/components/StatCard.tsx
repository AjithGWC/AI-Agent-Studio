import type { CSSProperties } from 'react'
import { AgentsIcon, FilesIcon, SkillsIcon, VaultsIcon } from './icons'

interface StatCardProps {
  label: string
  value: number
}

const ICONS: Record<string, typeof AgentsIcon> = {
  Agents: AgentsIcon,
  Capabilities: SkillsIcon,
  Files: FilesIcon,
  Credentials: VaultsIcon,
}

const ACCENTS: Record<string, string> = {
  Agents: 'accent',
  Capabilities: 'violet',
  Files: 'teal',
  Credentials: 'rose',
}

export function StatCard({ label, value }: StatCardProps) {
  const Icon = ICONS[label]
  const accent = ACCENTS[label] ?? 'accent'

  return (
    <div
      className="stat-card"
      style={{ '--stat-accent': `var(--${accent})`, '--icon-accent': `var(--${accent})` } as CSSProperties}
    >
      <div className="stat-card-top">
        <span className="stat-label">{label}</span>
        {Icon && (
          <span className="icon-chip">
            <Icon />
          </span>
        )}
      </div>
      <span className="stat-value">{value}</span>
    </div>
  )
}
