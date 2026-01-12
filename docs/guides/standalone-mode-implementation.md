# Standalone Mode Implementation Guide

## Goal

Create a version of the application that works without Docker:
- **Redis** → in-memory storage (Map/object)
- **PostgreSQL** → SQLite (local database file)

## Complexity Assessment

**Overall Complexity: LOW-MEDIUM**

### Redis Replacement: ⭐ VERY EASY
- Redis is not actually used in the code (only connection)
- Replacing with a simple in-memory Map will take ~30 minutes

### PostgreSQL → SQLite: ⭐⭐ MEDIUM
- Need to rewrite migrations (~2-3 hours)
- Adapt SQL queries (~1-2 hours)
- Test (~1 hour)

**Total: ~4-6 hours of work**

## Implementation Plan

### Stage 1: Create Database Abstraction

#### 1.1. Create Database Adapter

```typescript
// server/src/database/adapter.ts
export interface DatabaseAdapter {
  query(text: string, params?: any[]): Promise<{ rows: any[] }>;
  connect(): Promise<void>;
  close(): Promise<void>;
}

// PostgreSQL adapter (existing)
export class PostgreSQLAdapter implements DatabaseAdapter {
  // ...
}

// SQLite adapter (new)
export class SQLiteAdapter implements DatabaseAdapter {
  // ...
}
```

#### 1.2. Update connection.ts

```typescript
// server/src/database/connection.ts
import { DatabaseAdapter } from './adapter';
import { PostgreSQLAdapter } from './adapters/postgres';
import { SQLiteAdapter } from './adapters/sqlite';

let adapter: DatabaseAdapter;

export const connectDatabase = async (): Promise<DatabaseAdapter> => {
  const dbType = process.env.DB_TYPE || 'postgresql';
  
  if (dbType === 'sqlite') {
    adapter = new SQLiteAdapter(process.env.DATABASE_URL || './data/prompt_library.db');
  } else {
    adapter = new PostgreSQLAdapter(process.env.DATABASE_URL!);
  }
  
  await adapter.connect();
  return adapter;
};

export const getDatabase = (): DatabaseAdapter => {
  if (!adapter) {
    throw new Error('Database not initialized');
  }
  return adapter;
};
```

### Stage 2: Replace Redis with In-Memory Storage

#### 2.1. Create In-Memory Store

```typescript
// server/src/config/memory-store.ts
class MemoryStore {
  private store = new Map<string, any>();
  private ttl = new Map<string, number>();

  async set(key: string, value: any, ttlSeconds?: number): Promise<void> {
    this.store.set(key, value);
    if (ttlSeconds) {
      this.ttl.set(key, Date.now() + ttlSeconds * 1000);
    }
  }

  async get(key: string): Promise<any> {
    const ttlTime = this.ttl.get(key);
    if (ttlTime && Date.now() > ttlTime) {
      this.store.delete(key);
      this.ttl.delete(key);
      return null;
    }
    return this.store.get(key) || null;
  }

  async del(key: string): Promise<void> {
    this.store.delete(key);
    this.ttl.delete(key);
  }

  async exists(key: string): Promise<boolean> {
    return this.store.has(key);
  }
}

export const memoryStore = new MemoryStore();
```

#### 2.2. Update redis.ts to Support Both Modes

```typescript
// server/src/config/redis.ts
import { createClient, RedisClientType } from 'redis';
import { memoryStore } from './memory-store';
import { logger } from './logger';

let redisClient: RedisClientType | null = null;
const useMemoryStore = process.env.USE_MEMORY_STORE === 'true' || !process.env.REDIS_URL;

export const connectRedis = async () => {
  if (useMemoryStore) {
    logger.info('Using in-memory store instead of Redis');
    return null;
  }

  if (redisClient) {
    return redisClient;
  }

  const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
  redisClient = createClient({ url: redisUrl });
  
  // ... existing connection code ...
  
  return redisClient;
};

export const getRedisClient = () => {
  if (useMemoryStore) {
    return memoryStore;
  }
  
  if (!redisClient) {
    throw new Error('Redis not initialized');
  }
  return redisClient;
};
```

### Stage 3: SQLite Migrations

#### 3.1. Create SQLite Version of Migrations

```sql
-- database/migrations/001_initial_schema.sqlite.sql

-- SQLite doesn't support extensions, use built-in functions
-- Generate UUIDs in Node.js

CREATE TABLE users (
    id TEXT PRIMARY KEY, -- UUID as TEXT
    email TEXT UNIQUE NOT NULL,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    first_name TEXT,
    last_name TEXT,
    avatar_url TEXT,
    preferences TEXT DEFAULT '{}', -- JSON as TEXT
    email_verified INTEGER DEFAULT 0, -- BOOLEAN as INTEGER
    is_active INTEGER DEFAULT 1,
    last_login_at TEXT, -- TIMESTAMP as TEXT (ISO 8601)
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),
    
    CHECK (email LIKE '%@%.%'),
    CHECK (length(username) >= 3)
);

CREATE TABLE folders (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    parent_id TEXT REFERENCES folders(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    path TEXT NOT NULL,
    depth INTEGER NOT NULL DEFAULT 0,
    sort_order INTEGER DEFAULT 0,
    metadata TEXT DEFAULT '{}',
    is_deleted INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),
    
    CHECK (depth >= 0 AND depth <= 20),
    CHECK (length(trim(name)) > 0),
    CHECK (path LIKE '/%/%')
);

-- ... other tables similarly ...
```

