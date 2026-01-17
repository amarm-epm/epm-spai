import { useDraggable } from '@dnd-kit/core'
import { CSS } from '@dnd-kit/utilities'
import { Prompt } from './PromptList'
import { TagBadge } from '@/components/tags/TagBadge'

interface DraggablePromptItemProps {
  prompt: Prompt
  isSelected: boolean
  onSelect: () => void
  onDelete: () => void
  folderName?: string // Optional folder name to display
}

export function DraggablePromptItem({
  prompt,
  isSelected,
  onSelect,
  onDelete,
  folderName,
}: DraggablePromptItemProps) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: prompt.id,
    data: {
      type: 'prompt',
      prompt,
    },
  })

  const style = {
    transform: CSS.Translate.toString(transform),
    opacity: isDragging ? 0.5 : 1,
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={`p-4 cursor-grab hover:bg-muted/50 transition-colors ${
        isSelected ? 'bg-muted border-l-4 border-l-blue-500' : ''
      } ${isDragging ? 'cursor-grabbing opacity-50' : ''}`}
      onClick={(e) => {
        // Only select if not dragging
        if (!isDragging) {
          onSelect()
        }
      }}
    >
      <div className="flex justify-between items-start">
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-medium truncate">{prompt.title}</h3>
          {prompt.description && (
            <p className="text-xs text-muted-foreground mt-1 truncate">
              {prompt.description}
            </p>
          )}
          {prompt.tags && prompt.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {prompt.tags.map(tag => (
                <TagBadge key={tag} name={tag} />
              ))}
            </div>
          )}
          <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
            {folderName && (
              <span className="flex items-center gap-1">
                <span>📁</span>
                <span>{folderName}</span>
              </span>
            )}
            {folderName && <span>•</span>}
            <span>Updated {new Date(prompt.updated_at).toLocaleDateString()}</span>
          </div>
        </div>
        <button
          onClick={(e) => {
            e.stopPropagation()
            onDelete()
          }}
          className="text-muted-foreground hover:text-red-600 text-xs ml-2 px-2 py-1 rounded hover:bg-red-50"
        >
          Delete
        </button>
      </div>
    </div>
  )
}