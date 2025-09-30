const API_BASE = 'http://localhost:3001/api'

export interface SearchResult {
  id: string
  title: string
  content: string
  description?: string
  folderId?: string
  folderName?: string
  tags: string[]
  relevanceScore: number
  highlight?: {
    title?: string
    content?: string
    description?: string
  }
  createdAt: string
  updatedAt: string
  usageCount: number
}

export interface SearchResponse {
  results: SearchResult[]
  total: number
  page: number
  limit: number
  query: string
  facets?: {
    tags: Array<{ name: string; count: number }>
    folders: Array<{ id: string; name: string; count: number }>
  }
  suggestions?: string[]
  executionTime: number
}

export interface SearchOptions {
  query: string
  page?: number
  limit?: number
  folderId?: string
  tags?: string[]
  sort?: 'relevance' | 'date' | 'usage'
  includeContent?: boolean
}

export interface QuickSearchResult {
  id: string
  title: string
  type: 'prompt' | 'folder' | 'tag'
  relevance: number
}

class SearchAPI {
  /**
   * Full-text search across prompts
   */
  async search(options: SearchOptions): Promise<SearchResponse> {
    const params = new URLSearchParams()
    params.append('q', options.query)

    if (options.page) params.append('page', options.page.toString())
    if (options.limit) params.append('limit', options.limit.toString())
    if (options.folderId) params.append('folderId', options.folderId)
    if (options.tags && options.tags.length > 0) {
      params.append('tags', options.tags.join(','))
    }
    if (options.sort) params.append('sort', options.sort)
    if (options.includeContent !== undefined) {
      params.append('includeContent', options.includeContent.toString())
    }

    const response = await fetch(`${API_BASE}/search?${params.toString()}`)
    const data = await response.json()

    if (!data.success) {
      throw new Error(data.error?.message || 'Search failed')
    }

    return data.data
  }

  /**
   * Quick search for autocomplete dropdown
   */
  async quickSearch(query: string, limit: number = 10): Promise<QuickSearchResult[]> {
    const params = new URLSearchParams()
    params.append('q', query)
    params.append('limit', limit.toString())

    const response = await fetch(`${API_BASE}/search/quick?${params.toString()}`)
    const data = await response.json()

    if (!data.success) {
      throw new Error(data.error?.message || 'Quick search failed')
    }

    return data.data
  }

  /**
   * Get search suggestions as user types
   */
  async getSuggestions(query: string, limit: number = 5): Promise<string[]> {
    if (query.length < 2) return []

    const params = new URLSearchParams()
    params.append('q', query)
    params.append('limit', limit.toString())

    const response = await fetch(`${API_BASE}/search/suggestions?${params.toString()}`)
    const data = await response.json()

    if (!data.success) {
      throw new Error(data.error?.message || 'Failed to get suggestions')
    }

    return data.data
  }

  /**
   * Get recent searches for the user
   */
  async getRecentSearches(limit: number = 10): Promise<string[]> {
    const params = new URLSearchParams()
    params.append('limit', limit.toString())

    const response = await fetch(`${API_BASE}/search/recent?${params.toString()}`)
    const data = await response.json()

    if (!data.success) {
      throw new Error(data.error?.message || 'Failed to get recent searches')
    }

    return data.data
  }

  /**
   * Search tags for autocomplete
   */
  async searchTags(query: string, limit: number = 10): Promise<Array<{ id: string; name: string; usageCount: number }>> {
    const params = new URLSearchParams()
    if (query) params.append('q', query)
    params.append('limit', limit.toString())

    const response = await fetch(`${API_BASE}/search/tags?${params.toString()}`)
    const data = await response.json()

    if (!data.success) {
      throw new Error(data.error?.message || 'Failed to search tags')
    }

    return data.data
  }
}

export const searchAPI = new SearchAPI()