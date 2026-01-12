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
      const result = stmt.all(...sqliteParams);
      
      // Get rowCount from changes() or result length
      let rowCount = result.length;
      try {
        const changes = this.db.prepare('SELECT changes()').get() as { 'changes()': number };
        if (changes && changes['changes()'] !== undefined) {
          rowCount = changes['changes()'];
        }
      } catch {
        // If changes() fails, use result length
        rowCount = result.length;
      }

      return { 
        rows: result as any[], 
        rowCount 
      };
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
   * Get the underlying database instance (for migrations)
   */
  getDb(): Database.Database | null {
    return this.db;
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
