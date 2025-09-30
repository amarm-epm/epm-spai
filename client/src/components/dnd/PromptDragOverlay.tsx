interface PromptDragOverlayProps {
  promptId: string
}

export function PromptDragOverlay({ promptId }: PromptDragOverlayProps) {
  // For now, we'll use the promptId directly
  // In a more complete implementation, we could fetch the full prompt data
  // But for the drag overlay, we just need a simple preview

  return (
    <div className="bg-white shadow-lg rounded-md p-3 border-2 border-blue-500 max-w-xs opacity-90">
      <div className="flex items-center gap-2">
        <span className="text-sm">📄</span>
        <span className="font-medium text-sm truncate">
          Moving prompt...
        </span>
      </div>
    </div>
  )
}

// Enhanced version that shows prompt details
interface PromptDragOverlayWithDetailsProps {
  promptId: string
  title?: string
  tags?: string[]
}

export function PromptDragOverlayWithDetails({
  promptId,
  title,
  tags,
}: PromptDragOverlayWithDetailsProps) {
  return (
    <div className="bg-white shadow-lg rounded-md p-3 border-2 border-blue-500 max-w-xs opacity-90">
      <div className="flex items-center gap-2">
        <span className="text-sm">📄</span>
        <div className="flex-1 min-w-0">
          <span className="font-medium text-sm truncate block">
            {title || 'Moving prompt...'}
          </span>
          {tags && tags.length > 0 && (
            <div className="flex gap-1 mt-1">
              {tags.slice(0, 2).map(tag => (
                <span
                  key={tag}
                  className="text-xs px-1.5 py-0.5 bg-gray-100 rounded"
                >
                  {tag}
                </span>
              ))}
              {tags.length > 2 && (
                <span className="text-xs text-muted-foreground">
                  +{tags.length - 2}
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}