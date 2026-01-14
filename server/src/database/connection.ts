import { DatabaseAdapter } from './adapter';
import { PostgreSQLAdapter } from './adapters/postgres';
import { SQLiteAdapter } from './adapters/sqlite';
import { logger } from '../config/logger';
import * as path from 'path';
import * as fs from 'fs';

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
    // Resolve database path: use DATABASE_URL if provided (absolute or relative),
    // otherwise use default relative to project root
    let dbPath = process.env.DATABASE_URL || './data/prompt_library.db';
    
    // If path is relative, resolve it from project root (where package.json is)
    // This ensures consistent behavior regardless of current working directory
    if (!path.isAbsolute(dbPath)) {
      // Find project root by looking for package.json or node_modules
      let projectRoot = process.cwd();
      
      // If we're in server/ directory, go up one level
      if (path.basename(projectRoot) === 'server') {
        projectRoot = path.resolve(projectRoot, '..');
      }
      
      // Check if we're in the right place (has package.json or node_modules)
      const hasPackageJson = fs.existsSync(path.join(projectRoot, 'package.json'));
      const hasNodeModules = fs.existsSync(path.join(projectRoot, 'node_modules'));
      
      if (!hasPackageJson && !hasNodeModules) {
        // Fallback: try going up one more level
        const parentRoot = path.resolve(projectRoot, '..');
        if (fs.existsSync(path.join(parentRoot, 'package.json'))) {
          projectRoot = parentRoot;
        }
      }
      
      dbPath = path.resolve(projectRoot, dbPath);
    }
    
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