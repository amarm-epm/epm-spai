# Database Switching Guide

This guide explains how to switch between PostgreSQL and SQLite database backends.

## Quick Switch

### Using Environment Variables

The application automatically detects the database type based on the `DB_TYPE` environment variable:

```bash
# Use SQLite (default, standalone, no Docker)
DB_TYPE=sqlite
DATABASE_URL=./data/prompt_library.db
USE_MEMORY_STORE=true

# Use PostgreSQL (requires Docker)
DB_TYPE=postgresql
DATABASE_URL=postgresql://user:pass@localhost:5432/dbname
USE_MEMORY_STORE=false
REDIS_URL=redis://localhost:6379
```

**Default Configuration:**
- Database: SQLite (standalone, no Docker required)
- Cache: In-memory store (no Redis required)

### Using npm Scripts

```bash
# Start with PostgreSQL (Docker)
npm run dev:postgres

# Start with SQLite (standalone)
npm run dev:sqlite

# Start with current .env settings
npm run dev
```

## Configuration Files

### Option 1: Single .env File

Create a `.env` file in the project root:

```bash
# Database type: 'postgresql' or 'sqlite'
DB_TYPE=postgresql

# PostgreSQL configuration
DATABASE_URL=postgresql://prompt_user:prompt_password@localhost:5432/prompt_library

# SQLite configuration (used when DB_TYPE=sqlite)
# DATABASE_URL=./data/prompt_library.db

# Redis configuration (optional)
USE_MEMORY_STORE=false
REDIS_URL=redis://localhost:6379
```

### Option 2: Separate .env Files

Create multiple environment files for different modes:

**`.env.postgres`** (PostgreSQL with Docker):
```bash
DB_TYPE=postgresql
DATABASE_URL=postgresql://prompt_user:prompt_password@localhost:5432/prompt_library
USE_MEMORY_STORE=false
REDIS_URL=redis://localhost:6379
```

**`.env.sqlite`** (SQLite standalone):
```bash
DB_TYPE=sqlite
DATABASE_URL=./data/prompt_library.db
USE_MEMORY_STORE=true
```

Then use:
```bash
# Load PostgreSQL config
cp .env.postgres .env
npm run dev

# Load SQLite config
cp .env.sqlite .env
npm run dev
```

## Implementation Details

### Database Adapter Pattern

The application uses a database adapter pattern to abstract database operations:

```typescript
// server/src/database/adapter.ts
export interface DatabaseAdapter {
  query(text: string, params?: any[]): Promise<{ rows: any[] }>;
  connect(): Promise<void>;
  close(): Promise<void>;
  getDbType(): 'postgresql' | 'sqlite';
}
```

### Connection Logic

```typescript
// server/src/database/connection.ts
import { DatabaseAdapter } from './adapter';
import { PostgreSQLAdapter } from './adapters/postgres';
import { SQLiteAdapter } from './adapters/sqlite';

let adapter: DatabaseAdapter;

export const connectDatabase = async (): Promise<DatabaseAdapter> => {
  const dbType = (process.env.DB_TYPE || 'sqlite').toLowerCase();
  
  if (dbType === 'sqlite') {
    const dbPath = process.env.DATABASE_URL || './data/prompt_library.db';
    adapter = new SQLiteAdapter(dbPath);
  } else {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error('DATABASE_URL is required for PostgreSQL');
    }
    adapter = new PostgreSQLAdapter(connectionString);
  }
  
  await adapter.connect();
  logger.info(`Connected to ${dbType} database`);
  return adapter;
};

export const getDatabase = (): DatabaseAdapter => {
  if (!adapter) {
    throw new Error('Database not initialized. Call connectDatabase() first.');
  }
  return adapter;
};

export const getDbType = (): 'postgresql' | 'sqlite' => {
  return adapter?.getDbType() || (process.env.DB_TYPE as 'postgresql' | 'sqlite') || 'postgresql';
};
```

## Migration Strategy

### Running Migrations

Migrations are automatically selected based on database type:

```bash
# Run migrations for current DB_TYPE
npm run migrate

# Explicitly run PostgreSQL migrations
npm run migrate:postgres

# Explicitly run SQLite migrations
npm run migrate:sqlite
```

