import { Pool } from 'pg';
import { getDatabase } from '../database/connection';
import { logger } from '../config/logger';
import {
  SearchResult,
  SearchResponse,
  SearchQueryOptions,
} from '../types/models';
import { createError } from '../middleware/errorHandler';

export class SearchService {
  private db: Pool;

  constructor() {
    this.db = getDatabase();
  }

  /**
   * Search prompts using full-text search
   */
  async searchPrompts(options: SearchQueryOptions): Promise<SearchResponse> {
    const {
      query,
      userId,
      page = 1,
      limit = 20,
      folderId,
      tags,
      sort = 'relevance',
      includeContent = false,
    } = options;

    const startTime = Date.now();

    // Calculate offset
    const offset = (page - 1) * limit;

    try {
      // Build WHERE conditions
      const conditions: string[] = ['p.user_id = $1', 'p.is_deleted = false'];
      const values: any[] = [userId];
      let paramCounter = 2;

      // Add search query condition
      conditions.push(`(
        si.content_vector @@ plainto_tsquery('english', $${paramCounter}) OR
        si.title_vector @@ plainto_tsquery('english', $${paramCounter})
      )`);
      values.push(query);
      paramCounter++;

      // Add folder filter if specified
      if (folderId !== undefined) {
        if (folderId === null || folderId === '') {
          conditions.push('p.folder_id IS NULL');
        } else {
          conditions.push(`p.folder_id = $${paramCounter++}`);
          values.push(folderId);
        }
      }

      // Handle tag filtering
      let tagJoin = '';
      if (tags && tags.length > 0) {
        tagJoin = `
          INNER JOIN prompt_tags pt ON p.id = pt.prompt_id
          INNER JOIN tags t ON pt.tag_id = t.id
        `;
        conditions.push(`t.name = ANY($${paramCounter++}::text[])`);
        values.push(tags);
      }

      const whereClause = conditions.join(' AND ');

      // Get total count
      const countQuery = `
        SELECT COUNT(DISTINCT p.id) as total
        FROM prompts p
        INNER JOIN search_index si ON p.id = si.prompt_id
        LEFT JOIN folders f ON p.folder_id = f.id
        ${tagJoin}
        WHERE ${whereClause}
      `;

      const countResult = await this.db.query(countQuery, values);
      const total = parseInt(countResult.rows[0].total);

      // Build sort clause
      let sortClause = '';
      switch (sort) {
        case 'date':
          sortClause = 'ORDER BY p.updated_at DESC';
          break;
        case 'usage':
          sortClause = 'ORDER BY p.usage_count DESC, p.updated_at DESC';
          break;
        case 'relevance':
        default:
          sortClause = `
            ORDER BY
              (ts_rank(si.title_vector, plainto_tsquery('english', $2)) * 2 +
               ts_rank(si.content_vector, plainto_tsquery('english', $2))) *
              (si.base_rank * si.usage_rank * si.freshness_rank) DESC,
              p.updated_at DESC
          `;
          break;
      }

      // Main search query
      const searchQuery = `
        SELECT DISTINCT
          p.id,
          p.title,
          p.description,
          p.last_used_at,
          f.id as folder_id,
          f.name as folder_name,
          f.path as folder_path,
          ts_rank(si.title_vector, plainto_tsquery('english', $2)) as title_rank,
          ts_rank(si.content_vector, plainto_tsquery('english', $2)) as content_rank,
          (ts_rank(si.title_vector, plainto_tsquery('english', $2)) * 2 +
           ts_rank(si.content_vector, plainto_tsquery('english', $2))) *
          (si.base_rank * si.usage_rank * si.freshness_rank) as relevance_score,
          ${includeContent ? 'p.content,' : ''}
          ts_headline('english', p.content, plainto_tsquery('english', $2),
            'MaxWords=25, MinWords=15, ShortWord=3, HighlightAll=false, MaxFragments=2'
          ) as snippet
        FROM prompts p
        INNER JOIN search_index si ON p.id = si.prompt_id
        LEFT JOIN folders f ON p.folder_id = f.id
        ${tagJoin}
        WHERE ${whereClause}
        ${sortClause}
        LIMIT $${paramCounter++}
        OFFSET $${paramCounter++}
      `;

      values.push(limit, offset);
      const searchResult = await this.db.query(searchQuery, values);

      // Get tags for each result
      const promptIds = searchResult.rows.map(row => row.id);
      const tagsMap = new Map<string, string[]>();

      if (promptIds.length > 0) {
        const tagsQuery = `
          SELECT pt.prompt_id, t.name
          FROM prompt_tags pt
          INNER JOIN tags t ON pt.tag_id = t.id
          WHERE pt.prompt_id = ANY($1::uuid[])
          ORDER BY t.name
        `;

        const tagsResult = await this.db.query(tagsQuery, [promptIds]);

        tagsResult.rows.forEach(row => {
          if (!tagsMap.has(row.prompt_id)) {
            tagsMap.set(row.prompt_id, []);
          }
          tagsMap.get(row.prompt_id)!.push(row.name);
        });
      }

      // Build search results
      const results: SearchResult[] = searchResult.rows.map(row => ({
        id: row.id,
        title: row.title,
        description: row.description,
        snippet: row.snippet || '',
        relevanceScore: parseFloat(row.relevance_score) || 0,
        folder: row.folder_id ? {
          id: row.folder_id,
          name: row.folder_name,
          path: row.folder_path,
        } : undefined,
        tags: tagsMap.get(row.id) || [],
        highlightedFields: {
          title: this.extractHighlightedTerms(row.title, query),
          content: this.extractHighlightedTerms(row.snippet, query),
        },
        lastUsedAt: row.last_used_at,
      }));

      // Get search suggestions (similar queries)
      const suggestions = await this.getSearchSuggestions(query, userId, 5);

      // Get facets (tags and folders with counts)
      const facets = await this.getSearchFacets(query, userId, tags, folderId);

      const searchTime = (Date.now() - startTime) / 1000;
      const totalPages = Math.ceil(total / limit);

      return {
        results,
        suggestions,
        facets,
        pagination: {
          page,
          limit,
          total,
          totalPages,
        },
        searchTime,
      };

    } catch (error) {
      logger.error('Error performing search:', error);
      throw createError('Search failed', 500);
    }
  }

