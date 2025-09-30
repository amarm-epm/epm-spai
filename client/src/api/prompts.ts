const API_BASE = 'http://localhost:3001/api'

export interface ApiPrompt {
  id: string
  userId: string
  folderId: string | null
  title: string
  content: string
  description?: string
  variables: any[]
  metadata: any
  usageCount: number
  lastUsedAt: string | null
  fileSize: number
  isFavorite: boolean
  isTemplate: boolean
  isDeleted: boolean
  createdAt: string
  updatedAt: string
  tags: any[]
}

export interface CreatePromptData {
  title: string
  content: string
  description?: string
  tags?: string[]
  folderId?: string | null
}

export interface UpdatePromptData {
  title?: string
  content?: string
  description?: string
  tags?: string[]
  folderId?: string | null
}

class PromptsAPI {
  async getPrompts(): Promise<ApiPrompt[]> {
    const response = await fetch(`${API_BASE}/prompts`)
    const data = await response.json()

    if (!data.success) {
      throw new Error(data.error?.message || 'Failed to fetch prompts')
    }

    return data.data
  }

  async getPrompt(id: string): Promise<ApiPrompt> {
    const response = await fetch(`${API_BASE}/prompts/${id}`)
    const data = await response.json()

    if (!data.success) {
      throw new Error(data.error?.message || 'Failed to fetch prompt')
    }

    return data.data
  }

  async createPrompt(promptData: CreatePromptData): Promise<ApiPrompt> {
    const response = await fetch(`${API_BASE}/prompts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(promptData),
    })

    const data = await response.json()

    if (!data.success) {
      throw new Error(data.error?.message || 'Failed to create prompt')
    }

    return data.data
  }

  async updatePrompt(id: string, promptData: UpdatePromptData): Promise<ApiPrompt> {
    const response = await fetch(`${API_BASE}/prompts/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(promptData),
    })

    const data = await response.json()

    if (!data.success) {
      throw new Error(data.error?.message || 'Failed to update prompt')
    }

    return data.data
  }

  async deletePrompt(id: string): Promise<void> {
    const response = await fetch(`${API_BASE}/prompts/${id}`, {
      method: 'DELETE',
    })

    const data = await response.json()

    if (!data.success) {
      throw new Error(data.error?.message || 'Failed to delete prompt')
    }
  }

  async movePrompt(id: string, folderId: string | null): Promise<ApiPrompt> {
    const response = await fetch(`${API_BASE}/prompts/${id}/move`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ folderId }),
    })

    const data = await response.json()

    if (!data.success) {
      throw new Error(data.error?.message || 'Failed to move prompt')
    }

    return data.data
  }
}

export const promptsAPI = new PromptsAPI()