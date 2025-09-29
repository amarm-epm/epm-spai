import { ApiPrompt } from '@/api/prompts'
import { Prompt } from '@/components/prompts/PromptList'

export function apiPromptToPrompt(apiPrompt: ApiPrompt): Prompt {
  return {
    id: apiPrompt.id,
    title: apiPrompt.title,
    content: apiPrompt.content,
    description: apiPrompt.description || '',
    created_at: apiPrompt.createdAt,
    updated_at: apiPrompt.updatedAt,
  }
}

export function promptToCreatePromptData(prompt: Omit<Prompt, 'id' | 'created_at' | 'updated_at'>) {
  return {
    title: prompt.title,
    content: prompt.content,
    description: prompt.description || undefined,
  }
}

export function promptToUpdatePromptData(prompt: Omit<Prompt, 'id' | 'created_at' | 'updated_at'>) {
  return {
    title: prompt.title,
    content: prompt.content,
    description: prompt.description || undefined,
  }
}