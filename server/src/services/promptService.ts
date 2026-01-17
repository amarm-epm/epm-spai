import { DatabaseAdapter } from '../database/adapter';
import { getDatabase, getDbType } from '../database/connection';
import { SQLBuilder } from '../database/sql-builder';
import { logger } from '../config/logger';
import { randomUUID } from 'crypto';
import {
  Prompt,
  PromptWithTags,
  CreatePromptInput,
  UpdatePromptInput,
  PromptQueryOptions,
  BulkUpdateInput,
  BulkDeleteInput,
} from '../types/models';
import { createError } from '../middleware/errorHandler';

export class PromptService {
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
   * Get prompts with filtering, pagination, and sorting
   */
  async getPrompts(options: PromptQueryOptions): Promise<{
    prompts: PromptWithTags[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const {
      userId,
      page = 1,
      limit = 20,
      folderId,
      tags,
      search,
      favorite,
      template,
      sort = 'updated_at',
      order = 'desc',
      includeDeleted = false,
    } = options;

    // Build WHERE conditions
    const conditions: string[] = ['p.user_id = $1'];
    const values: any[] = [userId];
    let paramCounter = 2;

    if (!includeDeleted) {
      conditions.push('p.is_deleted = false');
    }

    if (folderId !== undefined) {
      if (folderId === null || folderId === '') {
        conditions.push('p.folder_id IS NULL');
      } else {
        conditions.push(`p.folder_id = $${paramCounter++}`);
        values.push(folderId);
      }
    }

    if (favorite !== undefined) {
      conditions.push(`p.is_favorite = $${paramCounter++}`);
      values.push(favorite);
    }

    if (template !== undefined) {
      conditions.push(`p.is_template = $${paramCounter++}`);
      values.push(template);
    }

    if (search) {
      const sqlBuilder = this.getSQLBuilder();
      const searchParam = `$${paramCounter}`;
      conditions.push(`(
        ${sqlBuilder.ilike('p.title', searchParam)} OR
        ${sqlBuilder.ilike('p.content', searchParam)} OR
        ${sqlBuilder.ilike('p.description', searchParam)}
      )`);
      values.push(`%${search}%`);
      paramCounter++;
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

    // Validate sort field
    const validSortFields = ['title', 'created_at', 'updated_at', 'usage_count', 'last_used_at'];
    const sortField = validSortFields.includes(sort) ? sort : 'updated_at';
    const sortOrder = order === 'asc' ? 'ASC' : 'DESC';

    // Calculate offset
    const offset = (page - 1) * limit;

    // Build the main query
    const baseQuery = `
      FROM prompts p
      LEFT JOIN folders f ON p.folder_id = f.id
      ${tagJoin}
      WHERE ${conditions.join(' AND ')}
    `;

    // Get total count
    const countQuery = `SELECT COUNT(DISTINCT p.id) as total ${baseQuery}`;
    const countResult = await this.getDB().query(countQuery, values);
    const total = parseInt(countResult.rows[0].total);

    // Get prompts with pagination
    const dataQuery = `
      SELECT DISTINCT
        p.id,
        p.user_id,
        p.folder_id,
        p.title,
        p.content,
        p.description,
        p.variables,
        p.metadata,
        p.usage_count,
        p.last_used_at,
        p.file_size,
        p.is_favorite,
        p.is_template,
        p.is_deleted,
        p.created_at,
        p.updated_at,
        f.name as folder_name,
        f.path as folder_path
      ${baseQuery}
      ORDER BY p.${sortField} ${sortOrder}
      LIMIT $${paramCounter++}
      OFFSET $${paramCounter++}
    `;

    values.push(limit, offset);

    try {
      const result = await this.getDB().query(dataQuery, values);

      // Get tags for each prompt
      const promptIds = result.rows.map(row => row.id);
      const tagsMap = new Map<string, any[]>();

      if (promptIds.length > 0) {
        const sqlBuilder = this.getSQLBuilder();
        const anyResult = sqlBuilder.any('pt.prompt_id', '$1', promptIds);
        const tagsQuery = `
          SELECT
            pt.prompt_id,
            t.id,
            t.name,
            t.color,
            t.description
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
          tagsMap.get(row.prompt_id)!.push({
            id: row.id,
            name: row.name,
            color: row.color,
            description: row.description,
          });
        });
      }

      const prompts: PromptWithTags[] = result.rows.map(row => ({
        id: row.id,
        userId: row.user_id,
        folderId: row.folder_id,
        title: row.title,
        content: row.content,
        description: row.description,
        variables: row.variables || [],
        metadata: row.metadata || {},
        usageCount: row.usage_count,
        lastUsedAt: row.last_used_at,
        fileSize: row.file_size,
        isFavorite: row.is_favorite,
        isTemplate: row.is_template,
        isDeleted: row.is_deleted,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        tags: tagsMap.get(row.id) || [],
        folder: row.folder_id ? {
          id: row.folder_id,
          name: row.folder_name,
          path: row.folder_path,
        } : undefined,
      }));

      const totalPages = Math.ceil(total / limit);

      return {
        prompts,
        total,
        page,
        limit,
        totalPages,
      };

    } catch (error) {
      logger.error('Error fetching prompts:', error);
      throw createError('Failed to fetch prompts', 500);
    }
  }

  /**
   * Get prompt by ID with tags
   */
  async getPromptById(id: string, userId: string): Promise<PromptWithTags | null> {
    const query = `
      SELECT
        p.id,
        p.user_id,
        p.folder_id,
        p.title,
        p.content,
        p.description,
        p.variables,
        p.metadata,
        p.usage_count,
        p.last_used_at,
        p.file_size,
        p.is_favorite,
        p.is_template,
        p.is_deleted,
        p.created_at,
        p.updated_at,
        f.name as folder_name,
        f.path as folder_path
      FROM prompts p
      LEFT JOIN folders f ON p.folder_id = f.id
      WHERE p.id = $1 AND p.user_id = $2 AND p.is_deleted = false
    `;

    try {
      const result = await this.getDB().query(query, [id, userId]);

      if (result.rows.length === 0) {
        return null;
      }

      const row = result.rows[0];

      // Get tags for the prompt
      const tagsQuery = `
        SELECT
          t.id,
          t.name,
          t.color,
          t.description
        FROM prompt_tags pt
        INNER JOIN tags t ON pt.tag_id = t.id
        WHERE pt.prompt_id = $1
        ORDER BY t.name
      `;

      const tagsResult = await this.getDB().query(tagsQuery, [id]);

      return {
        id: row.id,
        userId: row.user_id,
        folderId: row.folder_id,
        title: row.title,
        content: row.content,
        description: row.description,
        variables: row.variables || [],
        metadata: row.metadata || {},
        usageCount: row.usage_count,
        lastUsedAt: row.last_used_at,
        fileSize: row.file_size,
        isFavorite: row.is_favorite,
        isTemplate: row.is_template,
        isDeleted: row.is_deleted,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        tags: tagsResult.rows.map(tagRow => ({
          id: tagRow.id,
          userId: tagRow.user_id,
          name: tagRow.name,
          color: tagRow.color,
          description: tagRow.description,
          usageCount: tagRow.usage_count || 0,
          metadata: tagRow.metadata || {},
          isDeleted: tagRow.is_deleted || false,
          createdAt: new Date(tagRow.created_at),
          updatedAt: new Date(tagRow.updated_at),
        })),
        folder: row.folder_id ? {
          id: row.folder_id,
          name: row.folder_name,
          path: row.folder_path,
        } : undefined,
      };

    } catch (error) {
      logger.error('Error fetching prompt by ID:', error);
      throw createError('Failed to fetch prompt', 500);
    }
  }

  /**
   * Create a new prompt
   */
  async createPrompt(userId: string, input: CreatePromptInput): Promise<PromptWithTags> {
    const db = this.getDB();

    try {
      await db.query('BEGIN');

      // Validate folder if specified
      if (input.folderId) {
        const folderCheck = await db.query(
          'SELECT id FROM folders WHERE id = $1 AND user_id = $2 AND is_deleted = false',
          [input.folderId, userId]
        );

        if (folderCheck.rows.length === 0) {
          throw createError('Folder not found', 404);
        }
      }

      // Insert the prompt
      const sqlBuilder = this.getSQLBuilder();
      const dbType = getDbType();
      
      // Generate UUID for the prompt
      const promptId = randomUUID();
      
      // Prepare parameters
      const isTemplateValue = dbType === 'sqlite' 
        ? (input.isTemplate ? 1 : 0)
        : (input.isTemplate || false);
      
      const insertParams = [
        promptId, // Include UUID in INSERT
        userId,
        input.folderId || null,
        input.title,
        input.content,
        input.description || null,
        JSON.stringify(input.variables || []),
        JSON.stringify(input.metadata || {}),
        isTemplateValue,
      ];

      let prompt: any;

      if (dbType === 'sqlite') {
        // SQLite: INSERT with UUID, then SELECT
        const insertQuery = `
          INSERT INTO prompts (
            id, user_id, folder_id, title, content, description, variables, metadata, is_template
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        `;
        
        const { sql: insertSQL, params } = sqlBuilder.buildParamQuery(insertQuery, insertParams);
        await db.query(insertSQL, params);
        
        // Fetch the created prompt using the UUID we generated
        const selectQuery = `
          SELECT id, user_id, folder_id, title, content, description, variables, metadata,
                 usage_count, last_used_at, file_size, is_favorite, is_template, is_deleted,
                 created_at, updated_at
          FROM prompts
          WHERE id = ?
        `;
        const promptResult = await db.query(selectQuery, [promptId]);
        if (!promptResult.rows || promptResult.rows.length === 0) {
          throw new Error(`Failed to fetch created prompt with id: ${promptId}`);
        }
        prompt = promptResult.rows[0];
      } else {
        // PostgreSQL: Use RETURNING with UUID
        const insertPromptQuery = `
          INSERT INTO prompts (
            id, user_id, folder_id, title, content, description, variables, metadata, is_template
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
          RETURNING id, user_id, folder_id, title, content, description, variables, metadata,
                    usage_count, last_used_at, file_size, is_favorite, is_template, is_deleted,
                    created_at, updated_at
        `;
        
        const promptResult = await db.query(insertPromptQuery, insertParams);
        prompt = promptResult.rows[0];
      }

      // Handle tags if provided
      const tags: any[] = [];
      if (input.tags && input.tags.length > 0) {
        // Get or create tags
        for (const tagName of input.tags) {
          // Try to get existing tag
          let tagResult;
          if (dbType === 'sqlite') {
            const tagSelectQuery = 'SELECT id, name, color, description FROM tags WHERE user_id = ? AND name = ? AND is_deleted = 0';
            tagResult = await db.query(tagSelectQuery, [userId, tagName]);
          } else {
            const tagSelectQuery = 'SELECT id, name, color, description FROM tags WHERE user_id = $1 AND name = $2 AND is_deleted = false';
            tagResult = await db.query(tagSelectQuery, [userId, tagName]);
          }

          if (tagResult.rows.length === 0) {
            // Create new tag
            const tagId = randomUUID();
            
            if (dbType === 'sqlite') {
              const insertTagQuery = 'INSERT INTO tags (id, user_id, name) VALUES (?, ?, ?)';
              await db.query(insertTagQuery, [tagId, userId, tagName]);
              const tagFetchQuery = 'SELECT id, name, color, description FROM tags WHERE id = ?';
              tagResult = await db.query(tagFetchQuery, [tagId]);
            } else {
              tagResult = await db.query(
                'INSERT INTO tags (id, user_id, name) VALUES ($1, $2, $3) RETURNING id, name, color, description',
                [tagId, userId, tagName]
              );
            }
          }

          const tag = tagResult.rows[0];
          tags.push(tag);

          // Associate tag with prompt
          if (dbType === 'sqlite') {
            const associateTagQuery = 'INSERT INTO prompt_tags (prompt_id, tag_id, created_by) VALUES (?, ?, ?)';
            await db.query(associateTagQuery, [promptId, tag.id, userId]);
          } else {
            const associateTagQuery = 'INSERT INTO prompt_tags (prompt_id, tag_id, created_by) VALUES ($1, $2, $3)';
            await db.query(associateTagQuery, [promptId, tag.id, userId]);
          }
        }
      }

      await db.query('COMMIT');

      return {
        id: prompt.id,
        userId: prompt.user_id,
        folderId: prompt.folder_id,
        title: prompt.title,
        content: prompt.content,
        description: prompt.description,
        variables: prompt.variables || [],
        metadata: prompt.metadata || {},
        usageCount: prompt.usage_count,
        lastUsedAt: prompt.last_used_at,
        fileSize: prompt.file_size,
        isFavorite: prompt.is_favorite,
        isTemplate: prompt.is_template,
        isDeleted: prompt.is_deleted,
        createdAt: prompt.created_at,
        updatedAt: prompt.updated_at,
        tags,
      };

    } catch (error) {
      try {
        await db.query('ROLLBACK');
      } catch (rollbackError) {
        // Ignore rollback errors
      }

      if (error.statusCode) {
        throw error;
      }

      logger.error('Error creating prompt:', error);
      throw createError('Failed to create prompt', 500);
    } finally {
    }
  }

  /**
   * Update prompt
   */
  async updatePrompt(id: string, userId: string, input: UpdatePromptInput): Promise<PromptWithTags> {
    const db = this.getDB();
    const sqlBuilder = this.getSQLBuilder();
    const dbType = getDbType();

    try {
      await db.beginTransaction();

      // Check if prompt exists and belongs to user
      const existingPromptQuery = sqlBuilder.buildParamQuery(
        'SELECT id FROM prompts WHERE id = $1 AND user_id = $2 AND is_deleted = ' + sqlBuilder.boolean(false),
        [id, userId]
      );
      const existingPrompt = await db.query(existingPromptQuery.sql, existingPromptQuery.params);

      if (existingPrompt.rows.length === 0) {
        throw createError('Prompt not found', 404);
      }

      // Validate folder if specified
      if (input.folderId !== null && input.folderId !== undefined) {
        const folderCheckQuery = sqlBuilder.buildParamQuery(
          'SELECT id FROM folders WHERE id = $1 AND user_id = $2 AND is_deleted = ' + sqlBuilder.boolean(false),
          [input.folderId, userId]
        );
        const folderCheck = await db.query(folderCheckQuery.sql, folderCheckQuery.params);

        if (folderCheck.rows.length === 0) {
          throw createError('Folder not found', 404);
        }
      }

      // Build update query dynamically
      // Use PostgreSQL-style $N placeholders, buildParamQuery will convert to ? for SQLite
      const updates: string[] = [];
      const rawValues: any[] = [];
      let paramIndex = 1;

      if (input.title !== undefined) {
        updates.push(`title = $${paramIndex++}`);
        rawValues.push(input.title);
      }

      if (input.content !== undefined) {
        updates.push(`content = $${paramIndex++}`);
        rawValues.push(input.content);
      }

      if (input.description !== undefined) {
        updates.push(`description = $${paramIndex++}`);
        rawValues.push(input.description);
      }

      if (input.folderId !== undefined) {
        updates.push(`folder_id = $${paramIndex++}`);
        rawValues.push(input.folderId);
      }

      if (input.variables !== undefined) {
        updates.push(`variables = $${paramIndex++}`);
        rawValues.push(JSON.stringify(input.variables));
      }

      if (input.metadata !== undefined) {
        updates.push(`metadata = $${paramIndex++}`);
        rawValues.push(JSON.stringify(input.metadata));
      }

      if (input.isFavorite !== undefined) {
        updates.push(`is_favorite = $${paramIndex++}`);
        rawValues.push(dbType === 'sqlite' ? (input.isFavorite ? 1 : 0) : input.isFavorite);
      }

      if (input.isTemplate !== undefined) {
        updates.push(`is_template = $${paramIndex++}`);
        rawValues.push(dbType === 'sqlite' ? (input.isTemplate ? 1 : 0) : input.isTemplate);
      }

      if (updates.length === 0 && !input.tags) {
        throw createError('No valid fields to update', 400);
      }

      // Update prompt if there are fields to update
      let updatedPrompt: any;
      if (updates.length > 0) {
        // Build the query with PostgreSQL-style parameters first
        // Then convert to SQLite if needed
        const allParams = [...rawValues, id, userId];
        
        // Build query with $1, $2, etc. placeholders
        let updateQuery = `
          UPDATE prompts
          SET ${updates.join(', ')}, updated_at = ${sqlBuilder.currentTimestamp()}
          WHERE id = $${rawValues.length + 1} AND user_id = $${rawValues.length + 2} AND is_deleted = ${sqlBuilder.boolean(false)}
        `;

        // Convert to SQLite format if needed
        const { sql: updateSQL, params: updateParams } = sqlBuilder.buildParamQuery(updateQuery, allParams);
        
        if (dbType === 'sqlite') {
          // SQLite doesn't support RETURNING, so we need to SELECT after UPDATE
          await db.query(updateSQL, updateParams);
          
          // Fetch updated prompt
          const selectQuery = sqlBuilder.buildParamQuery(
            'SELECT id, user_id, folder_id, title, content, description, variables, metadata, usage_count, last_used_at, file_size, is_favorite, is_template, is_deleted, created_at, updated_at FROM prompts WHERE id = $1 AND user_id = $2',
            [id, userId]
          );
          const selectResult = await db.query(selectQuery.sql, selectQuery.params);
          updatedPrompt = selectResult.rows[0];
        } else {
          // PostgreSQL supports RETURNING
          const updateQueryWithReturning = updateSQL.replace(
            'WHERE',
            'RETURNING id, user_id, folder_id, title, content, description, variables, metadata, usage_count, last_used_at, file_size, is_favorite, is_template, is_deleted, created_at, updated_at WHERE'
          );
          const result = await db.query(updateQueryWithReturning, updateParams);
          updatedPrompt = result.rows[0];
        }
      } else {
        // If only tags are being updated, get current prompt data
        const selectQuery = sqlBuilder.buildParamQuery(
          'SELECT id, user_id, folder_id, title, content, description, variables, metadata, usage_count, last_used_at, file_size, is_favorite, is_template, is_deleted, created_at, updated_at FROM prompts WHERE id = $1 AND user_id = $2',
          [id, userId]
        );
        const result = await db.query(selectQuery.sql, selectQuery.params);
        updatedPrompt = result.rows[0];
      }

      // Handle tags if provided
      let tags: any[] = [];
      if (input.tags !== undefined) {
        // Remove existing tag associations
        const deleteTagsQuery = sqlBuilder.buildParamQuery(
          'DELETE FROM prompt_tags WHERE prompt_id = $1',
          [id]
        );
        await db.query(deleteTagsQuery.sql, deleteTagsQuery.params);

        // Add new tag associations
        if (input.tags.length > 0) {
          for (const tagName of input.tags) {
            // Get or create tag
            const tagSelectQuery = sqlBuilder.buildParamQuery(
              'SELECT id, name, color, description FROM tags WHERE user_id = $1 AND name = $2 AND is_deleted = ' + sqlBuilder.boolean(false),
              [userId, tagName]
            );
            let tagResult = await db.query(tagSelectQuery.sql, tagSelectQuery.params);

            if (tagResult.rows.length === 0) {
              // Create new tag
              const newTagId = randomUUID();
              if (dbType === 'sqlite') {
                const insertTagQuery = 'INSERT INTO tags (id, user_id, name) VALUES (?, ?, ?)';
                await db.query(insertTagQuery, [newTagId, userId, tagName]);
                tagResult = await db.query('SELECT id, name, color, description FROM tags WHERE id = ?', [newTagId]);
              } else {
                const insertTagQuery = sqlBuilder.buildParamQuery(
                  'INSERT INTO tags (id, user_id, name) VALUES ($1, $2, $3) RETURNING id, name, color, description',
                  [newTagId, userId, tagName]
                );
                tagResult = await db.query(insertTagQuery.sql, insertTagQuery.params);
              }
            }

            const tag = tagResult.rows[0];
            tags.push(tag);

            // Associate tag with prompt
            const associateQuery = sqlBuilder.buildParamQuery(
              'INSERT INTO prompt_tags (prompt_id, tag_id, created_by) VALUES ($1, $2, $3)',
              [id, tag.id, userId]
            );
            await db.query(associateQuery.sql, associateQuery.params);
          }
        }
      } else {
        // Get existing tags
        const tagsQuery = sqlBuilder.buildParamQuery(`
          SELECT t.id, t.name, t.color, t.description
          FROM prompt_tags pt
          INNER JOIN tags t ON pt.tag_id = t.id
          WHERE pt.prompt_id = $1
          ORDER BY t.name
        `, [id]);
        const tagsResult = await db.query(tagsQuery.sql, tagsQuery.params);
        tags = tagsResult.rows;
      }

      await db.commit();

      return {
        id: updatedPrompt.id,
        userId: updatedPrompt.user_id,
        folderId: updatedPrompt.folder_id,
        title: updatedPrompt.title,
        content: updatedPrompt.content,
        description: updatedPrompt.description,
        variables: typeof updatedPrompt.variables === 'string' ? JSON.parse(updatedPrompt.variables) : updatedPrompt.variables || [],
        metadata: typeof updatedPrompt.metadata === 'string' ? JSON.parse(updatedPrompt.metadata) : updatedPrompt.metadata || {},
        usageCount: updatedPrompt.usage_count,
        lastUsedAt: updatedPrompt.last_used_at,
        fileSize: updatedPrompt.file_size,
        isFavorite: dbType === 'sqlite' ? Boolean(updatedPrompt.is_favorite) : updatedPrompt.is_favorite,
        isTemplate: dbType === 'sqlite' ? Boolean(updatedPrompt.is_template) : updatedPrompt.is_template,
        isDeleted: dbType === 'sqlite' ? Boolean(updatedPrompt.is_deleted) : updatedPrompt.is_deleted,
        createdAt: updatedPrompt.created_at,
        updatedAt: updatedPrompt.updated_at,
        tags,
      };

    } catch (error) {
      try {
        await db.rollback();
      } catch (rollbackError) {
        // Ignore rollback errors
      }

      if (error.statusCode) {
        throw error;
      }

      logger.error('Error updating prompt:', error);
      throw createError('Failed to update prompt', 500);
    } finally {
    }
  }

  /**
   * Delete prompt (soft delete)
   */
  async deletePrompt(id: string, userId: string): Promise<void> {
    try {
      const result = await this.getDB().query(
        'UPDATE prompts SET is_deleted = true, updated_at = CURRENT_TIMESTAMP WHERE id = $1 AND user_id = $2 AND is_deleted = false',
        [id, userId]
      );

      if (result.rowCount === 0) {
        throw createError('Prompt not found', 404);
      }

    } catch (error) {
      if (error.statusCode) {
        throw error;
      }

      logger.error('Error deleting prompt:', error);
      throw createError('Failed to delete prompt', 500);
    }
  }

  /**
   * Duplicate prompt
   */
  async duplicatePrompt(id: string, userId: string, title?: string, folderId?: string): Promise<PromptWithTags> {
    const db = this.getDB();

    try {
      await db.query('BEGIN');

      // Get original prompt
      const originalPrompt = await this.getPromptById(id, userId);
      if (!originalPrompt) {
        throw createError('Prompt not found', 404);
      }

      // Validate folder if specified
      if (folderId) {
        const folderCheck = await db.query(
          'SELECT id FROM folders WHERE id = $1 AND user_id = $2 AND is_deleted = false',
          [folderId, userId]
        );

        if (folderCheck.rows.length === 0) {
          throw createError('Folder not found', 404);
        }
      }

      // Create duplicated prompt
      const newTitle = title || `${originalPrompt.title} (Copy)`;
      const newFolderId = folderId !== undefined ? folderId : originalPrompt.folderId;

      const insertQuery = `
        INSERT INTO prompts (
          user_id, folder_id, title, content, description, variables, metadata, is_template
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING id, user_id, folder_id, title, content, description, variables, metadata,
                  usage_count, last_used_at, file_size, is_favorite, is_template, is_deleted,
                  created_at, updated_at
      `;

      const result = await db.query(insertQuery, [
        userId,
        newFolderId,
        newTitle,
        originalPrompt.content,
        originalPrompt.description,
        JSON.stringify(originalPrompt.variables),
        JSON.stringify(originalPrompt.metadata),
        originalPrompt.isTemplate,
      ]);

      const newPrompt = result.rows[0];

      // Copy tags
      const tags: any[] = [];
      for (const tag of originalPrompt.tags) {
        tags.push(tag);
        await db.query(
          'INSERT INTO prompt_tags (prompt_id, tag_id, created_by) VALUES ($1, $2, $3)',
          [newPrompt.id, tag.id, userId]
        );
      }

      await db.query('COMMIT');

      return {
        id: newPrompt.id,
        userId: newPrompt.user_id,
        folderId: newPrompt.folder_id,
        title: newPrompt.title,
        content: newPrompt.content,
        description: newPrompt.description,
        variables: newPrompt.variables || [],
        metadata: newPrompt.metadata || {},
        usageCount: newPrompt.usage_count,
        lastUsedAt: newPrompt.last_used_at,
        fileSize: newPrompt.file_size,
        isFavorite: newPrompt.is_favorite,
        isTemplate: newPrompt.is_template,
        isDeleted: newPrompt.is_deleted,
        createdAt: newPrompt.created_at,
        updatedAt: newPrompt.updated_at,
        tags,
      };

    } catch (error) {
      try {
        await db.query('ROLLBACK');
      } catch (rollbackError) {
        // Ignore rollback errors
      }

      if (error.statusCode) {
        throw error;
      }

      logger.error('Error duplicating prompt:', error);
      throw createError('Failed to duplicate prompt', 500);
    } finally {
    }
  }

  /**
   * Track prompt usage
   */
  async trackUsage(id: string, userId: string): Promise<void> {
    try {
      const result = await this.getDB().query(
        `UPDATE prompts
         SET usage_count = usage_count + 1,
             last_used_at = CURRENT_TIMESTAMP,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $1 AND user_id = $2 AND is_deleted = false`,
        [id, userId]
      );

      if (result.rowCount === 0) {
        throw createError('Prompt not found', 404);
      }

    } catch (error) {
      if (error.statusCode) {
        throw error;
      }

      logger.error('Error tracking prompt usage:', error);
      throw createError('Failed to track usage', 500);
    }
  }

  /**
   * Bulk update prompts
   */
  async bulkUpdate(userId: string, input: BulkUpdateInput): Promise<{ updated: number }> {
    const db = this.getDB();

    try {
      await db.query('BEGIN');

      // Verify all prompts belong to the user
      const sqlBuilder = this.getSQLBuilder();
      const anyResult = sqlBuilder.any('id', '$1', input.promptIds);
      const nextParam = sqlBuilder.param(anyResult.params.length + 1);
      const promptCheckQuery = `SELECT COUNT(*) as count FROM prompts WHERE ${anyResult.sql} AND user_id = ${nextParam} AND is_deleted = false`;
      const promptCheck = await db.query(
        promptCheckQuery,
        [...anyResult.params, userId]
      );

      const foundCount = parseInt(promptCheck.rows[0].count);
      if (foundCount !== input.promptIds.length) {
        throw createError('Some prompts not found or do not belong to user', 404);
      }

      let updated = 0;
      let query = '';
      let values: any[] = [];

      switch (input.operation) {
        case 'move':
          if (!input.data?.folderId) {
            throw createError('Folder ID is required for move operation', 400);
          }

          // Validate folder exists
          const folderCheck = await db.query(
            'SELECT id FROM folders WHERE id = $1 AND user_id = $2 AND is_deleted = false',
            [input.data.folderId, userId]
          );

          if (folderCheck.rows.length === 0) {
            throw createError('Folder not found', 404);
          }

          const anyResult = sqlBuilder.any('id', '$1', input.promptIds);
          const userIdParam = sqlBuilder.param(anyResult.params.length + 1);
          const folderIdParam = sqlBuilder.param(anyResult.params.length + 2);
          query = `
            UPDATE prompts
            SET folder_id = ${folderIdParam}, updated_at = ${sqlBuilder.currentTimestamp()}
            WHERE ${anyResult.sql} AND user_id = ${userIdParam} AND is_deleted = false
          `;
          values = [...anyResult.params, userId, input.data.folderId];
          break;

        case 'favorite':
          const favoriteAnyResult = sqlBuilder.any('id', '$1', input.promptIds);
          const favoriteUserIdParam = sqlBuilder.param(favoriteAnyResult.params.length + 1);
          query = `
            UPDATE prompts
            SET is_favorite = ${sqlBuilder.boolean(true)}, updated_at = ${sqlBuilder.currentTimestamp()}
            WHERE ${favoriteAnyResult.sql} AND user_id = ${favoriteUserIdParam} AND is_deleted = false
          `;
          values = [...favoriteAnyResult.params, userId];
          break;

        case 'unfavorite':
          const unfavoriteAnyResult = sqlBuilder.any('id', '$1', input.promptIds);
          const unfavoriteUserIdParam = sqlBuilder.param(unfavoriteAnyResult.params.length + 1);
          query = `
            UPDATE prompts
            SET is_favorite = ${sqlBuilder.boolean(false)}, updated_at = ${sqlBuilder.currentTimestamp()}
            WHERE ${unfavoriteAnyResult.sql} AND user_id = ${unfavoriteUserIdParam} AND is_deleted = false
          `;
          values = [...unfavoriteAnyResult.params, userId];
          break;

        case 'delete':
          const deleteAnyResult = sqlBuilder.any('id', '$1', input.promptIds);
          const deleteUserIdParam = sqlBuilder.param(deleteAnyResult.params.length + 1);
          query = `
            UPDATE prompts
            SET is_deleted = ${sqlBuilder.boolean(true)}, updated_at = ${sqlBuilder.currentTimestamp()}
            WHERE ${deleteAnyResult.sql} AND user_id = ${deleteUserIdParam} AND is_deleted = false
          `;
          values = [...deleteAnyResult.params, userId];
          break;

        default:
          throw createError('Invalid operation', 400);
      }

      const result = await db.query(query, values);
      updated = result.rowCount || 0;

      await db.query('COMMIT');

      return { updated };

    } catch (error) {
      try {
        await db.query('ROLLBACK');
      } catch (rollbackError) {
        // Ignore rollback errors
      }

      if (error.statusCode) {
        throw error;
      }

      logger.error('Error in bulk update:', error);
      throw createError('Failed to perform bulk update', 500);
    } finally {
    }
  }

  /**
   * Bulk delete prompts
   */
  async bulkDelete(userId: string, input: BulkDeleteInput): Promise<{ deleted: number }> {
      try {
        const sqlBuilder = this.getSQLBuilder();
        const anyResult = sqlBuilder.any('id', '$1', input.promptIds);
        const userIdParam = sqlBuilder.param(anyResult.params.length + 1);
        const query = `UPDATE prompts
           SET is_deleted = ${sqlBuilder.boolean(true)}, updated_at = ${sqlBuilder.currentTimestamp()}
           WHERE ${anyResult.sql} AND user_id = ${userIdParam} AND is_deleted = false`;
        const result = await this.getDB().query(
          query,
          [...anyResult.params, userId]
        );

      return { deleted: result.rowCount || 0 };

    } catch (error) {
      logger.error('Error in bulk delete:', error);
      throw createError('Failed to perform bulk delete', 500);
    }
  }

  /**
   * Get recent prompts for user
   */
  async getRecentPrompts(userId: string, limit = 10): Promise<PromptWithTags[]> {
    try {
      const result = await this.getPrompts({
        userId,
        limit,
        sort: 'updated_at',
        order: 'desc',
      });

      return result.prompts;

    } catch (error) {
      logger.error('Error fetching recent prompts:', error);
      throw createError('Failed to fetch recent prompts', 500);
    }
  }

  /**
   * Get popular prompts for user
   */
  async getPopularPrompts(userId: string, limit = 10): Promise<PromptWithTags[]> {
    try {
      const result = await this.getPrompts({
        userId,
        limit,
        sort: 'usage_count',
        order: 'desc',
      });

      return result.prompts.filter(p => p.usageCount > 0);

    } catch (error) {
      logger.error('Error fetching popular prompts:', error);
      throw createError('Failed to fetch popular prompts', 500);
    }
  }
}