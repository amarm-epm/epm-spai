/**
 * Database adapter interface for abstracting database operations
 * Supports both PostgreSQL and SQLite backends
 */
export interface DatabaseAdapter {
  /**
   * Execute a query and return results
   * @param text SQL query string
   * @param params Query parameters
   * @returns Query result with rows array and rowCount
   */
  query(text: string, params?: any[]): Promise<{ rows: any[]; rowCount: number; lastInsertRowid?: number | bigint }>;

  /**
   * Connect to the database
   */
  connect(): Promise<void>;

  /**
   * Close the database connection
   */
  close(): Promise<void>;

  /**
   * Get the database type
   */
  getDbType(): 'postgresql' | 'sqlite';

  /**
   * Begin a transaction (optional, for databases that support it)
   */
  beginTransaction?(): Promise<void>;

  /**
   * Commit a transaction (optional, for databases that support it)
   */
  commit?(): Promise<void>;

  /**
   * Rollback a transaction (optional, for databases that support it)
   */
  rollback?(): Promise<void>;
}
