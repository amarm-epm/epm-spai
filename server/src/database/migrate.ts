import fs from 'fs/promises';
import * as fsSync from 'fs';
import path from 'path';
import { logger } from '../config/logger';
import { connectDatabase, getDbType } from './connection';
import { DatabaseAdapter } from './adapter';

/**
 * Split SQL into individual statements, handling multi-line blocks (triggers, etc.)
 */
function splitSQLStatements(sql: string): string[] {
  const statements: string[] = [];
  let currentStatement = '';
  let inBlock = 0; // Track BEGIN...END nesting
  let inString = false;
  let stringChar = '';
  
  for (let i = 0; i < sql.length; i++) {
    const char = sql[i];
    const nextChar = sql[i + 1];
    const prevChar = sql[i - 1];
    
    // Handle string literals
    if ((char === '"' || char === "'") && prevChar !== '\\') {
      if (!inString) {
        inString = true;
        stringChar = char;
      } else if (char === stringChar) {
        inString = false;
        stringChar = '';
      }
      currentStatement += char;
      continue;
    }
    
    if (inString) {
      currentStatement += char;
      continue;
    }
    
    // Track BEGIN/END blocks
    if (char.toUpperCase() === 'B' && sql.substr(i, 5).toUpperCase() === 'BEGIN') {
      inBlock++;
      currentStatement += char;
      continue;
    }
    
    if (char.toUpperCase() === 'E' && sql.substr(i, 3).toUpperCase() === 'END') {
      inBlock--;
      currentStatement += char;
      continue;
    }
    
    // Check for statement terminator (semicolon)
    if (char === ';' && inBlock === 0) {
      currentStatement += char;
      const trimmed = currentStatement.trim();
      if (trimmed && !trimmed.startsWith('--')) {
        statements.push(trimmed);
      }
      currentStatement = '';
      continue;
    }
    
    currentStatement += char;
  }
  
  // Add remaining statement if any
  if (currentStatement.trim()) {
    statements.push(currentStatement.trim());
  }
  
  return statements.filter(s => s.length > 0);
}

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
    
    // Find project root (where database/ directory is)
    let projectRoot = process.cwd();
    
    // If we're in server/ directory, go up one level
    if (path.basename(projectRoot) === 'server') {
      projectRoot = path.resolve(projectRoot, '..');
    }
    
    // Check if database/ directory exists
    const databaseDir = path.join(projectRoot, 'database', 'migrations');
    if (!fsSync.existsSync(databaseDir)) {
      // Try going up one more level
      const parentRoot = path.resolve(projectRoot, '..');
      if (fs.existsSync(path.join(parentRoot, 'database', 'migrations'))) {
        projectRoot = parentRoot;
      }
    }
    
    const migrationPath = path.join(
      projectRoot,
      'database',
      'migrations',
      migrationFileName
    );

      // Check if migration file exists
      if (!fsSync.existsSync(migrationPath)) {
        throw new Error(`Migration file not found: ${migrationPath}`);
      }

    // Read the migration file
    const migrationSQL = await fs.readFile(migrationPath, 'utf-8');

    try {
      // For SQLite, transactions are handled automatically by better-sqlite3
      // For PostgreSQL, we need explicit BEGIN
      if (dbType !== 'sqlite') {
        await adapter.query('BEGIN');
      }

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
      // First check if schema_migrations table exists and has the record
      let migrationAlreadyApplied = false;
      try {
        const checkQuery = dbType === 'sqlite'
          ? "SELECT version FROM schema_migrations WHERE version = ?"
          : 'SELECT version FROM schema_migrations WHERE version = $1';
        
        const checkParams = dbType === 'sqlite' ? ['001_initial_schema'] : ['001_initial_schema'];
        const { rows } = await adapter.query(checkQuery, checkParams);
        migrationAlreadyApplied = rows.length > 0;
      } catch (error) {
        // Table doesn't exist yet, migration not applied
        migrationAlreadyApplied = false;
      }

      if (!migrationAlreadyApplied) {
        logger.info(`Running migration: 001_initial_schema (${dbType})`);

        if (dbType === 'sqlite') {
          // For SQLite, split and execute statements one by one
          // This is more reliable than exec() for complex migrations
          const statements = splitSQLStatements(migrationSQL);
          
          for (const statement of statements) {
            if (statement.trim() && !statement.trim().startsWith('--')) {
              try {
                await adapter.query(statement);
              } catch (error: any) {
                // Some statements might fail if objects already exist
                // Log but continue for non-critical errors
                if (error.message && 
                    !error.message.includes('already exists') && 
                    !error.message.includes('duplicate') &&
                    !error.message.includes('no such table') &&
                    !error.message.includes('no such column')) {
                  throw error;
                }
                logger.warn(`Migration statement warning (continuing): ${error.message}`);
              }
            }
          }
        } else {
          // For PostgreSQL, execute as single query
          await adapter.query(migrationSQL);
        }

        // Record that this migration has been executed
        const insertSQL = dbType === 'sqlite'
          ? "INSERT INTO schema_migrations (version) VALUES (?)"
          : "INSERT INTO schema_migrations (version) VALUES ($1)";
        
        const insertParams = dbType === 'sqlite' ? ['001_initial_schema'] : ['001_initial_schema'];
        await adapter.query(insertSQL, insertParams);

        logger.info('✅ Migration 001_initial_schema completed successfully');
      } else {
        logger.info('Migration 001_initial_schema already applied, skipping');
      }

      if (dbType !== 'sqlite') {
        await adapter.query('COMMIT');
      }
    } catch (error) {
      if (dbType !== 'sqlite') {
        try {
          await adapter.query('ROLLBACK');
        } catch (rollbackError) {
          // Ignore rollback errors
        }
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
