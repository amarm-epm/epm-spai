import { ReactNode } from 'react'

interface LayoutProps {
  children: ReactNode
}

export function Layout({ children }: LayoutProps) {
  return (
    <div className="min-h-screen bg-background">
      <div className="flex h-screen">
        {/* Sidebar - placeholder */}
        <aside className="w-64 bg-muted border-r">
          <div className="p-4">
            <h1 className="text-lg font-semibold">Prompt Library</h1>
            <p className="text-sm text-muted-foreground mt-2">
              Sidebar navigation will be implemented here
            </p>
          </div>
        </aside>

        {/* Main content */}
        <main className="flex-1 overflow-hidden">
          {children}
        </main>
      </div>
    </div>
  )
}