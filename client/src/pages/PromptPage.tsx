import { useParams } from 'react-router-dom'

export function PromptPage() {
  const { id } = useParams<{ id: string }>()

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">Prompt Editor</h1>
      <p className="text-muted-foreground mb-6">
        Editing prompt ID: {id}
      </p>

      <div className="space-y-4">
        <div className="p-4 border rounded-lg">
          <h2 className="text-lg font-semibold mb-2">📝 Monaco Editor</h2>
          <p className="text-sm text-muted-foreground">
            The Monaco Editor (VS Code's editor) will be integrated here for prompt editing with syntax highlighting.
          </p>
        </div>

        <div className="p-4 border rounded-lg">
          <h2 className="text-lg font-semibold mb-2">🏷️ Metadata Panel</h2>
          <p className="text-sm text-muted-foreground">
            Tags, description, and other metadata editing will be available here.
          </p>
        </div>

        <div className="p-4 border rounded-lg">
          <h2 className="text-lg font-semibold mb-2">💾 Auto-save</h2>
          <p className="text-sm text-muted-foreground">
            Real-time auto-save functionality with unsaved changes indicators will be implemented.
          </p>
        </div>
      </div>
    </div>
  )
}