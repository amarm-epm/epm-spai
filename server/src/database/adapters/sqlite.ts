import Database from 'better-sqlite3';
import { DatabaseAdapter } from '../adapter';
import { logger } from '../../config/logger';
import * as fs from 'fs';
import * as path from 'path';

/**
 * SQLite database adapter
 * Uses better-sqlite3 for synchronous SQLite operations
 */
export class SQLiteAdapter implements DatabaseAdapter {
  private db: Database.Database | null = null;
  private dbPath: string;

  constructor(dbPath: string) {
    this.dbPath = dbPath;
  }

  async connect(): Promise<void> {
    try {
      // Ensure directory exists
      const dir = path.dirname(this.dbPath);
      if (dir !== '.' && !fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
        logger.info(`Created directory: ${dir}`);
      }

      // Open database connection
      this.db = new Database(this.dbPath, {
        verbose: process.env.NODE_ENV === 'development' ? logger.debug : undefined,
      });

      // Enable foreign keys
      this.db.pragma('foreign_keys = ON');

      // Enable WAL mode for better concurrency
      this.db.pragma('journal_mode = WAL');

      logger.info(`SQLite connection established: ${this.dbPath}`);
    } catch (error) {
      logger.error('Failed to connect to SQLite:', error);
      throw error;
    }
  }

  async query(text: string, params?: any[]): Promise<{ rows: any[]; rowCount: number }> {
    if (!this.db) {
      throw new Error('Database not connected. Call connect() first.');
    }

    try {
      // Convert PostgreSQL-style parameter placeholders ($1, $2) to SQLite style (?)
      const sqliteQuery = this.convertPostgresParams(text);
      const sqliteParams = params || [];

      const stmt = this.db.prepare(sqliteQuery);
      
      // Determine if this is a data-returning query or a command
      const trimmedQuery = sqliteQuery.trim().toUpperCase();
      const isCommand = trimmedQuery.startsWith('BEGIN') || 
                       trimmedQuery.startsWith('COMMIT') || 
                       trimmedQuery.startsWith('ROLLBACK') ||
                       trimmedQuery.startsWith('INSERT') ||
                       trimmedQuery.startsWith('UPDATE') ||
                       trimmedQuery.startsWith('DELETE') ||
                       trimmedQuery.startsWith('CREATE') ||
                       trimmedQuery.startsWith('DROP') ||
                       trimmedQuery.startsWith('ALTER');

      if (isCommand) {
        // For commands, use run() which doesn't return data
        // better-sqlite3's stmt.run() returns: { changes: number, lastInsertRowid: number | bigint }
        const result = stmt.run(...sqliteParams);
        const returnValue: { rows: any[]; rowCount: number; lastInsertRowid?: number | bigint } = {
          rows: [],
          rowCount: result.changes || 0
        };
        // For INSERT commands, include lastInsertRowid from the result
        // The result object from run() always has lastInsertRowid property
        if (trimmedQuery.startsWith('INSERT')) {
          // better-sqlite3 returns lastInsertRowid as number or bigint
          const lastId = result.lastInsertRowid;
          if (lastId !== undefined && lastId !== null) {
            returnValue.lastInsertRowid = lastId;
          }
        }
        return returnValue;
      } else {
        // For SELECT queries, use all() to get rows
        const result = stmt.all(...sqliteParams);
        return {
          rows: result as any[],
          rowCount: result.length
        };
      }
    } catch (error) {
      logger.error('SQLite query error:', { query: text, error });
      throw error;
    }
  }

  /**
   * Execute raw SQL (for migrations)
   * Exposes the underlying database instance for exec()
   */
  getDb(): Database.Database | null {
    return this.db;
  }

  async beginTransaction(): Promise<void> {
    if (!this.db) {
      throw new Error('Database not connected');
    }
    // SQLite transactions are handled via BEGIN/COMMIT/ROLLBACK in queries
    // This is a no-op as better-sqlite3 handles transactions automatically
  }

  async commit(): Promise<void> {
    // SQLite commits are handled automatically
  }

  async rollback(): Promise<void> {
    if (!this.db) {
      throw new Error('Database not connected');
    }
    // Rollback would need to be handled in the query itself
    // This is a placeholder for interface compliance
  }

  async close(): Promise<void> {
    if (this.db) {
      this.db.close();
      this.db = null;
      logger.info('SQLite connection closed');
    }
  }

  getDbType(): 'sqlite' {
    return 'sqlite';
  }

  /**
   * Convert PostgreSQL parameter placeholders ($1, $2, etc.) to SQLite placeholders (?)
   * This is a simple conversion - for complex cases, consider using a proper SQL parser
   */
  private convertPostgresParams(query: string): string {
    // Simple regex replacement: $1, $2, etc. -> ?
    // Note: This works for most cases but may need refinement for complex queries
    let converted = query;
    let paramIndex = 1;

    // Replace $1, $2, etc. with ?
    converted = converted.replace(/\$(\d+)/g, () => {
      return '?';
    });

    return converted;
  }
}
