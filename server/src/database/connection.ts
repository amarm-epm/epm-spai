import { DatabaseAdapter } from './adapter';
import { PostgreSQLAdapter } from './adapters/postgres';
import { SQLiteAdapter } from './adapters/sqlite';
import { logger } from '../config/logger';

let adapter: DatabaseAdapter | null = null;

/**
 * Connect to the database based on DB_TYPE environment variable
 * Defaults to SQLite if not specified
 */
export const connectDatabase = async (): Promise<DatabaseAdapter> => {
  if (adapter) {
    return adapter;
  }

  // Default to SQLite if DB_TYPE is not set
  const dbType = (process.env.DB_TYPE || 'sqlite').toLowerCase();

  if (dbType === 'sqlite') {
    const dbPath = process.env.DATABASE_URL || './data/prompt_library.db';
    adapter = new SQLiteAdapter(dbPath);
    await adapter.connect();
    logger.info(`Connected to SQLite database: ${dbPath}`);
  } else if (dbType === 'postgresql' || dbType === 'postgres') {
    const connectionString = process.env.DATABASE_URL;

    if (!connectionString) {
      throw new Error('DATABASE_URL environment variable is required for PostgreSQL');
    }

    adapter = new PostgreSQLAdapter(connectionString);
    await adapter.connect();
    logger.info('Connected to PostgreSQL database');
  } else {
    throw new Error(`Unsupported database type: ${dbType}. Use 'sqlite' or 'postgresql'`);
  }

  return adapter;
};

/**
 * Get the database adapter instance
 */
export const getDatabase = (): DatabaseAdapter => {
  if (!adapter) {
    throw new Error('Database not initialized. Call connectDatabase() first.');
  }
  return adapter;
};

/**
 * Get the current database type
 */
export const getDbType = (): 'postgresql' | 'sqlite' => {
  if (adapter) {
    return adapter.getDbType();
  }
  return (process.env.DB_TYPE || 'sqlite').toLowerCase() as 'postgresql' | 'sqlite';
};