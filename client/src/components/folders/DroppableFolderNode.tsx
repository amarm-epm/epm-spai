import { useState } from 'react'
import { useDroppable } from '@dnd-kit/core'
import { ApiFolder } from '@/api/folders'

interface DroppableFolderNodeProps {
  folder: ApiFolder
  selectedFolderId: string | null
  onSelectFolder: (folderId: string | null) => void
  onCreateFolder?: (parentId: string | null) => void
  onRenameFolder?: (folderId: string) => void
  onDeleteFolder?: (folderId: string) => void
  level: number
}

export function DroppableFolderNode({
  folder,
  selectedFolderId,
  onSelectFolder,
  onCreateFolder,
  onRenameFolder,
  onDeleteFolder,
  level,
}: DroppableFolderNodeProps) {
  const [isExpanded, setIsExpanded] = useState(true)
  const [showActions, setShowActions] = useState(false)
  const hasChildren = folder.children && folder.children.length > 0
  const isSelected = selectedFolderId === folder.id

  const { setNodeRef, isOver } = useDroppable({
    id: folder.id,
    data: {
      type: 'folder',
      folder,
    },
  })

  const handleToggle = (e: React.MouseEvent) => {
    e.stopPropagation()
    setIsExpanded(!isExpanded)
  }

  const handleSelect = () => {
    onSelectFolder(folder.id)
  }

  const handleCreate = (e: React.MouseEvent) => {
    e.stopPropagation()
    onCreateFolder?.(folder.id)
  }

  const handleRename = (e: React.MouseEvent) => {
    e.stopPropagation()
    onRenameFolder?.(folder.id)
  }

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation()
    onDeleteFolder?.(folder.id)
  }

  return (
    <div className="select-none">
      <div
        ref={setNodeRef}
        className={`flex items-center gap-1 px-2 py-1.5 rounded cursor-pointer hover:bg-accent group transition-colors ${
          isSelected ? 'bg-accent' : ''
        } ${
          isOver ? 'bg-blue-100 ring-2 ring-blue-500 ring-inset' : ''
        }`}
        style={{ paddingLeft: `${level * 12 + 8}px` }}
        onClick={handleSelect}
        onMouseEnter={() => setShowActions(true)}
        onMouseLeave={() => setShowActions(false)}
      >
        {hasChildren ? (
          <button
            onClick={handleToggle}
            className="w-4 h-4 flex items-center justify-center text-muted-foreground hover:text-foreground"
          >
            {isExpanded ? '▼' : '▶'}
          </button>
        ) : (
          <span className="w-4" />
        )}

        <span className="text-sm mr-1">📁</span>
        <span className="flex-1 text-sm truncate">{folder.name}</span>

        {folder.promptCount !== undefined && folder.promptCount > 0 && (
          <span className="text-xs text-muted-foreground">({folder.promptCount})</span>
        )}

        {showActions && (
          <div className="flex gap-1 opacity-0 group-hover:opacity-100">
            {onCreateFolder && (
              <button
                onClick={handleCreate}
                className="w-5 h-5 flex items-center justify-center text-muted-foreground hover:text-foreground text-xs"
                title="New folder"
              >
                +
              </button>
            )}
            {onRenameFolder && (
              <button
                onClick={handleRename}
                className="w-5 h-5 flex items-center justify-center text-muted-foreground hover:text-foreground text-xs"
                title="Rename"
              >
                ✎
              </button>
            )}
            {onDeleteFolder && (
              <button
                onClick={handleDelete}
                className="w-5 h-5 flex items-center justify-center text-muted-foreground hover:text-red-600 text-xs"
                title="Delete"
              >
                ✕
              </button>
            )}
          </div>
        )}
      </div>

      {isExpanded && hasChildren && (
        <div>
          {folder.children!.map((child) => (
            <DroppableFolderNode
              key={child.id}
              folder={child}
              selectedFolderId={selectedFolderId}
              onSelectFolder={onSelectFolder}
              onCreateFolder={onCreateFolder}
              onRenameFolder={onRenameFolder}
              onDeleteFolder={onDeleteFolder}
              level={level + 1}
            />
          ))}
        </div>
      )}
    </div>
  )
}