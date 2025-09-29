const API_BASE = 'http://localhost:3001/api'

export interface ApiFolder {
  id: string
  userId: string
  parentId: string | null
  name: string
  description?: string
  path: string
  depth: number
  sortOrder: number
  metadata: any
  isDeleted: boolean
  createdAt: string
  updatedAt: string
  promptCount?: number
  children?: ApiFolder[]
}

export interface CreateFolderData {
  name: string
  description?: string
  parentId?: string
  sortOrder?: number
}

export interface UpdateFolderData {
  name?: string
  description?: string
  sortOrder?: number
}

export interface MoveFolderData {
  parentId: string | null
  sortOrder?: number
}

class FoldersAPI {
  async getFolderTree(): Promise<ApiFolder[]> {
    const response = await fetch(`${API_BASE}/folders/tree`)
    const data = await response.json()

    if (!data.success) {
      throw new Error(data.error?.message || 'Failed to fetch folder tree')
    }

    return data.data
  }

  async getFolder(id: string): Promise<ApiFolder> {
    const response = await fetch(`${API_BASE}/folders/${id}`)
    const data = await response.json()

    if (!data.success) {
      throw new Error(data.error?.message || 'Failed to fetch folder')
    }

    return data.data
  }

  async createFolder(folderData: CreateFolderData): Promise<ApiFolder> {
    const response = await fetch(`${API_BASE}/folders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(folderData),
    })

    const data = await response.json()

    if (!data.success) {
      throw new Error(data.error?.message || 'Failed to create folder')
    }

    return data.data
  }

  async updateFolder(id: string, folderData: UpdateFolderData): Promise<ApiFolder> {
    const response = await fetch(`${API_BASE}/folders/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(folderData),
    })

    const data = await response.json()

    if (!data.success) {
      throw new Error(data.error?.message || 'Failed to update folder')
    }

    return data.data
  }

  async moveFolder(id: string, moveData: MoveFolderData): Promise<ApiFolder> {
    const response = await fetch(`${API_BASE}/folders/${id}/move`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(moveData),
    })

    const data = await response.json()

    if (!data.success) {
      throw new Error(data.error?.message || 'Failed to move folder')
    }

    return data.data
  }

  async deleteFolder(id: string, force: boolean = false): Promise<void> {
    const url = new URL(`${API_BASE}/folders/${id}`)
    if (force) {
      url.searchParams.set('force', 'true')
    }

    const response = await fetch(url.toString(), {
      method: 'DELETE',
    })

    const data = await response.json()

    if (!data.success) {
      throw new Error(data.error?.message || 'Failed to delete folder')
    }
  }

  async getFolderPath(id: string): Promise<Array<{ id: string; name: string }>> {
    const response = await fetch(`${API_BASE}/folders/${id}/path`)
    const data = await response.json()

    if (!data.success) {
      throw new Error(data.error?.message || 'Failed to fetch folder path')
    }

    return data.data
  }
}

export const foldersAPI = new FoldersAPI()