import { useState, useEffect } from 'react'
import { Prompt } from './PromptList'
import { TagInput } from '@/components/tags/TagInput'

interface PromptEditorProps {
  prompt?: Prompt
  onSave: (prompt: Omit<Prompt, 'id' | 'created_at' | 'updated_at'>) => void
  onCancel: () => void
  isNew?: boolean
}

export function PromptEditor({ prompt, onSave, onCancel, isNew = false }: PromptEditorProps) {
  const [title, setTitle] = useState(prompt?.title || '')
  const [content, setContent] = useState(prompt?.content || '')
  const [description, setDescription] = useState(prompt?.description || '')
  const [tags, setTags] = useState<string[]>(prompt?.tags || [])

  useEffect(() => {
    setTitle(prompt?.title || '')
    setContent(prompt?.content || '')
    setDescription(prompt?.description || '')
    setTags(prompt?.tags || [])
  }, [prompt])

  const handleSave = () => {
    if (!title.trim() || !content.trim()) {
      alert('Title and content are required')
      return
    }

    onSave({
      title: title.trim(),
      content: content.trim(),
      description: description.trim() || undefined,
      tags: tags.length > 0 ? tags : undefined,
    })
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onCancel()
    } else if ((e.ctrlKey || e.metaKey) && e.key === 's') {
      e.preventDefault()
      handleSave()
    }
  }

  return (
    <div className="h-full flex flex-col" onKeyDown={handleKeyPress}>
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b">
        <h2 className="text-lg font-semibold">
          {isNew ? 'Create New Prompt' : 'Edit Prompt'}
        </h2>
        <div className="flex gap-2">
          <button
            onClick={onCancel}
            className="px-3 py-1 text-sm text-muted-foreground hover:text-foreground border rounded"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Save
          </button>
        </div>
      </div>

      {/* Form */}
      <div className="flex-1 p-4 space-y-4 overflow-y-auto">
        {/* Title */}
        <div>
          <label className="block text-sm font-medium mb-2">
            Title <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Enter prompt title..."
            className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Description */}
        <div>
          <label className="block text-sm font-medium mb-2">Description</label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Brief description of the prompt..."
            className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Tags */}
        <div>
          <label className="block text-sm font-medium mb-2">Tags</label>
          <TagInput selectedTags={tags} onChange={setTags} />
        </div>

        {/* Content */}
        <div className="flex-1">
          <label className="block text-sm font-medium mb-2">
            Content <span className="text-red-500">*</span>
          </label>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Enter your prompt content here...

Use {{variable}} syntax for variables, like:
Hello {{name}}, welcome to {{platform}}!"
            rows={15}
            className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm resize-none"
          />
        </div>

        {/* Variables Preview */}
        {content && (
          <div>
            <h3 className="text-sm font-medium mb-2">Variables Found:</h3>
            <div className="flex flex-wrap gap-2">
              {Array.from(content.matchAll(/\{\{(\w+)\}\}/g))
                .map(match => match[1])
                .filter((value, index, self) => self.indexOf(value) === index)
                .map(variable => (
                  <span
                    key={variable}
                    className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded"
                  >
                    {variable}
                  </span>
                ))}
            </div>
          </div>
        )}
      </div>

      {/* Footer with shortcuts */}
      <div className="p-4 border-t text-xs text-muted-foreground">
        <div className="flex justify-between">
          <span>Press Ctrl+S (Cmd+S) to save, Escape to cancel</span>
          <span>{content.length} characters</span>
        </div>
      </div>
    </div>
  )
}