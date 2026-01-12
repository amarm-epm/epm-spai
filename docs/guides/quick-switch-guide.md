# Quick Database Switch Guide

## TL;DR - How to Switch

### Default: SQLite (Standalone, No Docker)
```bash
# Just run (no Docker needed!)
npm run dev

# Or explicitly:
npm run dev:sqlite
```

**Default configuration:**
- Database: SQLite (file-based, no Docker)
- Cache: In-memory store (no Redis)

### Switch to PostgreSQL (Docker)
```bash
# 1. Update .env file
DB_TYPE=postgresql
DATABASE_URL=postgresql://prompt_user:prompt_password@localhost:5432/prompt_library
USE_MEMORY_STORE=false
REDIS_URL=redis://localhost:6379

# 2. Start with Docker
npm run dev:postgres
```

## Environment Variable: DB_TYPE

The application uses the `DB_TYPE` environment variable to determine which database to use:

- **Default:** `DB_TYPE=sqlite` → Uses SQLite (standalone, no Docker)
- `DB_TYPE=postgresql` → Uses PostgreSQL (requires Docker)

**Note:** SQLite adapter is planned but not yet implemented. Currently defaults to PostgreSQL until SQLite adapter is ready.

## Available npm Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start with Docker (uses current .env) |
| `npm run dev:postgres` | Force PostgreSQL mode with Docker |
| `npm run dev:sqlite` | Start standalone with SQLite |
| `npm run dev:standalone` | Alias for `dev:sqlite` |
| `npm run migrate` | Run migrations for current DB_TYPE |
| `npm run migrate:postgres` | Run PostgreSQL migrations |
| `npm run migrate:sqlite` | Run SQLite migrations |

## Configuration Files

### .env File Structure

```bash
# Required: Database type
DB_TYPE=postgresql  # or 'sqlite'

# PostgreSQL connection string (required if DB_TYPE=postgresql)
DATABASE_URL=postgresql://user:pass@localhost:5432/dbname

# SQLite file path (required if DB_TYPE=sqlite)
# DATABASE_URL=./data/prompt_library.db

# Redis configuration
USE_MEMORY_STORE=false  # true for SQLite mode
REDIS_URL=redis://localhost:6379
```

### Example Configurations

**PostgreSQL (.env.postgres.example):**
```bash
DB_TYPE=postgresql
DATABASE_URL=postgresql://prompt_user:prompt_password@localhost:5432/prompt_library
USE_MEMORY_STORE=false
REDIS_URL=redis://localhost:6379
```

**SQLite (.env.sqlite.example):**
```bash
DB_TYPE=sqlite
DATABASE_URL=./data/prompt_library.db
USE_MEMORY_STORE=true
```

## Step-by-Step Switching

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
   npm run dev:sqlite
   ```

### From SQLite to PostgreSQL

1. **Stop server** (Ctrl+C)

2. **Start PostgreSQL:**
   ```bash
   docker-compose up -d postgres redis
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

5. **Start with Docker:**
   ```bash
   npm run dev:postgres
   ```

## Verification

After switching, check the server logs:

**SQLite mode:**
```
[INFO] Database type: sqlite
[INFO] Connected to sqlite database
[INFO] Using in-memory store instead of Redis
```

**PostgreSQL mode:**
```
[INFO] Database type: postgresql
[INFO] Database connection established successfully
[INFO] Redis client connected
```

## Troubleshooting

### "DATABASE_URL is required"
- Make sure `.env` file exists and contains `DATABASE_URL`
- Check that `DB_TYPE` matches your database choice

### "Database not initialized"
- Ensure `connectDatabase()` is called before using database
- Check that migrations have been run

### SQLite file not found
- Create the directory: `mkdir -p data`
- Check `DATABASE_URL` path is correct

### Wrong database type detected
- Verify `DB_TYPE` in `.env` file
- Restart the server after changing `.env`

## See Also

- [Database Switching Guide](./database-switching-guide.md) - Detailed guide
- [Standalone Mode Implementation](./standalone-mode-implementation.md) - Implementation details