  /**
   * Get search suggestions based on query
   */
  async getSearchSuggestions(query: string, userId: string, limit = 5): Promise<string[]> {
    try {
      // Simple implementation: get common words from prompt titles and content
      const suggestionQuery = `
        SELECT DISTINCT unnest(string_to_array(lower(title), ' ')) as word
        FROM prompts
        WHERE user_id = $1
          AND is_deleted = false
          AND title ILIKE $2
        UNION
        SELECT DISTINCT unnest(string_to_array(lower(name), ' ')) as word
        FROM tags
        WHERE user_id = $1
          AND is_deleted = false
          AND name ILIKE $2
        ORDER BY word
        LIMIT $3
      `;

      const result = await this.db.query(suggestionQuery, [
        userId,
        `%${query}%`,
        limit,
      ]);

      return result.rows
        .map(row => row.word)
        .filter(word => word && word.length > 2 && word !== query.toLowerCase());

    } catch (error) {
      logger.error('Error getting search suggestions:', error);
      return [];
    }
  }

  /**
   * Get search facets (tags and folders with counts)
   */
  async getSearchFacets(query: string, userId: string, selectedTags?: string[], selectedFolderId?: string): Promise<{
    tags: Array<{ name: string; count: number }>;
    folders: Array<{ id: string; name: string; count: number }>;
  }> {
    try {
      // Get tag facets
      const tagFacetsQuery = `
        SELECT t.name, COUNT(DISTINCT p.id) as count
        FROM prompts p
        INNER JOIN search_index si ON p.id = si.prompt_id
        INNER JOIN prompt_tags pt ON p.id = pt.prompt_id
        INNER JOIN tags t ON pt.tag_id = t.id
        WHERE p.user_id = $1
          AND p.is_deleted = false
          AND (
            si.content_vector @@ plainto_tsquery('english', $2) OR
            si.title_vector @@ plainto_tsquery('english', $2)
          )
          ${selectedTags && selectedTags.length > 0 ? 'AND t.name != ALL($3::text[])' : ''}
        GROUP BY t.id, t.name
        HAVING COUNT(DISTINCT p.id) > 0
        ORDER BY count DESC, t.name
        LIMIT 20
      `;

      const tagValues: any[] = [userId, query];
      if (selectedTags && selectedTags.length > 0) {
        tagValues.push(selectedTags);
      }

      const tagFacetsResult = await this.db.query(tagFacetsQuery, tagValues);

      // Get folder facets
      const folderFacetsQuery = `
        SELECT f.id, f.name, COUNT(DISTINCT p.id) as count
        FROM prompts p
        INNER JOIN search_index si ON p.id = si.prompt_id
        INNER JOIN folders f ON p.folder_id = f.id
        WHERE p.user_id = $1
          AND p.is_deleted = false
          AND f.is_deleted = false
          AND (
            si.content_vector @@ plainto_tsquery('english', $2) OR
            si.title_vector @@ plainto_tsquery('english', $2)
          )
          ${selectedFolderId ? 'AND f.id != $3' : ''}
        GROUP BY f.id, f.name
        HAVING COUNT(DISTINCT p.id) > 0
        ORDER BY count DESC, f.name
        LIMIT 20
      `;

      const folderValues = [userId, query];
      if (selectedFolderId) {
        folderValues.push(selectedFolderId);
      }

      const folderFacetsResult = await this.db.query(folderFacetsQuery, folderValues);

      return {
        tags: tagFacetsResult.rows.map(row => ({
          name: row.name,
          count: parseInt(row.count),
        })),
        folders: folderFacetsResult.rows.map(row => ({
          id: row.id,
          name: row.name,
          count: parseInt(row.count),
        })),
      };

    } catch (error) {
      logger.error('Error getting search facets:', error);
      return { tags: [], folders: [] };
    }
  }

