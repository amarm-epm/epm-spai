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
  const data: any = {
    title: prompt.title,
    content: prompt.content,
  };
  
  if (prompt.description) {
    data.description = prompt.description;
  }
  
  if (prompt.tags && prompt.tags.length > 0) {
    data.tags = prompt.tags;
  }
  
  // Always include folderId, even if null/undefined
  data.folderId = prompt.folder_id ?? null;
  
  return data;
}

export function promptToUpdatePromptData(prompt: Omit<Prompt, 'id' | 'created_at' | 'updated_at'>) {
  const data: any = {
    title: prompt.title,
    content: prompt.content,
  };
  
  if (prompt.description) {
    data.description = prompt.description;
  }
  
  if (prompt.tags && prompt.tags.length > 0) {
    data.tags = prompt.tags;
  }
  
  // Always include folderId, even if null/undefined
  data.folderId = prompt.folder_id ?? null;
  
  return data;
}