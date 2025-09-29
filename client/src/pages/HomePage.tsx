export function HomePage() {
  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">AI Prompt Management Library</h1>
      <p className="text-muted-foreground mb-6">
        Welcome to your prompt management workspace. This is the home page where search functionality and prompt discovery will be implemented.
      </p>

      <div className="space-y-4">
        <div className="p-4 border rounded-lg">
          <h2 className="text-lg font-semibold mb-2">🔍 Search Interface</h2>
          <p className="text-sm text-muted-foreground">
            Full-text search across prompts, tags, and metadata will be implemented here.
          </p>
        </div>

        <div className="p-4 border rounded-lg">
          <h2 className="text-lg font-semibold mb-2">📁 Recent Prompts</h2>
          <p className="text-sm text-muted-foreground">
            Recently accessed and modified prompts will be displayed here.
          </p>
        </div>

        <div className="p-4 border rounded-lg">
          <h2 className="text-lg font-semibold mb-2">🏷️ Popular Tags</h2>
          <p className="text-sm text-muted-foreground">
            Most used tags and categories will be shown here for quick navigation.
          </p>
        </div>
      </div>
    </div>
  )
}