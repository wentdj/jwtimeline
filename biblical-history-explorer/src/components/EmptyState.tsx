import { Icon } from './Icon'

type EmptyStateProps = {
  title?: string
  description?: string
  compact?: boolean
}

export function EmptyState({
  title = 'The archive is being prepared',
  description = 'Approved research will appear here as it becomes available.',
  compact = false,
}: EmptyStateProps) {
  return (
    <div className={`empty-state${compact ? ' empty-state--compact' : ''}`}>
      <span className="empty-state__icon"><Icon name="spark" size={21} /></span>
      <div>
        <h3>{title}</h3>
        <p>{description}</p>
      </div>
    </div>
  )
}
