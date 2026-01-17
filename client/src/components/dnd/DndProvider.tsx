import { ReactNode, useState, useCallback } from 'react'
import {
  DndContext,
  DragEndEvent,
  DragStartEvent,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  closestCenter,
} from '@dnd-kit/core'
import { PromptDragOverlay } from './PromptDragOverlay'

interface DndProviderProps {
  children: ReactNode
  onPromptMove: (promptId: string, targetFolderId: string | null) => Promise<void>
}

export function DndProvider({ children, onPromptMove }: DndProviderProps) {
  const [activePromptId, setActivePromptId] = useState<string | null>(null)

  // Configure sensors for drag detection
  // activationConstraint prevents accidental drags when clicking
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8, // Require 8px movement before drag starts
      },
    })
  )

  const handleDragStart = useCallback((event: DragStartEvent) => {
    const { active } = event

    // Check if the dragged item is a prompt
    if (active.data.current?.type === 'prompt') {
      setActivePromptId(active.id as string)
    }
  }, [])

  const handleDragEnd = useCallback(async (event: DragEndEvent) => {
    const { active, over } = event

    // Clear active prompt
    setActivePromptId(null)

    // If not dropped over a valid target, do nothing
    if (!over) {
      console.log('Drag ended without valid drop target')
      return
    }

    // Get prompt and folder IDs
    const promptId = active.id as string
    const targetData = over.data.current

    console.log('Drag end:', { promptId, targetData, overId: over.id })

    // Determine target folder ID
    let targetFolderId: string | null = null

    if (targetData?.type === 'folder') {
      targetFolderId = over.id as string
      console.log('Dropping into folder:', targetFolderId)
    } else if (targetData?.type === 'root') {
      targetFolderId = null // Moving to root (All Prompts)
      console.log('Dropping into root (All Prompts)')
    } else {
      // Invalid drop target
      console.log('Invalid drop target:', targetData)
      return
    }

    // Get current folder ID from prompt data
    const currentFolderId = active.data.current?.prompt?.folder_id

    // Don't do anything if dropping in the same folder
    if (currentFolderId === targetFolderId) {
      console.log('Dropping in same folder, ignoring')
      return
    }

    // Call the move handler
    try {
      console.log('Moving prompt:', promptId, 'to folder:', targetFolderId)
      await onPromptMove(promptId, targetFolderId)
      console.log('Prompt moved successfully')
    } catch (error) {
      console.error('Failed to move prompt:', error)
      // Error handling is done in the mutation hook
    }
  }, [onPromptMove])

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      {children}
      <DragOverlay>
        {activePromptId ? (
          <PromptDragOverlay promptId={activePromptId} />
        ) : null}
      </DragOverlay>
    </DndContext>
  )
}