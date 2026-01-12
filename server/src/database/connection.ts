import { Pool } from 'pg';
import { logger } from '../config/logger';

let pool: Pool;

export const connectDatabase = async (): Promise<Pool> => {
  if (pool) {
    return pool;
  }

  // Default to SQLite if DB_TYPE is not set
  // Note: SQLite adapter implementation is pending - currently falls back to PostgreSQL
  const dbType = (process.env.DB_TYPE || 'sqlite').toLowerCase();
  
  // For SQLite, use default path if DATABASE_URL is not provided
  if (dbType === 'sqlite') {
    const dbPath = process.env.DATABASE_URL || './data/prompt_library.db';
    // TODO: Implement SQLite adapter
    // For now, throw error to indicate SQLite is not yet implemented
    throw new Error('SQLite adapter not yet implemented. Set DB_TYPE=postgresql or implement SQLite adapter.');
  }

  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error('DATABASE_URL environment variable is required for PostgreSQL');
  }

  pool = new Pool({
    connectionString,
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000,
  });

  // Test the connection
  try {
    const client = await pool.connect();
    logger.info('Database connection established successfully');
    client.release();
  } catch (error) {
    logger.error('Failed to connect to database:', error);
    throw error;
  }

  // Handle pool errors
  pool.on('error', (err) => {
    logger.error('Unexpected error on idle client', err);
  });

  return pool;
};

export const getDatabase = (): Pool => {
  if (!pool) {
    throw new Error('Database not initialized. Call connectDatabase() first.');
  }
  return pool;
};