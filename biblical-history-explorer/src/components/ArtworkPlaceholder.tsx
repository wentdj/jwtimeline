import { Icon } from './Icon'

type ArtworkPlaceholderProps = { label?: string; className?: string }

export function ArtworkPlaceholder({ label = 'Historical artwork', className = '' }: ArtworkPlaceholderProps) {
  return (
    <div className={`artwork-placeholder ${className}`} role="img" aria-label={`${label} placeholder`}>
      <div className="artwork-placeholder__horizon" />
      <div className="artwork-placeholder__sun" />
      <span className="artwork-placeholder__grain" />
      <div className="artwork-placeholder__caption">
        <Icon name="spark" size={16} />
        <span>{label} · placeholder</span>
      </div>
    </div>
  )
}