### Migration Files Structure

```
database/
├── migrations/
│   ├── 001_initial_schema.sql          # PostgreSQL
│   ├── 001_initial_schema.sqlite.sql   # SQLite
│   └── ...
└── migrate.ts                          # Auto-detects DB_TYPE
```

## Service Layer Changes

Services use the database adapter and SQL builder to work with both databases:

```typescript
// server/src/services/promptService.ts
import { getDatabase, getDbType } from '../database/connection';
import { SQLBuilder } from '../database/sql-builder';

export class PromptService {
  private db = getDatabase();
  private sqlBuilder = new SQLBuilder(getDbType());

  async searchPrompts(query: string) {
    const ilikeClause = this.sqlBuilder.ilike('p.title', '$1');
    const sql = `SELECT * FROM prompts WHERE ${ilikeClause}`;
    return await this.db.query(sql, [`%${query}%`]);
  }
}
```

## Switching Workflow

### From PostgreSQL to SQLite

1. **Stop Docker containers:**
   ```bash
   npm run down
   ```

2. **Update .env:**
   ```bash
   DB_TYPE=sqlite
   DATABASE_URL=./data/prompt_library.db
   USE_MEMORY_STORE=true
   ```

3. **Create data directory:**
   ```bash
   mkdir -p data
   ```

4. **Run SQLite migrations:**
   ```bash
   npm run migrate:sqlite
   ```

5. **Start server:**
   ```bash
   cd server && npm run dev
   ```

### From SQLite to PostgreSQL

1. **Stop server**

2. **Start PostgreSQL:**
   ```bash
   docker-compose up -d postgres
   ```

3. **Update .env:**
   ```bash
   DB_TYPE=postgresql
   DATABASE_URL=postgresql://prompt_user:prompt_password@localhost:5432/prompt_library
   USE_MEMORY_STORE=false
   REDIS_URL=redis://localhost:6379
   ```

4. **Run PostgreSQL migrations:**
   ```bash
   npm run migrate:postgres
   ```

5. **Start server:**
   ```bash
   npm run dev
   ```

## npm Scripts

Add these scripts to `package.json`:

```json
{
  "scripts": {
    "dev": "docker-compose up --build",
    "dev:postgres": "DB_TYPE=postgresql docker-compose up --build",
    "dev:sqlite": "DB_TYPE=sqlite cd server && npm run dev",
    "dev:standalone": "npm run dev:sqlite",
    "migrate": "cd server && npm run migrate",
    "migrate:postgres": "DB_TYPE=postgresql cd server && npm run migrate",
    "migrate:sqlite": "DB_TYPE=sqlite cd server && npm run migrate",
    "db:switch:postgres": "cp .env.postgres .env && echo 'Switched to PostgreSQL'",
    "db:switch:sqlite": "cp .env.sqlite .env && echo 'Switched to SQLite'"
  }
}
```

## Environment Detection

The application logs which database is being used:

```
[INFO] Database type: sqlite
[INFO] Connected to sqlite database
[INFO] Using in-memory store instead of Redis
```

Or:

```
[INFO] Database type: postgresql
[INFO] Database connection established successfully
[INFO] Redis client connected
```

## Troubleshooting

### Issue: "Database not initialized"

**Solution:** Make sure `connectDatabase()` is called before using the database.

### Issue: "DATABASE_URL is required"

**Solution:** Set `DATABASE_URL` in `.env` file or environment variables.

### Issue: SQLite file not found

**Solution:** Create the directory first:
```bash
mkdir -p data
```

### Issue: Wrong migration file used

**Solution:** Check `DB_TYPE` environment variable matches your database.

## Best Practices

1. **Use .env files** for different configurations
2. **Never commit .env files** to version control
3. **Use .env.example** as a template
4. **Test both modes** before deployment
5. **Document which mode** is used in each environment

## Production Recommendations

- **Development:** SQLite (faster setup, no Docker)
- **Staging:** PostgreSQL (matches production)
- **Production:** PostgreSQL (better for concurrent access)
- **Portable/Embedded:** SQLite (single file, easy deployment)
