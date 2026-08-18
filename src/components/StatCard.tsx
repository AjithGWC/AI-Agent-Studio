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

export function StatCard({ label, value }: StatCardProps) {
  const Icon = ICONS[label]

  return (
    <div className="stat-card">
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
