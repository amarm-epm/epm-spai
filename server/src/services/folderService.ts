import { DatabaseAdapter } from '../database/adapter';
import { getDatabase, getDbType } from '../database/connection';
import { SQLBuilder } from '../database/sql-builder';
import { logger } from '../config/logger';
import { randomUUID } from 'crypto';
import {
  Folder,
  FolderWithChildren,
  CreateFolderInput,
  UpdateFolderInput,
  MoveFolderInput,
  FolderQueryOptions,
} from '../types/models';
import { createError } from '../middleware/errorHandler';

export class FolderService {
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
   * Get folder tree for a user
   */
  async getFolderTree(userId: string, options: FolderQueryOptions = {}): Promise<FolderWithChildren[]> {
    const {
      maxDepth,
      includeEmpty = true,
      includeDeleted = false,
    } = options;

    const query = `
      WITH RECURSIVE folder_tree AS (
        -- Root folders
        SELECT
          f.id,
          f.user_id,
          f.parent_id,
          f.name,
          f.description,
          f.path,
          f.depth,
          f.sort_order,
          f.metadata,
          f.is_deleted,
          f.created_at,
          f.updated_at,
          0 as level,
          COALESCE((
            SELECT COUNT(*)
            FROM prompts p
            WHERE p.folder_id = f.id
              AND p.user_id = $1
              AND p.is_deleted = 0
          ), 0) as prompt_count
        FROM folders f
        WHERE f.user_id = $1
          AND f.parent_id IS NULL
          AND ($3 = 1 OR f.is_deleted = 0)

        UNION ALL

        -- Child folders
        SELECT
          f.id,
          f.user_id,
          f.parent_id,
          f.name,
          f.description,
          f.path,
          f.depth,
          f.sort_order,
          f.metadata,
          f.is_deleted,
          f.created_at,
          f.updated_at,
          ft.level + 1,
          COALESCE((
            SELECT COUNT(*)
            FROM prompts p
            WHERE p.folder_id = f.id
              AND p.user_id = $1
              AND p.is_deleted = 0
          ), 0) as prompt_count
        FROM folders f
        INNER JOIN folder_tree ft ON f.parent_id = ft.id
        WHERE f.user_id = $1
          AND ($3 = 1 OR f.is_deleted = 0)
          AND ($2 IS NULL OR ft.level < $2)
      )
      SELECT * FROM folder_tree
      WHERE ($4 = 1 OR prompt_count > 0 OR id IN (
        SELECT DISTINCT parent_id
        FROM folders
        WHERE user_id = $1 AND parent_id IS NOT NULL AND is_deleted = 0
      ))
      ORDER BY level, sort_order, name;
    `;

    try {
      // Clean PostgreSQL-specific type casts for SQLite and convert booleans
      const sqlBuilder = this.getSQLBuilder();
      let cleanedQuery = sqlBuilder.cleanTypeCasts(query);
      
      // Convert boolean parameters to integers for SQLite
      const rawParams = sqlBuilder.getDbType() === 'sqlite' 
        ? [userId, maxDepth, includeDeleted ? 1 : 0, includeEmpty ? 1 : 0]
        : [userId, maxDepth, includeDeleted, includeEmpty];
      
      // Build parameterized query with proper placeholders
      const { sql, params } = sqlBuilder.buildParamQuery(cleanedQuery, rawParams);
      
      const result = await this.getDB().query(sql, params);

      // Build tree structure
      const foldersMap = new Map<string, FolderWithChildren>();
      const rootFolders: FolderWithChildren[] = [];

      // First pass: create all folder objects
      result.rows.forEach(row => {
        const folder: FolderWithChildren = {
          id: row.id,
          userId: row.user_id,
          parentId: row.parent_id,
          name: row.name,
          description: row.description,
          path: row.path,
          depth: row.depth,
          sortOrder: row.sort_order,
          metadata: row.metadata,
          isDeleted: row.is_deleted,
          createdAt: row.created_at,
          updatedAt: row.updated_at,
          children: [],
          promptCount: row.prompt_count,
        };
        foldersMap.set(folder.id, folder);
      });

      // Second pass: build parent-child relationships
      foldersMap.forEach(folder => {
        if (folder.parentId) {
          const parent = foldersMap.get(folder.parentId);
          if (parent) {
            parent.children!.push(folder);
          }
        } else {
          rootFolders.push(folder);
        }
      });

      // Sort children by sortOrder and name
      const sortChildren = (folders: FolderWithChildren[]) => {
        folders.forEach(folder => {
          if (folder.children && folder.children.length > 0) {
            folder.children.sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
            sortChildren(folder.children);
          }
        });
      };

      sortChildren(rootFolders);
      return rootFolders;

    } catch (error) {
      logger.error('Error fetching folder tree:', error);
      throw createError('Failed to fetch folder tree', 500);
    }
  }

