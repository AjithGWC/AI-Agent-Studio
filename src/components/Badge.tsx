interface BadgeProps {
  label: string
  tone?: 'neutral' | 'positive' | 'warning' | 'danger'
}

export function Badge({ label, tone = 'neutral' }: BadgeProps) {
  return <span className={`badge badge-${tone}`}>{label}</span>
}

export function statusTone(status: string): BadgeProps['tone'] {
  switch (status) {
    case 'Active':
      return 'positive'
    case 'Draft':
      return 'warning'
    case 'Archived':
    case 'Locked':
      return 'danger'
    default:
      return 'neutral'
  }
}
