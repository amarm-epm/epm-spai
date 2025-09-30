import { useState } from 'react'
import { TagBadge } from '@/components/tags/TagBadge'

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
}

export function PromptList({ prompts, onSelectPrompt, onDeletePrompt, selectedPromptId }: PromptListProps) {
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
              <div
                key={prompt.id}
                className={`p-4 cursor-pointer hover:bg-muted/50 ${
                  selectedPromptId === prompt.id ? 'bg-muted border-l-4 border-l-blue-500' : ''
                }`}
                onClick={() => onSelectPrompt(prompt)}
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
                    <p className="text-xs text-muted-foreground mt-2">
                      Updated {new Date(prompt.updated_at).toLocaleDateString()}
                    </p>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      onDeletePrompt(prompt.id)
                    }}
                    className="text-muted-foreground hover:text-red-600 text-xs ml-2 px-2 py-1 rounded hover:bg-red-50"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}