  /**
   * Get folder by ID
   */
  async getFolderById(id: string, userId: string): Promise<FolderWithChildren | null> {
    const query = `
      SELECT
        f.id,
        f.user_id,
        f.parent_id,
        f.name,
        f.description,
        f.path,
        f.depth,
        f.sort_order,
        f.metadata,
        f.is_deleted,
        f.created_at,
        f.updated_at,
        COALESCE((
          SELECT COUNT(*)
          FROM prompts p
          WHERE p.folder_id = f.id
            AND p.user_id = $2
            AND p.is_deleted = 0
        ), 0) as prompt_count
      FROM folders f
      WHERE f.id = $1 AND f.user_id = $2 AND f.is_deleted = false;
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
        parentId: row.parent_id,
        name: row.name,
        description: row.description,
        path: row.path,
        depth: row.depth,
        sortOrder: row.sort_order,
        metadata: row.metadata,
        isDeleted: row.is_deleted,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        promptCount: row.prompt_count,
      };

    } catch (error) {
      logger.error('Error fetching folder by ID:', error);
      throw createError('Failed to fetch folder', 500);
    }
  }

  /**
   * Create a new folder
   */
  async createFolder(userId: string, input: CreateFolderInput): Promise<Folder> {
    const db = this.getDB();

    try {
      await db.query('BEGIN');

      // Validate parent folder exists and belongs to user
      if (input.parentId) {
        const parentCheck = await db.query(
          'SELECT id, depth FROM folders WHERE id = $1 AND user_id = $2 AND is_deleted = false',
          [input.parentId, userId]
        );

        if (parentCheck.rows.length === 0) {
          await db.query('ROLLBACK');
          throw createError('Parent folder not found', 404);
        }

        const parentDepth = parentCheck.rows[0].depth;
        if (parentDepth >= 19) { // Max depth is 20, so parent can be at most 19
          await db.query('ROLLBACK');
          throw createError('Maximum folder depth exceeded', 422);
        }
      }

      // Check for duplicate names at the same level
      const duplicateCheck = await db.query(`
        SELECT id FROM folders
        WHERE user_id = $1
          AND name = $2
          AND parent_id ${input.parentId ? '= $3' : 'IS NULL'}
          AND is_deleted = false
      `, input.parentId ? [userId, input.name, input.parentId] : [userId, input.name]);

      if (duplicateCheck.rows.length > 0) {
        await db.query('ROLLBACK');
        throw createError('A folder with this name already exists at this location', 409);
      }

      // Insert new folder
      const dbType = getDbType();
      const sqlBuilder = this.getSQLBuilder();
      
      // Generate UUID for the folder
      const folderId = randomUUID();
      
      // Calculate path and depth
      let folderPath: string;
      let folderDepth: number;
      
      if (input.parentId) {
        // Get parent folder to calculate path and depth
        const parentCheck = await db.query(
          'SELECT path, depth FROM folders WHERE id = $1 AND user_id = $2 AND is_deleted = false',
          [input.parentId, userId]
        );
        
        if (parentCheck.rows.length === 0) {
          await db.query('ROLLBACK');
          throw createError('Parent folder not found', 404);
        }
        
        const parentPath = parentCheck.rows[0].path;
        const parentDepth = parentCheck.rows[0].depth || 0;
        
        // Path format: /parent/path/child/ (must end with /)
        folderPath = `${parentPath}${input.name}/`;
        folderDepth = parentDepth + 1;
      } else {
        // Root folder - path format: /name/ (must end with /)
        folderPath = `/${input.name}/`;
        folderDepth = 0;
      }
      
      const insertParams = [
        folderId, // Include UUID in INSERT
        userId,
        input.parentId || null,
        input.name,
        input.description || null,
        folderPath,
        folderDepth,
        input.sortOrder || 0,
        JSON.stringify(input.metadata || {}),
      ];

      let folder: any;

      if (dbType === 'sqlite') {
        // SQLite: INSERT with UUID, path, and depth, then SELECT
        const insertQuery = `
          INSERT INTO folders (id, user_id, parent_id, name, description, path, depth, sort_order, metadata)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        `;
        
        const { sql: insertSQL, params } = sqlBuilder.buildParamQuery(insertQuery, insertParams);
        await db.query(insertSQL, params);
        
        // Fetch the created folder using the UUID we generated
        const selectQuery = `
          SELECT id, user_id, parent_id, name, description, path, depth, sort_order, metadata, is_deleted, created_at, updated_at
          FROM folders
          WHERE id = ?
        `;
        const folderResult = await db.query(selectQuery, [folderId]);
        if (!folderResult.rows || folderResult.rows.length === 0) {
          throw new Error(`Failed to fetch created folder with id: ${folderId}`);
        }
        folder = folderResult.rows[0];
      } else {
        // PostgreSQL: Use RETURNING with UUID (path and depth are computed by trigger)
        const insertQuery = `
          INSERT INTO folders (id, user_id, parent_id, name, description, sort_order, metadata)
          VALUES ($1, $2, $3, $4, $5, $7, $8)
          RETURNING id, user_id, parent_id, name, description, path, depth, sort_order, metadata, is_deleted, created_at, updated_at;
        `;
        
        // For PostgreSQL, remove path and depth from params (computed by trigger)
        const pgParams = [
          folderId,
          userId,
          input.parentId || null,
          input.name,
          input.description || null,
          input.sortOrder || 0,
          JSON.stringify(input.metadata || {}),
        ];
        
        const result = await db.query(insertQuery, pgParams);
        folder = result.rows[0];
      }

      await db.query('COMMIT');

      const row = folder;
      return {
        id: row.id,
        userId: row.user_id,
        parentId: row.parent_id,
        name: row.name,
        description: row.description,
        path: row.path,
        depth: row.depth,
        sortOrder: row.sort_order,
        metadata: row.metadata,
        isDeleted: row.is_deleted,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      };

    } catch (error) {
      try {
        await db.query('ROLLBACK');
      } catch (rollbackError) {
        // Ignore rollback errors
      }

      if (error.message && error.message.includes('Circular reference detected')) {
        throw createError('Circular reference detected in folder hierarchy', 422);
      }

      if (error.statusCode) {
        throw error; // Re-throw our custom errors
      }

      logger.error('Error creating folder:', error);
      throw createError('Failed to create folder', 500);
    }
  }

  /**
   * Update folder
   */
  async updateFolder(id: string, userId: string, input: UpdateFolderInput): Promise<Folder> {
    const db = this.getDB();

    try {
      await db.query('BEGIN');

      // Check if folder exists and belongs to user
      const existingFolder = await db.query(
        'SELECT id, parent_id, name FROM folders WHERE id = $1 AND user_id = $2 AND is_deleted = false',
        [id, userId]
      );

      if (existingFolder.rows.length === 0) {
        await db.query('ROLLBACK');
        throw createError('Folder not found', 404);
      }

      // Check for duplicate names if name is being changed
      if (input.name && input.name !== existingFolder.rows[0].name) {
        const duplicateCheck = await db.query(`
          SELECT id FROM folders
          WHERE user_id = $1
            AND name = $2
            AND parent_id ${existingFolder.rows[0].parent_id ? '= $3' : 'IS NULL'}
            AND id != $4
            AND is_deleted = false
        `, existingFolder.rows[0].parent_id
          ? [userId, input.name, existingFolder.rows[0].parent_id, id]
          : [userId, input.name, id]
        );

        if (duplicateCheck.rows.length > 0) {
          await db.query('ROLLBACK');
          throw createError('A folder with this name already exists at this location', 409);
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

      if (input.description !== undefined) {
        updates.push(`description = $${paramCounter++}`);
        values.push(input.description);
      }

      if (input.metadata !== undefined) {
        updates.push(`metadata = $${paramCounter++}`);
        values.push(input.metadata);
      }

      if (updates.length === 0) {
        await db.query('ROLLBACK');
        throw createError('No valid fields to update', 400);
      }

      const updateQuery = `
        UPDATE folders
        SET ${updates.join(', ')}, updated_at = CURRENT_TIMESTAMP
        WHERE id = $1 AND user_id = $2 AND is_deleted = false
        RETURNING id, user_id, parent_id, name, description, path, depth, sort_order, metadata, is_deleted, created_at, updated_at;
      `;

      const result = await db.query(updateQuery, values);

      await db.query('COMMIT');

      const row = result.rows[0];
      return {
        id: row.id,
        userId: row.user_id,
        parentId: row.parent_id,
        name: row.name,
        description: row.description,
        path: row.path,
        depth: row.depth,
        sortOrder: row.sort_order,
        metadata: row.metadata,
        isDeleted: row.is_deleted,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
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

      logger.error('Error updating folder:', error);
      throw createError('Failed to update folder', 500);
    }
  }

  /**
   * Move folder to different parent
   */
  async moveFolder(id: string, userId: string, input: MoveFolderInput): Promise<Folder> {
    const db = this.getDB();

    try {
      await db.query('BEGIN');

      // Check if folder exists and belongs to user
      const existingFolder = await db.query(
        'SELECT id, parent_id, name FROM folders WHERE id = $1 AND user_id = $2 AND is_deleted = false',
        [id, userId]
      );

      if (existingFolder.rows.length === 0) {
        await db.query('ROLLBACK');
        throw createError('Folder not found', 404);
      }

      // Validate new parent folder if specified
      if (input.parentId) {
        // Check if new parent exists and belongs to user
        const parentCheck = await db.query(
          'SELECT id, depth FROM folders WHERE id = $1 AND user_id = $2 AND is_deleted = false',
          [input.parentId, userId]
        );

        if (parentCheck.rows.length === 0) {
          await db.query('ROLLBACK');
          throw createError('Parent folder not found', 404);
        }

        // Prevent moving folder to itself or its descendant
        if (input.parentId === id) {
          await db.query('ROLLBACK');
          throw createError('Cannot move folder to itself', 422);
        }

        // Check if new parent would create excessive depth
        const maxChildDepth = await db.query(`
          WITH RECURSIVE folder_descendants AS (
            SELECT id, depth, 0 as descendant_depth
            FROM folders
            WHERE id = $1

            UNION ALL

            SELECT f.id, f.depth, fd.descendant_depth + 1
            FROM folders f
            INNER JOIN folder_descendants fd ON f.parent_id = fd.id
            WHERE fd.descendant_depth < 20
          )
          SELECT MAX(descendant_depth) as max_descendant_depth
          FROM folder_descendants;
        `, [id]);

        const parentDepth = parentCheck.rows[0].depth;
        const maxDescendantDepth = maxChildDepth.rows[0].max_descendant_depth || 0;

        if (parentDepth + maxDescendantDepth + 1 > 20) {
          await db.query('ROLLBACK');
          throw createError('Move would exceed maximum folder depth', 422);
        }
      }

      // Check for duplicate names at the new location
      if (input.parentId !== existingFolder.rows[0].parent_id) {
        const duplicateCheck = await db.query(`
          SELECT id FROM folders
          WHERE user_id = $1
            AND name = $2
            AND parent_id ${input.parentId ? '= $3' : 'IS NULL'}
            AND id != $4
            AND is_deleted = false
        `, input.parentId
          ? [userId, existingFolder.rows[0].name, input.parentId, id]
          : [userId, existingFolder.rows[0].name, id]
        );

        if (duplicateCheck.rows.length > 0) {
          await db.query('ROLLBACK');
          throw createError('A folder with this name already exists at the destination', 409);
        }
      }

      // Build update query
      const updates: string[] = [];
      const values: any[] = [id, userId];
      let paramCounter = 3;

      if (input.parentId !== undefined) {
        updates.push(`parent_id = $${paramCounter++}`);
        values.push(input.parentId);
      }

      if (input.sortOrder !== undefined) {
        updates.push(`sort_order = $${paramCounter++}`);
        values.push(input.sortOrder);
      }

      if (updates.length === 0) {
        await db.query('ROLLBACK');
        throw createError('No valid fields to update', 400);
      }

      const updateQuery = `
        UPDATE folders
        SET ${updates.join(', ')}, updated_at = CURRENT_TIMESTAMP
        WHERE id = $1 AND user_id = $2 AND is_deleted = false
        RETURNING id, user_id, parent_id, name, description, path, depth, sort_order, metadata, is_deleted, created_at, updated_at;
      `;

      const result = await db.query(updateQuery, values);

      await db.query('COMMIT');

      const row = result.rows[0];
      return {
        id: row.id,
        userId: row.user_id,
        parentId: row.parent_id,
        name: row.name,
        description: row.description,
        path: row.path,
        depth: row.depth,
        sortOrder: row.sort_order,
        metadata: row.metadata,
        isDeleted: row.is_deleted,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      };

    } catch (error) {
      try {
        await db.query('ROLLBACK');
      } catch (rollbackError) {
        // Ignore rollback errors
      }

      if (error.message && error.message.includes('Circular reference detected')) {
        throw createError('Circular reference detected in folder hierarchy', 422);
      }

      if (error.statusCode) {
        throw error;
      }

      logger.error('Error moving folder:', error);
      throw createError('Failed to move folder', 500);
    }
  }

  /**
   * Delete folder (soft delete)
   */
  async deleteFolder(id: string, userId: string, force = false): Promise<void> {
    const db = this.getDB();

    try {
      await db.query('BEGIN');

      // Check if folder exists and belongs to user
      const existingFolder = await db.query(
        'SELECT id FROM folders WHERE id = $1 AND user_id = $2 AND is_deleted = false',
        [id, userId]
      );

      if (existingFolder.rows.length === 0) {
        await db.query('ROLLBACK');
        throw createError('Folder not found', 404);
      }

      // Check if folder has child folders
      const childFolders = await db.query(
        'SELECT COUNT(*) as count FROM folders WHERE parent_id = $1 AND user_id = $2 AND is_deleted = false',
        [id, userId]
      );

      if (parseInt(childFolders.rows[0].count) > 0) {
        await db.query('ROLLBACK');
        throw createError('Cannot delete folder that contains subfolders', 422);
      }

      // Check if folder has prompts (unless force delete)
      if (!force) {
        const prompts = await db.query(
          'SELECT COUNT(*) as count FROM prompts WHERE folder_id = $1 AND user_id = $2 AND is_deleted = false',
          [id, userId]
        );

        if (parseInt(prompts.rows[0].count) > 0) {
          await db.query('ROLLBACK');
          throw createError('Cannot delete folder that contains prompts. Use force=true to delete anyway.', 422);
        }
      }

      // Soft delete the folder
      await db.query(
        'UPDATE folders SET is_deleted = true, updated_at = CURRENT_TIMESTAMP WHERE id = $1 AND user_id = $2',
        [id, userId]
      );

      // If force delete, move prompts to root (no folder)
      if (force) {
        await db.query(
          'UPDATE prompts SET folder_id = NULL, updated_at = CURRENT_TIMESTAMP WHERE folder_id = $1 AND user_id = $2',
          [id, userId]
        );
      }

      await db.query('COMMIT');

    } catch (error) {
      try {
        await db.query('ROLLBACK');
      } catch (rollbackError) {
        // Ignore rollback errors
      }

      if (error.statusCode) {
        throw error;
      }

      logger.error('Error deleting folder:', error);
      throw createError('Failed to delete folder', 500);
    }
  }

  /**
   * Get folder path breadcrumbs
   */
  async getFolderPath(id: string, userId: string): Promise<Array<{ id: string; name: string }>> {
    const query = `
      WITH RECURSIVE folder_path AS (
        -- Start with the target folder
        SELECT id, parent_id, name, 0 as level
        FROM folders
        WHERE id = $1 AND user_id = $2 AND is_deleted = false

        UNION ALL

        -- Recursively get parent folders
        SELECT f.id, f.parent_id, f.name, fp.level + 1
        FROM folders f
        INNER JOIN folder_path fp ON f.id = fp.parent_id
        WHERE f.user_id = $2 AND f.is_deleted = false AND fp.level < 20
      )
      SELECT id, name
      FROM folder_path
      ORDER BY level DESC;
    `;

    try {
      const result = await this.getDB().query(query, [id, userId]);
      return result.rows.map(row => ({ id: row.id, name: row.name }));

    } catch (error) {
      logger.error('Error fetching folder path:', error);
      throw createError('Failed to fetch folder path', 500);
    }
  }
}