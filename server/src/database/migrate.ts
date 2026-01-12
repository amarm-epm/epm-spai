import fs from 'fs/promises';
import path from 'path';
import { logger } from '../config/logger';
import { connectDatabase, getDbType } from './connection';
import { DatabaseAdapter } from './adapter';

/**
 * Run database migrations based on DB_TYPE environment variable
 */
async function runMigrations() {
  try {
    logger.info('Starting database migrations...');

    // Connect to database using adapter
    const adapter = await connectDatabase();
    const dbType = getDbType();

    logger.info(`Database type: ${dbType}`);

    // Determine migration file based on database type
    const migrationFileName = dbType === 'sqlite' 
      ? '001_initial_schema.sqlite.sql'
      : '001_initial_schema.sql';
    
    const migrationPath = path.join(
      process.cwd(),
      '..',
      'database',
      'migrations',
      migrationFileName
    );

    // Check if migration file exists
    try {
      await fs.access(migrationPath);
    } catch (error) {
      throw new Error(`Migration file not found: ${migrationPath}`);
    }

    // Read the migration file
    const migrationSQL = await fs.readFile(migrationPath, 'utf-8');

    // Adapter already connected above

    try {
      await adapter.query('BEGIN');

      // Create migrations tracking table if it doesn't exist
      const migrationsTableSQL = dbType === 'sqlite'
        ? `CREATE TABLE IF NOT EXISTS schema_migrations (
            version TEXT PRIMARY KEY,
            executed_at TEXT DEFAULT (datetime('now'))
          );`
        : `CREATE TABLE IF NOT EXISTS schema_migrations (
            version VARCHAR(255) PRIMARY KEY,
            executed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
          );`;

      await adapter.query(migrationsTableSQL);

      // Check if this migration has already been run
      const { rows } = await adapter.query(
        'SELECT version FROM schema_migrations WHERE version = $1',
        ['001_initial_schema']
      );

      if (rows.length === 0) {
        logger.info(`Running migration: 001_initial_schema (${dbType})`);

        if (dbType === 'sqlite') {
          // For SQLite, execute the entire migration file as-is
          // SQLite migration file is designed to be executed in one go
          // better-sqlite3 supports executing multiple statements via exec()
          const sqliteAdapter = adapter as any;
          const db = sqliteAdapter.getDb();
          if (db) {
            // Execute migration SQL directly using better-sqlite3 exec()
            // This handles multiple statements and PRAGMA commands
            db.exec(migrationSQL);
          } else {
            throw new Error('SQLite database not connected');
          }
        } else {
          // For PostgreSQL, execute as single query
          await adapter.query(migrationSQL);
        }

        // Record that this migration has been executed
        const insertSQL = dbType === 'sqlite'
          ? "INSERT INTO schema_migrations (version) VALUES ('001_initial_schema')"
          : "INSERT INTO schema_migrations (version) VALUES ($1)";
        
        const insertParams = dbType === 'sqlite' ? [] : ['001_initial_schema'];
        await adapter.query(insertSQL, insertParams);

        logger.info('✅ Migration 001_initial_schema completed successfully');
      } else {
        logger.info('Migration 001_initial_schema already applied, skipping');
      }

      await adapter.query('COMMIT');
    } catch (error) {
      try {
        await adapter.query('ROLLBACK');
      } catch (rollbackError) {
        // Ignore rollback errors
      }
      throw error;
    }

    logger.info('✅ All migrations completed successfully');
  } catch (error) {
    logger.error('❌ Migration failed:', error);
    throw error;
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
