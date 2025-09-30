import { useDroppable } from '@dnd-kit/core'
import { ApiFolder } from '@/api/folders'
import { DroppableFolderNode } from './DroppableFolderNode'

export interface FolderTreeProps {
  folders: ApiFolder[]
  selectedFolderId: string | null
  onSelectFolder: (folderId: string | null) => void
  onCreateFolder?: (parentId: string | null) => void
  onRenameFolder?: (folderId: string) => void
  onDeleteFolder?: (folderId: string) => void
  totalPromptCount?: number
}

// FolderNode component is now DroppableFolderNode in separate file

export function FolderTree({
  folders,
  selectedFolderId,
  onSelectFolder,
  onCreateFolder,
  onRenameFolder,
  onDeleteFolder,
  totalPromptCount,
}: FolderTreeProps) {
  // Make "All Prompts" a droppable zone for root level
  const { setNodeRef: setRootRef, isOver: isOverRoot } = useDroppable({
    id: 'root',
    data: {
      type: 'root',
    },
  })

  return (
    <div className="py-2">
      {/* All Prompts option - droppable root */}
      <div
        ref={setRootRef}
        className={`flex items-center gap-1 px-2 py-1.5 rounded cursor-pointer hover:bg-accent transition-colors ${
          selectedFolderId === null ? 'bg-accent' : ''
        } ${
          isOverRoot ? 'bg-blue-100 ring-2 ring-blue-500 ring-inset' : ''
        }`}
        onClick={() => onSelectFolder(null)}
      >
        <span className="w-4" />
        <span className="text-sm mr-1">📚</span>
        <span className="flex-1 text-sm font-medium">All Prompts</span>
        {totalPromptCount !== undefined && totalPromptCount > 0 && (
          <span className="text-xs text-muted-foreground">({totalPromptCount})</span>
        )}
      </div>

      {/* Folder tree */}
      {folders.map((folder) => (
        <DroppableFolderNode
          key={folder.id}
          folder={folder}
          selectedFolderId={selectedFolderId}
          onSelectFolder={onSelectFolder}
          onCreateFolder={onCreateFolder}
          onRenameFolder={onRenameFolder}
          onDeleteFolder={onDeleteFolder}
          level={0}
        />
      ))}
    </div>
  )
}