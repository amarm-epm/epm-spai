import { ApiPrompt } from '@/api/prompts'
import { Prompt } from '@/components/prompts/PromptList'

export function apiPromptToPrompt(apiPrompt: ApiPrompt): Prompt {
  return {
    id: apiPrompt.id,
    title: apiPrompt.title,
    content: apiPrompt.content,
    description: apiPrompt.description || '',
    folder_id: apiPrompt.folderId || undefined,
    tags: apiPrompt.tags?.map((t: any) => t.name || t) || [],
    created_at: apiPrompt.createdAt,
    updated_at: apiPrompt.updatedAt,
  }
}

export function promptToCreatePromptData(prompt: Omit<Prompt, 'id' | 'created_at' | 'updated_at'>) {
  return {
    title: prompt.title,
    content: prompt.content,
    description: prompt.description || undefined,
    tags: prompt.tags || undefined,
    folderId: prompt.folder_id || undefined,
  }
}

export function promptToUpdatePromptData(prompt: Omit<Prompt, 'id' | 'created_at' | 'updated_at'>) {
  return {
    title: prompt.title,
    content: prompt.content,
    description: prompt.description || undefined,
    tags: prompt.tags || undefined,
    folderId: prompt.folder_id || undefined,
  }
}