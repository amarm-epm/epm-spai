export function StatusBar() {
  // @ts-ignore - injected by Vite
  const version = __APP_VERSION__ || '1.0.0'

  return (
    <div className="h-6 bg-blue-600 text-white flex items-center justify-between px-3 text-xs">
      <div className="flex items-center gap-4">
        <span>AI Prompt Management Library</span>
      </div>
      <div className="flex items-center gap-4">
        <span>v{version}</span>
      </div>
    </div>
  )
}