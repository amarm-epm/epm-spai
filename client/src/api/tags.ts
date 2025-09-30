const API_BASE = 'http://localhost:3001/api'

export interface ApiTag {
  id: string
  userId: string
  name: string
  color: string
  description?: string
  usageCount: number
  metadata: any
  isDeleted: boolean
  createdAt: string
  updatedAt: string
}

export interface CreateTagData {
  name: string
  color?: string
  description?: string
}

export interface UpdateTagData {
  name?: string
  color?: string
  description?: string
}

class TagsAPI {
  async getTags(): Promise<ApiTag[]> {
    const response = await fetch(`${API_BASE}/tags`, {
      headers: {
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache',
      },
    })
    const data = await response.json()

    if (!data.success) {
      throw new Error(data.error?.message || 'Failed to fetch tags')
    }

    return data.data
  }

  async getTag(id: string): Promise<ApiTag> {
    const response = await fetch(`${API_BASE}/tags/${id}`)
    const data = await response.json()

    if (!data.success) {
      throw new Error(data.error?.message || 'Failed to fetch tag')
    }

    return data.data
  }

  async searchTags(query: string): Promise<ApiTag[]> {
    const response = await fetch(`${API_BASE}/tags/search?q=${encodeURIComponent(query)}`)
    const data = await response.json()

    if (!data.success) {
      throw new Error(data.error?.message || 'Failed to search tags')
    }

    return data.data
  }

  async createTag(tagData: CreateTagData): Promise<ApiTag> {
    const response = await fetch(`${API_BASE}/tags`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(tagData),
    })

    const data = await response.json()

    if (!data.success) {
      throw new Error(data.error?.message || 'Failed to create tag')
    }

    return data.data
  }

  async updateTag(id: string, tagData: UpdateTagData): Promise<ApiTag> {
    const response = await fetch(`${API_BASE}/tags/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(tagData),
    })

    const data = await response.json()

    if (!data.success) {
      throw new Error(data.error?.message || 'Failed to update tag')
    }

    return data.data
  }

  async deleteTag(id: string): Promise<void> {
    const response = await fetch(`${API_BASE}/tags/${id}`, {
      method: 'DELETE',
    })

    const data = await response.json()

    if (!data.success) {
      throw new Error(data.error?.message || 'Failed to delete tag')
    }
  }

  async getPopularTags(limit: number = 20): Promise<ApiTag[]> {
    const response = await fetch(`${API_BASE}/tags/popular?limit=${limit}`)
    const data = await response.json()

    if (!data.success) {
      throw new Error(data.error?.message || 'Failed to fetch popular tags')
    }

    return data.data
  }
}

export const tagsAPI = new TagsAPI()