#### 3.2. Key Changes for SQLite:

1. **UUID**: `TEXT` instead of `UUID`, generate in Node.js
2. **BOOLEAN**: `INTEGER` (0/1) instead of `BOOLEAN`
3. **JSONB**: `TEXT` with JSON, validate via `json_valid()`
4. **TIMESTAMP**: `TEXT` (ISO 8601) or `INTEGER` (unix timestamp)
5. **Arrays**: JSON in TEXT column

### Stage 4: SQL Query Adaptation

#### 4.1. Create SQL Builder Supporting Both Dialects

```typescript
// server/src/database/sql-builder.ts
export class SQLBuilder {
  private dbType: 'postgresql' | 'sqlite';

  constructor(dbType: 'postgresql' | 'sqlite') {
    this.dbType = dbType;
  }

  // ILIKE → LIKE with COLLATE NOCASE for SQLite
  ilike(column: string, param: string): string {
    if (this.dbType === 'sqlite') {
      return `${column} LIKE ${param} COLLATE NOCASE`;
    }
    return `${column} ILIKE ${param}`;
  }

  // ANY(array) → IN for SQLite
  any(column: string, param: string, values: any[]): { sql: string; params: any[] } {
    if (this.dbType === 'sqlite') {
      const placeholders = values.map((_, i) => `$${i + 1}`).join(', ');
      return {
        sql: `${column} IN (${placeholders})`,
        params: values
      };
    }
    return {
      sql: `${column} = ANY(${param}::text[])`,
      params: [values]
    };
  }

  // array_agg → GROUP_CONCAT for SQLite
  arrayAgg(column: string, alias: string): string {
    if (this.dbType === 'sqlite') {
      return `GROUP_CONCAT(${column}) as ${alias}`;
    }
    return `array_agg(${column}) as ${alias}`;
  }
}
```

#### 4.2. Update Services to Use SQL Builder

Example for `searchService.ts`:

```typescript
// Before:
conditions.push(`p.title ILIKE $${paramCounter}`);

// After:
const sqlBuilder = new SQLBuilder(dbType);
const ilikeClause = sqlBuilder.ilike('p.title', `$${paramCounter}`);
conditions.push(ilikeClause);
```

### Stage 5: Update package.json

```json
{
  "dependencies": {
    // Remove or make optional:
    // "redis": "^4.6.8",
    
    // Add:
    "better-sqlite3": "^9.0.0",
    // or
    "sql.js": "^1.8.0" // for browser version
  },
  "devDependencies": {
    "@types/better-sqlite3": "^7.6.0"
  }
}
```

### Stage 6: Update Configuration

#### 6.1. .env.example

```bash
# Database type: 'postgresql' or 'sqlite'
DB_TYPE=sqlite

# For PostgreSQL
DATABASE_URL=postgresql://user:pass@localhost:5432/dbname

# For SQLite
DATABASE_URL=./data/prompt_library.db

# Redis (optional, use memory store if not set)
USE_MEMORY_STORE=true
REDIS_URL=redis://localhost:6379
```

#### 6.2. Update docker-compose.yml (optional)

Add profile for standalone mode:

```yaml
services:
  api-standalone:
    # ... without dependencies on postgres/redis
    environment:
      DB_TYPE: sqlite
      DATABASE_URL: ./data/prompt_library.db
      USE_MEMORY_STORE: "true"
    profiles:
      - standalone
```

## Testing

### Checklist:

- [ ] SQLite migrations create all tables
- [ ] All CRUD operations work
- [ ] Search works (ILIKE → LIKE)
- [ ] Tag filtering works (ANY → IN)
- [ ] Aggregations work (array_agg → GROUP_CONCAT)
- [ ] In-memory store works for sessions/cache
- [ ] E2E tests pass

## Standalone Mode Benefits

1. ✅ No Docker required
2. ✅ Simple installation (Node.js only)
3. ✅ Portability (SQLite file)
4. ✅ Suitable for development and small deployments
5. ✅ Fewer dependencies

## Limitations

1. ⚠️ SQLite doesn't support concurrent writes (but sufficient for most cases)
2. ⚠️ No full-featured full-text search (can use FTS5)
3. ⚠️ In-memory store loses data on restart (normal for cache)

## Recommendations

1. **For development**: use standalone mode
2. **For production**: PostgreSQL + Redis (if scalability needed)
3. **For portable applications**: SQLite + in-memory store

## Database Switching

The application supports switching between PostgreSQL and SQLite via the `DB_TYPE` environment variable.

### Quick Switch

```bash
# Use PostgreSQL
DB_TYPE=postgresql npm run dev

# Use SQLite
DB_TYPE=sqlite npm run dev:sqlite
```

See [Quick Switch Guide](./quick-switch-guide.md) for detailed instructions.

## Next Steps

1. Create database adapter interface
2. Implement SQLite adapter
3. Rewrite migrations for SQLite
4. Create SQL builder
5. Update services
6. Replace Redis with in-memory
7. Test
