import { useState } from 'react'
import { DraggablePromptItem } from './DraggablePromptItem'

export interface Prompt {
  id: string
  title: string
  content: string
  description?: string
  folder_id?: string
  tags?: string[]
  created_at: string
  updated_at: string
}

interface PromptListProps {
  prompts: Prompt[]
  onSelectPrompt: (prompt: Prompt) => void
  onDeletePrompt: (id: string) => void
  selectedPromptId?: string
  getFolderName?: (folderId: string | undefined) => string | undefined
}

export function PromptList({ prompts, onSelectPrompt, onDeletePrompt, selectedPromptId, getFolderName }: PromptListProps) {
  const [searchTerm, setSearchTerm] = useState('')

  const filteredPrompts = prompts.filter(prompt =>
    prompt.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    prompt.content.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <div className="h-full flex flex-col">
      {/* Search */}
      <div className="p-4 border-b">
        <input
          type="text"
          placeholder="Search prompts..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full px-3 py-2 border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {/* Prompts List */}
      <div className="flex-1 overflow-y-auto">
        {filteredPrompts.length === 0 ? (
          <div className="p-4 text-center text-muted-foreground">
            {searchTerm ? 'No prompts match your search' : 'No prompts found'}
          </div>
        ) : (
          <div className="divide-y">
            {filteredPrompts.map((prompt) => (
              <DraggablePromptItem
                key={prompt.id}
                prompt={prompt}
                isSelected={selectedPromptId === prompt.id}
                onSelect={() => onSelectPrompt(prompt)}
                onDelete={() => onDeletePrompt(prompt.id)}
                folderName={getFolderName?.(prompt.folder_id)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}