import { useState, useEffect } from 'react'
import { PromptList, Prompt } from '@/components/prompts/PromptList'
import { PromptEditor } from '@/components/prompts/PromptEditor'
import { FolderTree } from '@/components/folders/FolderTree'
import { FolderDialog } from '@/components/folders/FolderDialog'
import { TagBadge } from '@/components/tags/TagBadge'
import { SearchBar } from '@/components/search/SearchBar'
import { SearchResults } from '@/components/search/SearchResults'
import { DndProvider } from '@/components/dnd/DndProvider'
import { StatusBar } from '@/components/layout/StatusBar'
import { promptsAPI } from '@/api/prompts'
import { foldersAPI, ApiFolder } from '@/api/folders'
import { tagsAPI, ApiTag } from '@/api/tags'
import { searchAPI, SearchResult as ApiSearchResult } from '@/api/search'
import { apiPromptToPrompt, promptToCreatePromptData, promptToUpdatePromptData } from '@/utils/promptUtils'
import { useMovePrompt } from '@/hooks/usePromptMutations'

export function HomePage() {
  const [prompts, setPrompts] = useState<Prompt[]>([])
  const [folders, setFolders] = useState<ApiFolder[]>([])
  const [tags, setTags] = useState<ApiTag[]>([])
  const [selectedPrompt, setSelectedPrompt] = useState<Prompt | null>(null)
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null)
  const [selectedTagName, setSelectedTagName] = useState<string | null>(null)
  const [isEditing, setIsEditing] = useState(false)
  const [isCreating, setIsCreating] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Drag and drop mutation
  const movePromptMutation = useMovePrompt()

  // Search state
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [searchResults, setSearchResults] = useState<ApiSearchResult[]>([])
  const [searchTotal, setSearchTotal] = useState<number>(0)
  const [isSearching, setIsSearching] = useState(false)
  const [isSearchMode, setIsSearchMode] = useState(false)
  const [folderDialog, setFolderDialog] = useState<{
    isOpen: boolean
    mode: 'create' | 'rename'
    folderId: string | null
    parentId: string | null
    initialName: string
  }>({
    isOpen: false,
    mode: 'create',
    folderId: null,
    parentId: null,
    initialName: '',
  })

  // Load prompts, folders, and tags from API on component mount
  useEffect(() => {
    loadPrompts()
    loadFolders()
    loadTags()
  }, [])

  const loadPrompts = async () => {
    try {
      setIsLoading(true)
      setError(null)
      const apiPrompts = await promptsAPI.getPrompts()
      const convertedPrompts = apiPrompts.map(apiPromptToPrompt)
      setPrompts(convertedPrompts)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load prompts')
      console.error('Failed to load prompts:', err)
    } finally {
      setIsLoading(false)
    }
  }

  const loadFolders = async () => {
    try {
      const folderTree = await foldersAPI.getFolderTree()
      setFolders(folderTree)
    } catch (err) {
      // Gracefully handle folder loading errors - folders are optional
      console.warn('Failed to load folders:', err)
      setFolders([]) // Show empty folder tree instead of error
    }
  }

  const loadTags = async () => {
    try {
      const allTags = await tagsAPI.getTags()
      setTags(allTags)
    } catch (err) {
      // Gracefully handle tag loading errors - tags are optional
      console.warn('Failed to load tags:', err)
      setTags([])
    }
  }

  // Search handlers
  const handleSearch = async (query: string) => {
    if (!query.trim()) {
      setIsSearchMode(false)
      setSearchResults([])
      return
    }

    try {
      setIsSearching(true)
      setSearchQuery(query)
      setIsSearchMode(true)

      const response = await searchAPI.search({
        query,
        limit: 50,
        includeContent: true,
      })

      setSearchResults(response.results)
      setSearchTotal(response.total)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Search failed')
      console.error('Search failed:', err)
    } finally {
      setIsSearching(false)
    }
  }

  const handleSearchResultSelect = (result: ApiSearchResult) => {
    // Convert search result to prompt and select it
    const prompt: Prompt = {
      id: result.id,
      title: result.title,
      content: result.content,
      description: result.description,
      folder_id: result.folderId,
      tags: result.tags,
      created_at: result.createdAt,
      updated_at: result.updatedAt,
    }
    setSelectedPrompt(prompt)
    setIsSearchMode(false)
    setIsEditing(false)
    setIsCreating(false)
  }

  const handleClearSearch = () => {
    setSearchQuery('')
    setSearchResults([])
    setSearchTotal(0)
    setIsSearchMode(false)
  }

  const handleSelectPrompt = (prompt: Prompt) => {
    setSelectedPrompt(prompt)
    setIsEditing(false)
    setIsCreating(false)
  }

  const handleDeletePrompt = async (id: string) => {
    if (!confirm('Are you sure you want to delete this prompt?')) {
      return
    }

    try {
      await promptsAPI.deletePrompt(id)
      setPrompts(prev => prev.filter(p => p.id !== id))
      if (selectedPrompt?.id === id) {
        setSelectedPrompt(null)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete prompt')
      console.error('Failed to delete prompt:', err)
    }
  }

  const handleSavePrompt = async (promptData: Omit<Prompt, 'id' | 'created_at' | 'updated_at'>) => {
    try {
      if (isCreating) {
        // Create new prompt - include selected folder if any
        const promptDataWithFolder = {
          ...promptData,
          folder_id: selectedFolderId || undefined,
        }
        const createData = promptToCreatePromptData(promptDataWithFolder)
        const apiPrompt = await promptsAPI.createPrompt(createData)
        const newPrompt = apiPromptToPrompt(apiPrompt)
        setPrompts(prev => [newPrompt, ...prev])
        setSelectedPrompt(newPrompt)
      } else if (selectedPrompt) {
        // Update existing prompt
        const updateData = promptToUpdatePromptData(promptData)
        const apiPrompt = await promptsAPI.updatePrompt(selectedPrompt.id, updateData)
        const updatedPrompt = apiPromptToPrompt(apiPrompt)
        setPrompts(prev => prev.map(p => p.id === selectedPrompt.id ? updatedPrompt : p))
        setSelectedPrompt(updatedPrompt)
      }

      // Reload tags to pick up any new tags added
      await loadTags()

      setIsEditing(false)
      setIsCreating(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save prompt')
      console.error('Failed to save prompt:', err)
    }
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

  // Folder management handlers
  const handleSelectFolder = (folderId: string | null) => {
    setSelectedFolderId(folderId)
  }

  const handleCreateFolder = (parentId: string | null) => {
    setFolderDialog({
      isOpen: true,
      mode: 'create',
      folderId: null,
      parentId,
      initialName: '',
    })
  }

  const handleRenameFolder = async (folderId: string) => {
    try {
      const folder = await foldersAPI.getFolder(folderId)
      setFolderDialog({
        isOpen: true,
        mode: 'rename',
        folderId,
        parentId: null,
        initialName: folder.name,
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load folder')
    }
  }

  const handleDeleteFolder = async (folderId: string) => {
    if (!confirm('Are you sure you want to delete this folder? Prompts inside will not be deleted.')) {
      return
    }

    try {
      await foldersAPI.deleteFolder(folderId, false)
      await loadFolders()
      if (selectedFolderId === folderId) {
        setSelectedFolderId(null)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete folder')
      console.error('Failed to delete folder:', err)
    }
  }

  const handleFolderDialogSubmit = async (name: string) => {
    try {
      if (folderDialog.mode === 'create') {
        await foldersAPI.createFolder({
          name,
          parentId: folderDialog.parentId || undefined,
        })
      } else if (folderDialog.folderId) {
        await foldersAPI.updateFolder(folderDialog.folderId, { name })
      }
      await loadFolders()
      setFolderDialog({ ...folderDialog, isOpen: false })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save folder')
      console.error('Failed to save folder:', err)
    }
  }

  const handleFolderDialogClose = () => {
    setFolderDialog({ ...folderDialog, isOpen: false })
  }

  // Drag and drop handler
  const handlePromptMove = async (promptId: string, targetFolderId: string | null) => {
    try {
      await movePromptMutation.mutateAsync({ promptId, folderId: targetFolderId })

      // Update local state
      setPrompts(prev => prev.map(p =>
        p.id === promptId ? { ...p, folder_id: targetFolderId } : p
      ))

      // Reload folders to update prompt counts
      await loadFolders()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to move prompt')
      console.error('Failed to move prompt:', err)
    }
  }

  // Helper to get folder name by ID
  const getFolderName = (folderId: string | undefined): string | undefined => {
    if (!folderId) return undefined

    // Recursive search through folder tree
    const findFolder = (folders: ApiFolder[]): ApiFolder | undefined => {
      for (const folder of folders) {
        if (folder.id === folderId) return folder
        if (folder.children) {
          const found = findFolder(folder.children)
          if (found) return found
        }
      }
      return undefined
    }

    const folder = findFolder(folders)
    return folder?.name
  }

  // Filter prompts by selected folder and/or tag
  const filteredPrompts = prompts.filter(prompt => {
    // Filter by folder
    if (selectedFolderId && prompt.folder_id !== selectedFolderId) {
      return false
    }
    // Filter by tag
    if (selectedTagName && !prompt.tags?.includes(selectedTagName)) {
      return false
    }
    return true
  })

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading prompts...</p>
        </div>
      </div>
    )
  }

  return (
    <DndProvider onPromptMove={handlePromptMove}>
      <div className="h-full flex flex-col">
      <div className="flex-1 flex overflow-hidden">
        {/* Error banner */}
        {error && (
          <div className="absolute top-4 right-4 bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded z-10">
            <div className="flex">
              <div>
                <p className="text-sm">{error}</p>
              </div>
              <div>
                <button
                  onClick={() => setError(null)}
                  className="ml-4 text-red-700 hover:text-red-900"
                >
                  ✕
                </button>
              </div>
            </div>
          </div>
        )}

      {/* Folder Dialog */}
      <FolderDialog
        isOpen={folderDialog.isOpen}
        mode={folderDialog.mode}
        initialName={folderDialog.initialName}
        onClose={handleFolderDialogClose}
        onSubmit={handleFolderDialogSubmit}
      />

      {/* Left Sidebar - Folder Tree & Tags */}
      <div className="w-64 border-r bg-background flex flex-col">
        {/* Folders Section */}
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="text-lg font-semibold">Folders</h2>
          <button
            onClick={() => handleCreateFolder(null)}
            className="px-2 py-1 text-sm text-blue-600 hover:text-blue-700"
            title="New folder"
          >
            + New
          </button>
        </div>
        <div className="max-h-[40%] overflow-y-auto border-b">
          <FolderTree
            folders={folders}
            selectedFolderId={selectedFolderId}
            onSelectFolder={(folderId) => {
              handleSelectFolder(folderId)
              setSelectedTagName(null) // Clear tag filter when selecting folder
            }}
            onCreateFolder={handleCreateFolder}
            onRenameFolder={handleRenameFolder}
            onDeleteFolder={handleDeleteFolder}
            totalPromptCount={prompts.length}
          />
        </div>

        {/* Tags Section */}
        <div className="flex-1 flex flex-col">
          <div className="flex items-center justify-between p-4 border-b">
            <h2 className="text-lg font-semibold">Tags</h2>
          </div>
          <div className="flex-1 overflow-y-auto p-4">
            {tags.length === 0 ? (
              <p className="text-sm text-muted-foreground">No tags yet</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {tags.map(tag => (
                  <TagBadge
                    key={tag.id}
                    name={tag.name}
                    color={tag.color}
                    onClick={() => {
                      setSelectedTagName(tag.name === selectedTagName ? null : tag.name)
                      if (tag.name !== selectedTagName) {
                        setSelectedFolderId(null) // Clear folder filter when selecting tag
                      }
                    }}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Middle Panel - Search or Prompt List */}
      <div className="w-80 border-r bg-background flex flex-col">
        {/* Search Bar */}
        <div className="p-4 border-b">
          <SearchBar onSearch={handleSearch} autoFocus={false} />
          {isSearchMode && (
            <button
              onClick={handleClearSearch}
              className="mt-2 text-xs text-blue-600 hover:text-blue-700"
            >
              ← Back to all prompts
            </button>
          )}
        </div>

        {/* Content: Search Results or Prompt List */}
        {isSearchMode ? (
          <SearchResults
            results={searchResults}
            query={searchQuery}
            total={searchTotal}
            onSelectResult={handleSearchResultSelect}
            isLoading={isSearching}
          />
        ) : (
          <>
            <div className="flex items-center justify-between p-4 border-b">
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-semibold">Prompts</h2>
                <span className="text-xs text-muted-foreground bg-muted px-2 py-1 rounded">
                  {filteredPrompts.length}
                </span>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={loadPrompts}
                  className="px-3 py-1 text-sm text-muted-foreground hover:text-foreground border rounded"
                  title="Refresh"
                >
                  ↻
                </button>
                <button
                  onClick={handleStartCreate}
                  className="px-3 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700"
                >
                  + New
                </button>
              </div>
            </div>
            <PromptList
              prompts={filteredPrompts}
              onSelectPrompt={handleSelectPrompt}
              onDeletePrompt={handleDeletePrompt}
              selectedPromptId={selectedPrompt?.id}
              getFolderName={getFolderName}
            />
          </>
        )}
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

              {selectedPrompt.tags && selectedPrompt.tags.length > 0 && (
                <div className="mb-4">
                  <h3 className="text-sm font-medium text-muted-foreground mb-2">Tags</h3>
                  <div className="flex flex-wrap gap-2">
                    {selectedPrompt.tags.map(tag => (
                      <TagBadge key={tag} name={tag} />
                    ))}
                  </div>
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
      <StatusBar />
      </div>
    </DndProvider>
  )
}