import { Pool, PoolClient } from 'pg';
import { DatabaseAdapter } from '../adapter';
import { logger } from '../../config/logger';

/**
 * PostgreSQL database adapter
 * Wraps pg Pool to implement DatabaseAdapter interface
 */
export class PostgreSQLAdapter implements DatabaseAdapter {
  private pool: Pool;
  private client: PoolClient | null = null;

  constructor(connectionString: string) {
    this.pool = new Pool({
      connectionString,
      ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 2000,
    });

    // Handle pool errors
    this.pool.on('error', (err) => {
      logger.error('Unexpected error on idle PostgreSQL client', err);
    });
  }

  async connect(): Promise<void> {
    try {
      const testClient = await this.pool.connect();
      logger.info('PostgreSQL connection established successfully');
      testClient.release();
    } catch (error) {
      logger.error('Failed to connect to PostgreSQL:', error);
      throw error;
    }
  }

  async query(text: string, params?: any[]): Promise<{ rows: any[]; rowCount: number; lastInsertRowid?: number | bigint }> {
    try {
      const result = await this.pool.query(text, params);
      return { rows: result.rows, rowCount: result.rowCount || 0 };
    } catch (error) {
      logger.error('PostgreSQL query error:', { query: text, error });
      throw error;
    }
  }

  async beginTransaction(): Promise<void> {
    if (!this.client) {
      this.client = await this.pool.connect();
    }
    await this.client.query('BEGIN');
  }

  async commit(): Promise<void> {
    if (this.client) {
      await this.client.query('COMMIT');
      this.client.release();
      this.client = null;
    }
  }

  async rollback(): Promise<void> {
    if (this.client) {
      await this.client.query('ROLLBACK');
      this.client.release();
      this.client = null;
    }
  }

  async close(): Promise<void> {
    if (this.client) {
      this.client.release();
      this.client = null;
    }
    await this.pool.end();
  }

  getDbType(): 'postgresql' {
    return 'postgresql';
  }
}
