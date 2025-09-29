import { useState } from 'react'
import { PromptList, Prompt } from '@/components/prompts/PromptList'
import { PromptEditor } from '@/components/prompts/PromptEditor'

// Mock data for MVP
const initialPrompts: Prompt[] = [
  {
    id: '1',
    title: 'Welcome Message',
    content: 'Hello {{name}}, welcome to the AI Prompt Management Library! This is your personalized workspace for managing AI prompts.',
    description: 'A friendly welcome message for new users',
    created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: '2',
    title: 'Code Review Assistant',
    content: 'Please review this {{language}} code and provide feedback on:\n\n1. Code quality and best practices\n2. Potential bugs or issues\n3. Performance optimizations\n4. Readability improvements\n\nCode:\n```{{language}}\n{{code}}\n```',
    description: 'Template for code review assistance',
    created_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: '3',
    title: 'Meeting Summary',
    content: 'Based on the following meeting notes, please create a concise summary including:\n\n- Key decisions made\n- Action items with owners\n- Next steps\n- Important dates/deadlines\n\nMeeting Notes:\n{{notes}}',
    description: 'Generate structured meeting summaries',
    created_at: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
  }
]

export function HomePage() {
  const [prompts, setPrompts] = useState<Prompt[]>(initialPrompts)
  const [selectedPrompt, setSelectedPrompt] = useState<Prompt | null>(null)
  const [isEditing, setIsEditing] = useState(false)
  const [isCreating, setIsCreating] = useState(false)

  const handleSelectPrompt = (prompt: Prompt) => {
    setSelectedPrompt(prompt)
    setIsEditing(false)
    setIsCreating(false)
  }

  const handleDeletePrompt = (id: string) => {
    if (confirm('Are you sure you want to delete this prompt?')) {
      setPrompts(prev => prev.filter(p => p.id !== id))
      if (selectedPrompt?.id === id) {
        setSelectedPrompt(null)
      }
    }
  }

  const handleSavePrompt = (promptData: Omit<Prompt, 'id' | 'created_at' | 'updated_at'>) => {
    const now = new Date().toISOString()

    if (isCreating) {
      // Create new prompt
      const newPrompt: Prompt = {
        ...promptData,
        id: Date.now().toString(),
        created_at: now,
        updated_at: now,
      }
      setPrompts(prev => [newPrompt, ...prev])
      setSelectedPrompt(newPrompt)
    } else if (selectedPrompt) {
      // Update existing prompt
      const updatedPrompt: Prompt = {
        ...selectedPrompt,
        ...promptData,
        updated_at: now,
      }
      setPrompts(prev => prev.map(p => p.id === selectedPrompt.id ? updatedPrompt : p))
      setSelectedPrompt(updatedPrompt)
    }

    setIsEditing(false)
    setIsCreating(false)
  }

  const handleCancelEdit = () => {
    setIsEditing(false)
    setIsCreating(false)
  }

  const handleStartCreate = () => {
    setSelectedPrompt(null)
    setIsCreating(true)
    setIsEditing(false)
  }

  const handleStartEdit = () => {
    if (selectedPrompt) {
      setIsEditing(true)
      setIsCreating(false)
    }
  }

  return (
    <div className="h-full flex">
      {/* Left Panel - Prompt List */}
      <div className="w-1/3 border-r bg-background">
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="text-lg font-semibold">Prompts</h2>
          <button
            onClick={handleStartCreate}
            className="px-3 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700"
          >
            + New
          </button>
        </div>
        <PromptList
          prompts={prompts}
          onSelectPrompt={handleSelectPrompt}
          onDeletePrompt={handleDeletePrompt}
          selectedPromptId={selectedPrompt?.id}
        />
      </div>

      {/* Right Panel - Prompt Editor/Viewer */}
      <div className="flex-1 bg-background">
        {isCreating || isEditing ? (
          <PromptEditor
            prompt={isEditing ? selectedPrompt : undefined}
            onSave={handleSavePrompt}
            onCancel={handleCancelEdit}
            isNew={isCreating}
          />
        ) : selectedPrompt ? (
          <div className="h-full flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b">
              <h2 className="text-lg font-semibold">{selectedPrompt.title}</h2>
              <button
                onClick={handleStartEdit}
                className="px-3 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700"
              >
                Edit
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 p-4 overflow-y-auto">
              {selectedPrompt.description && (
                <div className="mb-4">
                  <h3 className="text-sm font-medium text-muted-foreground mb-2">Description</h3>
                  <p className="text-sm">{selectedPrompt.description}</p>
                </div>
              )}

              <div className="mb-4">
                <h3 className="text-sm font-medium text-muted-foreground mb-2">Content</h3>
                <div className="p-3 bg-muted rounded-lg">
                  <pre className="whitespace-pre-wrap text-sm font-mono">{selectedPrompt.content}</pre>
                </div>
              </div>

              <div className="text-xs text-muted-foreground">
                <p>Created: {new Date(selectedPrompt.created_at).toLocaleString()}</p>
                <p>Updated: {new Date(selectedPrompt.updated_at).toLocaleString()}</p>
              </div>
            </div>
          </div>
        ) : (
          <div className="h-full flex items-center justify-center text-center">
            <div>
              <h3 className="text-lg font-medium mb-2">Welcome to AI Prompt Library</h3>
              <p className="text-muted-foreground mb-4">
                Select a prompt from the list or create a new one to get started.
              </p>
              <button
                onClick={handleStartCreate}
                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
              >
                Create Your First Prompt
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}