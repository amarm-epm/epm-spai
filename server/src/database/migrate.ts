import { Pool } from 'pg';
import fs from 'fs/promises';
import path from 'path';
import { logger } from '../config/logger';

const DATABASE_URL = process.env.DATABASE_URL || 'postgresql://prompt_user:prompt_password@localhost:5432/prompt_library';

async function runMigrations() {
  const pool = new Pool({
    connectionString: DATABASE_URL,
  });

  try {
    logger.info('Starting database migrations...');

    // Read the initial schema migration file
    const migrationPath = path.join(process.cwd(), '..', 'database', 'migrations', '001_initial_schema.sql');
    const migrationSQL = await fs.readFile(migrationPath, 'utf-8');

    // Execute the migration
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Create migrations tracking table if it doesn't exist
      await client.query(`
        CREATE TABLE IF NOT EXISTS schema_migrations (
          version VARCHAR(255) PRIMARY KEY,
          executed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );
      `);

      // Check if this migration has already been run
      const { rows } = await client.query(
        'SELECT version FROM schema_migrations WHERE version = $1',
        ['001_initial_schema']
      );

      if (rows.length === 0) {
        logger.info('Running migration: 001_initial_schema');

        // Execute the migration SQL
        await client.query(migrationSQL);

        // Record that this migration has been executed
        await client.query(
          'INSERT INTO schema_migrations (version) VALUES ($1)',
          ['001_initial_schema']
        );

        logger.info('✅ Migration 001_initial_schema completed successfully');
      } else {
        logger.info('Migration 001_initial_schema already applied, skipping');
      }

      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }

    logger.info('✅ All migrations completed successfully');
  } catch (error) {
    logger.error('❌ Migration failed:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

// Run migrations if this file is executed directly
if (require.main === module) {
  runMigrations()
    .then(() => {
      logger.info('Migration process completed');
      process.exit(0);
    })
    .catch((error) => {
      logger.error('Migration process failed:', error);
      process.exit(1);
    });
}

export { runMigrations };