import { DatabaseAdapter } from '../database/adapter';
import { getDatabase, getDbType } from '../database/connection';
import { SQLBuilder } from '../database/sql-builder';
import { logger } from '../config/logger';
import {
  SearchResult,
  SearchResponse,
  SearchQueryOptions,
} from '../types/models';
import { createError } from '../middleware/errorHandler';

export class SearchService {
  private db: DatabaseAdapter | null = null;
  private sqlBuilder: SQLBuilder | null = null;

  private getDB(): DatabaseAdapter {
    if (!this.db) {
      this.db = getDatabase();
    }
    return this.db;
  }

  private getSQLBuilder(): SQLBuilder {
    if (!this.sqlBuilder) {
      this.sqlBuilder = new SQLBuilder(getDbType());
    }
    return this.sqlBuilder;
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

      // Add search query condition - use SQL builder for dialect compatibility
      const sqlBuilder = this.getSQLBuilder();
      const searchParam = `$${paramCounter}`;
      conditions.push(`(
        ${sqlBuilder.ilike('p.title', searchParam)} OR
        ${sqlBuilder.ilike('p.content', searchParam)} OR
        ${sqlBuilder.ilike('p.description', searchParam)}
      )`);
      values.push(`%${query}%`);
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
        const sqlBuilder = this.getSQLBuilder();
        const anyResult = sqlBuilder.any('t.name', `$${paramCounter++}`, tags);
        conditions.push(anyResult.sql);
        values.push(...anyResult.params);
      }

      const whereClause = conditions.join(' AND ');

      // Get total count
      const countQuery = `
        SELECT COUNT(DISTINCT p.id) as total
        FROM prompts p
        LEFT JOIN folders f ON p.folder_id = f.id
        ${tagJoin}
        WHERE ${whereClause}
      `;

      const countResult = await this.getDB().query(countQuery, values);
      const total = parseInt(countResult.rows[0].total);

      // Build sort clause for outer query
      let sortClause = '';
      switch (sort) {
        case 'date':
          sortClause = 'ORDER BY updated_at DESC';
          break;
        case 'usage':
          sortClause = 'ORDER BY usage_count DESC, updated_at DESC';
          break;
        case 'relevance':
        default:
          // Simple relevance: title matches first, then by update date
          sortClause = `
            ORDER BY
              relevance_score DESC,
              updated_at DESC
          `;
          break;
      }

      // Main search query
      // Use DISTINCT ON to handle tag joins properly
      const searchQuery = `
        SELECT DISTINCT ON (p.id)
          p.id,
          p.title,
          p.description,
          p.last_used_at,
          p.usage_count,
          p.created_at,
          p.updated_at,
          f.id as folder_id,
          f.name as folder_name,
          ${includeContent ? 'p.content,' : ''}
          CASE WHEN ${this.getSQLBuilder().ilike('p.title', '$2')} THEN 1.0 ELSE 0.5 END as relevance_score
        FROM prompts p
        LEFT JOIN folders f ON p.folder_id = f.id
        ${tagJoin}
        WHERE ${whereClause}
        ORDER BY p.id, p.updated_at DESC
      `;

      // Apply sorting and pagination in outer query
      const paginatedQuery = `
        SELECT * FROM (${searchQuery}) subquery
        ${sortClause}
        LIMIT $${paramCounter++}
        OFFSET $${paramCounter++}
      `;

      values.push(limit, offset);
      const searchResult = await this.getDB().query(paginatedQuery, values);

      // Get tags for each result
      const promptIds = searchResult.rows.map(row => row.id);
      const tagsMap = new Map<string, string[]>();

      if (promptIds.length > 0) {
        const sqlBuilder = this.getSQLBuilder();
        const anyResult = sqlBuilder.any('pt.prompt_id', '$1', promptIds);
        const tagsQuery = `
          SELECT pt.prompt_id, t.name
          FROM prompt_tags pt
          INNER JOIN tags t ON pt.tag_id = t.id
          WHERE ${anyResult.sql}
          ORDER BY t.name
        `;

        const tagsResult = await this.getDB().query(tagsQuery, anyResult.params);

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
        snippet: '',
        relevanceScore: parseFloat(row.relevance_score) || 0,
        folder: row.folder_id ? {
          id: row.folder_id,
          name: row.folder_name,
          path: '',
        } : undefined,
        tags: tagsMap.get(row.id) || [],
        highlightedFields: {
          title: [],
          content: [],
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
          AND ${this.getSQLBuilder().ilike('title', '$2')}
        UNION
        SELECT DISTINCT unnest(string_to_array(lower(name), ' ')) as word
        FROM tags
        WHERE user_id = $1
          AND is_deleted = false
          AND ${this.getSQLBuilder().ilike('name', '$2')}
        ORDER BY word
        LIMIT $3
      `;

      const result = await this.getDB().query(suggestionQuery, [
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
      // Get tag facets - simplified without search_index
      const tagFacetsQuery = `
        SELECT t.name, COUNT(DISTINCT p.id) as count
        FROM prompts p
        INNER JOIN prompt_tags pt ON p.id = pt.prompt_id
        INNER JOIN tags t ON pt.tag_id = t.id
        WHERE p.user_id = $1
          AND p.is_deleted = false
          AND (
            ${this.getSQLBuilder().ilike('p.title', '$2')} OR
            ${this.getSQLBuilder().ilike('p.content', '$2')} OR
            ${this.getSQLBuilder().ilike('p.description', '$2')}
          )
          ${selectedTags && selectedTags.length > 0 ? 'AND t.name != ALL($3::text[])' : ''}
        GROUP BY t.id, t.name
        HAVING COUNT(DISTINCT p.id) > 0
        ORDER BY count DESC, t.name
        LIMIT 20
      `;

      const tagValues: any[] = [userId, `%${query}%`];
      if (selectedTags && selectedTags.length > 0) {
        tagValues.push(selectedTags);
      }

      const tagFacetsResult = await this.getDB().query(tagFacetsQuery, tagValues);

      // Get folder facets - simplified without search_index
      const folderFacetsQuery = `
        SELECT f.id, f.name, COUNT(DISTINCT p.id) as count
        FROM prompts p
        INNER JOIN folders f ON p.folder_id = f.id
        WHERE p.user_id = $1
          AND p.is_deleted = false
          AND f.is_deleted = false
          AND (
            ${this.getSQLBuilder().ilike('p.title', '$2')} OR
            ${this.getSQLBuilder().ilike('p.content', '$2')} OR
            ${this.getSQLBuilder().ilike('p.description', '$2')}
          )
          ${selectedFolderId ? 'AND f.id != $3' : ''}
        GROUP BY f.id, f.name
        HAVING COUNT(DISTINCT p.id) > 0
        ORDER BY count DESC, f.name
        LIMIT 20
      `;

      const folderValues = [userId, `%${query}%`];
      if (selectedFolderId) {
        folderValues.push(selectedFolderId);
      }

      const folderFacetsResult = await this.getDB().query(folderFacetsQuery, folderValues);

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
          CASE WHEN ${this.getSQLBuilder().ilike('p.title', '$2')} THEN 1.0 ELSE 0.5 END as relevance
        FROM prompts p
        LEFT JOIN folders f ON p.folder_id = f.id
        WHERE p.user_id = $1
          AND p.is_deleted = false
          AND ${this.getSQLBuilder().ilike('p.title', '$2')}
        ORDER BY relevance DESC, p.updated_at DESC
        LIMIT $3
      `;

      const result = await this.getDB().query(searchQuery, [
        userId,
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