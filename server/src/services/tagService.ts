import { DatabaseAdapter } from '../database/adapter';
import { getDatabase, getDbType } from '../database/connection';
import { SQLBuilder } from '../database/sql-builder';
import { logger } from '../config/logger';
import {
  Tag,
  CreateTagInput,
  UpdateTagInput,
  TagQueryOptions,
} from '../types/models';
import { createError } from '../middleware/errorHandler';

export class TagService {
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
   * Get all tags for a user with filtering and sorting
   */
  async getTags(options: TagQueryOptions): Promise<{
    tags: Tag[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const {
      userId,
      page = 1,
      limit = 50,
      sort = 'name',
      order = 'asc',
      includeDeleted = false,
    } = options;

    // Validate sort field
    const validSortFields = ['name', 'usage_count', 'created_at', 'updated_at'];
    const sortField = validSortFields.includes(sort) ? sort : 'name';
    const sortOrder = order === 'asc' ? 'ASC' : 'DESC';

    // Calculate offset
    const offset = (page - 1) * limit;

    // Build WHERE conditions
    const conditions: string[] = ['t.user_id = $1'];
    const values: any[] = [userId];

    if (!includeDeleted) {
      conditions.push('t.is_deleted = false');
    }

    const whereClause = conditions.join(' AND ');

    try {
      // Get total count
      const countQuery = `
        SELECT COUNT(*) as total
        FROM tags t
        WHERE ${whereClause}
      `;
      const countResult = await this.getDB().query(countQuery, values);
      const total = parseInt(countResult.rows[0].total);

      // Get tags with pagination
      const dataQuery = `
        SELECT
          t.id,
          t.user_id,
          t.name,
          t.color,
          t.description,
          t.usage_count,
          t.metadata,
          t.is_deleted,
          t.created_at,
          t.updated_at
        FROM tags t
        WHERE ${whereClause}
        ORDER BY t.${sortField} ${sortOrder}
        LIMIT $${values.length + 1}
        OFFSET $${values.length + 2}
      `;

      values.push(limit, offset);
      const result = await this.getDB().query(dataQuery, values);

      const tags: Tag[] = result.rows.map(row => ({
        id: row.id,
        userId: row.user_id,
        name: row.name,
        color: row.color,
        description: row.description,
        usageCount: row.usage_count,
        metadata: row.metadata || {},
        isDeleted: row.is_deleted,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      }));

      const totalPages = Math.ceil(total / limit);

      return {
        tags,
        total,
        page,
        limit,
        totalPages,
      };

    } catch (error) {
      logger.error('Error fetching tags:', error);
      throw createError('Failed to fetch tags', 500);
    }
  }

  /**
   * Get tag by ID
   */
  async getTagById(id: string, userId: string): Promise<Tag | null> {
    const query = `
      SELECT
        t.id,
        t.user_id,
        t.name,
        t.color,
        t.description,
        t.usage_count,
        t.metadata,
        t.is_deleted,
        t.created_at,
        t.updated_at
      FROM tags t
      WHERE t.id = $1 AND t.user_id = $2 AND t.is_deleted = false
    `;

    try {
      const result = await this.getDB().query(query, [id, userId]);

      if (result.rows.length === 0) {
        return null;
      }

      const row = result.rows[0];
      return {
        id: row.id,
        userId: row.user_id,
        name: row.name,
        color: row.color,
        description: row.description,
        usageCount: row.usage_count,
        metadata: row.metadata || {},
        isDeleted: row.is_deleted,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      };

    } catch (error) {
      logger.error('Error fetching tag by ID:', error);
      throw createError('Failed to fetch tag', 500);
    }
  }

  /**
   * Get tag by name
   */
  async getTagByName(name: string, userId: string): Promise<Tag | null> {
    const query = `
      SELECT
        t.id,
        t.user_id,
        t.name,
        t.color,
        t.description,
        t.usage_count,
        t.metadata,
        t.is_deleted,
        t.created_at,
        t.updated_at
      FROM tags t
      WHERE t.name = $1 AND t.user_id = $2 AND t.is_deleted = false
    `;

    try {
      const result = await this.getDB().query(query, [name, userId]);

      if (result.rows.length === 0) {
        return null;
      }

      const row = result.rows[0];
      return {
        id: row.id,
        userId: row.user_id,
        name: row.name,
        color: row.color,
        description: row.description,
        usageCount: row.usage_count,
        metadata: row.metadata || {},
        isDeleted: row.is_deleted,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      };

    } catch (error) {
      logger.error('Error fetching tag by name:', error);
      throw createError('Failed to fetch tag', 500);
    }
  }

  /**
   * Create a new tag
   */
  async createTag(userId: string, input: CreateTagInput): Promise<Tag> {
    try {
      // Check for duplicate name
      const existingTag = await this.getTagByName(input.name, userId);
      if (existingTag) {
        throw createError('A tag with this name already exists', 409);
      }

      const insertQuery = `
        INSERT INTO tags (user_id, name, color, description, metadata)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING id, user_id, name, color, description, usage_count, metadata, is_deleted, created_at, updated_at
      `;

      const result = await this.getDB().query(insertQuery, [
        userId,
        input.name,
        input.color || '#6B7280',
        input.description || null,
        input.metadata || {},
      ]);

      const row = result.rows[0];
      return {
        id: row.id,
        userId: row.user_id,
        name: row.name,
        color: row.color,
        description: row.description,
        usageCount: row.usage_count,
        metadata: row.metadata || {},
        isDeleted: row.is_deleted,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      };

    } catch (error) {
      if (error.statusCode) {
        throw error;
      }

      if (error.code === '23505') { // Unique constraint violation
        throw createError('A tag with this name already exists', 409);
      }

      logger.error('Error creating tag:', error);
      throw createError('Failed to create tag', 500);
    }
  }

  /**
   * Update tag
   */
  async updateTag(id: string, userId: string, input: UpdateTagInput): Promise<Tag> {
    try {
      // Check if tag exists and belongs to user
      const existingTag = await this.getTagById(id, userId);
      if (!existingTag) {
        throw createError('Tag not found', 404);
      }

      // Check for duplicate name if name is being changed
      if (input.name && input.name !== existingTag.name) {
        const duplicateTag = await this.getTagByName(input.name, userId);
        if (duplicateTag) {
          throw createError('A tag with this name already exists', 409);
        }
      }

      // Build update query dynamically
      const updates: string[] = [];
      const values: any[] = [id, userId];
      let paramCounter = 3;

      if (input.name !== undefined) {
        updates.push(`name = $${paramCounter++}`);
        values.push(input.name);
      }

      if (input.color !== undefined) {
        updates.push(`color = $${paramCounter++}`);
        values.push(input.color);
      }

      if (input.description !== undefined) {
        updates.push(`description = $${paramCounter++}`);
        values.push(input.description);
      }

      if (input.metadata !== undefined) {
        updates.push(`metadata = $${paramCounter++}`);
        values.push(input.metadata);
      }

      if (updates.length === 0) {
        throw createError('No valid fields to update', 400);
      }

      const updateQuery = `
        UPDATE tags
        SET ${updates.join(', ')}, updated_at = CURRENT_TIMESTAMP
        WHERE id = $1 AND user_id = $2 AND is_deleted = false
        RETURNING id, user_id, name, color, description, usage_count, metadata, is_deleted, created_at, updated_at
      `;

      const result = await this.getDB().query(updateQuery, values);

      if (result.rows.length === 0) {
        throw createError('Tag not found', 404);
      }

      const row = result.rows[0];
      return {
        id: row.id,
        userId: row.user_id,
        name: row.name,
        color: row.color,
        description: row.description,
        usageCount: row.usage_count,
        metadata: row.metadata || {},
        isDeleted: row.is_deleted,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      };

    } catch (error) {
      if (error.statusCode) {
        throw error;
      }

      if (error.code === '23505') { // Unique constraint violation
        throw createError('A tag with this name already exists', 409);
      }

      logger.error('Error updating tag:', error);
      throw createError('Failed to update tag', 500);
    }
  }

  /**
   * Delete tag (soft delete)
   */
  async deleteTag(id: string, userId: string): Promise<void> {
    try {
      const result = await this.getDB().query(
        'UPDATE tags SET is_deleted = true, updated_at = CURRENT_TIMESTAMP WHERE id = $1 AND user_id = $2 AND is_deleted = false',
        [id, userId]
      );

      if (result.rowCount === 0) {
        throw createError('Tag not found', 404);
      }

      // Note: We don't remove tag associations when soft deleting
      // This preserves data integrity and allows for recovery

    } catch (error) {
      if (error.statusCode) {
        throw error;
      }

      logger.error('Error deleting tag:', error);
      throw createError('Failed to delete tag', 500);
    }
  }

  /**
   * Get tag usage statistics
   */
  async getTagUsage(id: string, userId: string): Promise<{
    tag: Tag;
    promptCount: number;
    recentPrompts: Array<{
      id: string;
      title: string;
      lastUsedAt?: Date;
    }>;
  }> {
    try {
      const tag = await this.getTagById(id, userId);
      if (!tag) {
        throw createError('Tag not found', 404);
      }

      // Get prompt count and recent prompts using this tag
      const usageQuery = `
        SELECT
          COUNT(*) as prompt_count,
          array_agg(
            json_build_object(
              'id', p.id,
              'title', p.title,
              'lastUsedAt', p.last_used_at
            )
            ORDER BY p.last_used_at DESC NULLS LAST
            LIMIT 5
          ) as recent_prompts
        FROM prompt_tags pt
        INNER JOIN prompts p ON pt.prompt_id = p.id
        WHERE pt.tag_id = $1
          AND p.user_id = $2
          AND p.is_deleted = false
      `;

      const result = await this.getDB().query(usageQuery, [id, userId]);
      const row = result.rows[0];

      return {
        tag,
        promptCount: parseInt(row.prompt_count) || 0,
        recentPrompts: row.recent_prompts || [],
      };

    } catch (error) {
      if (error.statusCode) {
        throw error;
      }

      logger.error('Error fetching tag usage:', error);
      throw createError('Failed to fetch tag usage', 500);
    }
  }

  /**
   * Get popular tags for user
   */
  async getPopularTags(userId: string, limit = 20): Promise<Tag[]> {
    try {
      const result = await this.getTags({
        userId,
        limit,
        sort: 'usage_count',
        order: 'desc',
      });

      return result.tags.filter(tag => tag.usageCount > 0);

    } catch (error) {
      logger.error('Error fetching popular tags:', error);
      throw createError('Failed to fetch popular tags', 500);
    }
  }

  /**
   * Search tags by name (for autocomplete)
   */
  async searchTags(userId: string, query: string, limit = 10): Promise<Tag[]> {
    try {
      const searchQuery = `
        SELECT
          t.id,
          t.user_id,
          t.name,
          t.color,
          t.description,
          t.usage_count,
          t.metadata,
          t.is_deleted,
          t.created_at,
          t.updated_at
        FROM tags t
        WHERE t.user_id = $1
          AND t.is_deleted = false
          AND ${this.getSQLBuilder().ilike('t.name', '$2')}
        ORDER BY t.usage_count DESC, t.name ASC
        LIMIT $3
      `;

      const result = await this.getDB().query(searchQuery, [userId, `%${query}%`, limit]);

      return result.rows.map(row => ({
        id: row.id,
        userId: row.user_id,
        name: row.name,
        color: row.color,
        description: row.description,
        usageCount: row.usage_count,
        metadata: row.metadata || {},
        isDeleted: row.is_deleted,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      }));

    } catch (error) {
      logger.error('Error searching tags:', error);
      throw createError('Failed to search tags', 500);
    }
  }

  /**
   * Get or create tags by names (used internally by prompt service)
   */
  async getOrCreateTags(userId: string, tagNames: string[]): Promise<Tag[]> {
    if (tagNames.length === 0) {
      return [];
    }

    try {
      const tags: Tag[] = [];

      for (const name of tagNames) {
        let tag = await this.getTagByName(name, userId);

        if (!tag) {
          tag = await this.createTag(userId, { name });
        }

        tags.push(tag);
      }

      return tags;

    } catch (error) {
      logger.error('Error getting or creating tags:', error);
      throw createError('Failed to process tags', 500);
    }
  }

  /**
   * Get tag statistics for user dashboard
   */
  async getTagStatistics(userId: string): Promise<{
    totalTags: number;
    averageTagsPerPrompt: number;
    mostUsedTag?: Tag;
    recentlyCreatedTags: Tag[];
  }> {
    try {
      // Get basic stats
      const statsQuery = `
        SELECT
          COUNT(*) as total_tags,
          (
            SELECT AVG(tag_count)::numeric(10,2)
            FROM (
              SELECT COUNT(pt.tag_id) as tag_count
              FROM prompts p
              LEFT JOIN prompt_tags pt ON p.id = pt.prompt_id
              WHERE p.user_id = $1 AND p.is_deleted = false
              GROUP BY p.id
            ) avg_calc
          ) as avg_tags_per_prompt
        FROM tags t
        WHERE t.user_id = $1 AND t.is_deleted = false
      `;

      const statsResult = await this.getDB().query(statsQuery, [userId]);
      const stats = statsResult.rows[0];

      // Get most used tag
      const mostUsedQuery = `
        SELECT
          t.id,
          t.user_id,
          t.name,
          t.color,
          t.description,
          t.usage_count,
          t.metadata,
          t.is_deleted,
          t.created_at,
          t.updated_at
        FROM tags t
        WHERE t.user_id = $1 AND t.is_deleted = false AND t.usage_count > 0
        ORDER BY t.usage_count DESC
        LIMIT 1
      `;

      const mostUsedResult = await this.getDB().query(mostUsedQuery, [userId]);
      const mostUsedTag = mostUsedResult.rows.length > 0 ? {
        id: mostUsedResult.rows[0].id,
        userId: mostUsedResult.rows[0].user_id,
        name: mostUsedResult.rows[0].name,
        color: mostUsedResult.rows[0].color,
        description: mostUsedResult.rows[0].description,
        usageCount: mostUsedResult.rows[0].usage_count,
        metadata: mostUsedResult.rows[0].metadata || {},
        isDeleted: mostUsedResult.rows[0].is_deleted,
        createdAt: mostUsedResult.rows[0].created_at,
        updatedAt: mostUsedResult.rows[0].updated_at,
      } : undefined;

      // Get recently created tags
      const recentTagsResult = await this.getTags({
        userId,
        limit: 5,
        sort: 'created_at',
        order: 'desc',
      });

      return {
        totalTags: parseInt(stats.total_tags) || 0,
        averageTagsPerPrompt: parseFloat(stats.avg_tags_per_prompt) || 0,
        mostUsedTag,
        recentlyCreatedTags: recentTagsResult.tags,
      };

    } catch (error) {
      logger.error('Error fetching tag statistics:', error);
      throw createError('Failed to fetch tag statistics', 500);
    }
  }
}