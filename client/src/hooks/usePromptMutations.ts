import { useMutation, useQueryClient } from '@tanstack/react-query'
import { promptsAPI, ApiPrompt } from '@/api/prompts'

interface MovePromptVariables {
  promptId: string
  folderId: string | null
}

export function useMovePrompt() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ promptId, folderId }: MovePromptVariables) =>
      promptsAPI.movePrompt(promptId, folderId),

    onMutate: async ({ promptId, folderId }) => {
      // Cancel any outgoing refetches to avoid overwriting optimistic update
      await queryClient.cancelQueries({ queryKey: ['prompts'] })

      // Snapshot the previous value
      const previousPrompts = queryClient.getQueryData<ApiPrompt[]>(['prompts'])

      // Optimistically update to the new value
      if (previousPrompts) {
        queryClient.setQueryData<ApiPrompt[]>(
          ['prompts'],
          previousPrompts.map(p =>
            p.id === promptId ? { ...p, folderId } : p
          )
        )
      }

      // Return a context object with the snapshotted value
      return { previousPrompts }
    },

    onError: (err, variables, context) => {
      // If the mutation fails, use the context returned from onMutate to roll back
      if (context?.previousPrompts) {
        queryClient.setQueryData(['prompts'], context.previousPrompts)
      }

      // Show error notification
      console.error('Failed to move prompt:', err)
      // TODO: Add toast notification here when implemented
    },

    onSuccess: (data, variables) => {
      // Update the specific prompt in cache
      queryClient.setQueryData<ApiPrompt[]>(['prompts'], (old) => {
        if (!old) return []
        return old.map(p => p.id === variables.promptId ? data : p)
      })

      // Show success notification
      console.log('Prompt moved successfully')
      // TODO: Add toast notification here when implemented
    },

    onSettled: () => {
      // Always refetch after error or success to ensure we're in sync
      queryClient.invalidateQueries({ queryKey: ['prompts'] })
      queryClient.invalidateQueries({ queryKey: ['folders'] })
    },
  })
}