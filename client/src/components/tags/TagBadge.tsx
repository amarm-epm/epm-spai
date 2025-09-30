export interface TagBadgeProps {
  name: string
  color?: string
  onRemove?: () => void
  onClick?: () => void
}

export function TagBadge({ name, color = '#6B7280', onRemove, onClick }: TagBadgeProps) {
  const handleClick = (e: React.MouseEvent) => {
    if (onClick) {
      e.stopPropagation()
      onClick()
    }
  }

  const handleRemove = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (onRemove) {
      onRemove()
    }
  }

  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs rounded ${
        onClick ? 'cursor-pointer hover:opacity-80' : ''
      }`}
      style={{
        backgroundColor: `${color}20`,
        color: color,
        borderColor: color,
        borderWidth: '1px'
      }}
      onClick={handleClick}
    >
      {name}
      {onRemove && (
        <button
          type="button"
          onClick={handleRemove}
          className="hover:opacity-70"
          aria-label={`Remove tag ${name}`}
        >
          ✕
        </button>
      )}
    </span>
  )
}