  /**
   * Get recent searches for a user
   */
  async getRecentSearches(userId: string, limit = 10): Promise<string[]> {
    // This would typically be stored in a separate table or cache
    // For now, returning empty array as it's not implemented
    return [];
  }

  /**
   * Extract highlighted terms from text (simple implementation)
   */
  private extractHighlightedTerms(text: string, query: string): string[] {
    if (!text || !query) return [];

    const terms = query.toLowerCase().split(/\s+/);
    const words = text.toLowerCase().split(/\s+/);
    const highlighted: string[] = [];

    terms.forEach(term => {
      words.forEach(word => {
        if (word.includes(term) && !highlighted.includes(term)) {
          highlighted.push(term);
        }
      });
    });

    return highlighted;
  }

  /**
   * Perform quick search (for autocomplete/instant search)
   */
  async quickSearch(query: string, userId: string, limit = 10): Promise<SearchResult[]> {
    if (!query || query.length < 2) {
      return [];
    }

    try {
      const searchQuery = `
        SELECT
          p.id,
          p.title,
          p.description,
          f.name as folder_name,
          f.path as folder_path,
          ts_rank(si.title_vector, plainto_tsquery('english', $2)) as relevance
        FROM prompts p
        INNER JOIN search_index si ON p.id = si.prompt_id
        LEFT JOIN folders f ON p.folder_id = f.id
        WHERE p.user_id = $1
          AND p.is_deleted = false
          AND (
            si.title_vector @@ plainto_tsquery('english', $2) OR
            p.title ILIKE $3
          )
        ORDER BY relevance DESC, p.updated_at DESC
        LIMIT $4
      `;

      const result = await this.db.query(searchQuery, [
        userId,
        query,
        `%${query}%`,
        limit,
      ]);

      return result.rows.map(row => ({
        id: row.id,
        title: row.title,
        description: row.description,
        snippet: '',
        relevanceScore: parseFloat(row.relevance) || 0,
        folder: row.folder_name ? {
          id: '',
          name: row.folder_name,
          path: row.folder_path,
        } : undefined,
        tags: [],
        highlightedFields: {
          title: this.extractHighlightedTerms(row.title, query),
        },
      }));

    } catch (error) {
      logger.error('Error performing quick search:', error);
      return [];
    }
  }
}