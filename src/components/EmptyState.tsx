import type { ReactNode } from 'react'
import { BrainIcon } from './icons'

interface EmptyStateProps {
  message: string
  actionLabel?: string
  onAction?: () => void
  icon?: ReactNode
}

export function EmptyState({ message, actionLabel, onAction, icon }: EmptyStateProps) {
  return (
    <div className="empty-state">
      <div className="empty-state-icon">
        {icon ?? <BrainIcon size="lg" />}
      </div>
      <p className="empty-state-message">{message}</p>
      {actionLabel && onAction && (
        <button type="button" className="btn btn-secondary btn-shimmer" onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  )
}
