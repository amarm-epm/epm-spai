# Database Migration Guide - AI Prompt Management Library

**Version:** 1.0
**Date:** 2025-09-28
**Status:** Production Ready

## Overview

This guide provides comprehensive instructions for managing database migrations, rollbacks, and maintenance for the AI Prompt Management Library. The migration system follows a sequential numbering approach with full rollback support and data integrity validation.

## Migration Strategy

### 1. Sequential Migration System

All database changes are managed through numbered migration files:

```
database/
├── migrations/
│   ├── 001_initial_schema.sql          # Initial database setup
│   ├── 002_add_feature_x.sql           # Future feature additions
│   └── 003_optimize_indexes.sql        # Performance improvements
├── rollbacks/
│   ├── 001_rollback_initial_schema.sql # Rollback for migration 001
│   ├── 002_rollback_feature_x.sql      # Rollback for migration 002
│   └── 003_rollback_optimize_indexes.sql
└── seeds/
    ├── development_seed.sql             # Development environment data
    └── test_seed.sql                    # Test environment data
```

### 2. Migration Naming Convention

- **Format**: `{number}_{descriptive_name}.sql`
- **Number**: Zero-padded 3-digit sequential number (001, 002, 003...)
- **Name**: Snake_case description of the change
- **Examples**:
  - `001_initial_schema.sql`
  - `002_add_user_preferences.sql`
  - `003_optimize_search_indexes.sql`

### 3. Rollback File Convention

- **Format**: `{number}_rollback_{descriptive_name}.sql`
- **Purpose**: Reverse all changes made by the corresponding migration
- **Requirements**: Every migration MUST have a corresponding rollback file

## Migration Implementation

### 1. Database Setup Process

#### Fresh Installation
```bash
# 1. Create PostgreSQL database
createdb ai_prompt_library

# 2. Connect to database
psql -d ai_prompt_library

# 3. Run initial migration
\i database/migrations/001_initial_schema.sql

# 4. Load seed data (development)
\i database/seeds/development_seed.sql

# 5. Verify installation
SELECT * FROM information_schema.tables WHERE table_schema = 'public';
```

#### Production Deployment
```bash
# 1. Backup existing database
pg_dump -h localhost -U username -d production_db > backup_$(date +%Y%m%d_%H%M%S).sql

# 2. Apply migration with transaction
psql -d production_db -c "BEGIN; \i database/migrations/001_initial_schema.sql; COMMIT;"

# 3. Verify migration success
psql -d production_db -c "SELECT 'Migration successful' as status;"
```

### 2. Migration Execution Guidelines

#### Pre-Migration Checklist
- [ ] Database backup completed
- [ ] Migration tested on staging environment
- [ ] Rollback script tested and verified
- [ ] Maintenance window scheduled (if required)
- [ ] Team notified of deployment

#### Migration Execution Steps
1. **Backup**: Always create a full database backup
2. **Test**: Run migration on a copy of production data
3. **Execute**: Apply migration within a transaction
4. **Verify**: Run verification queries to ensure success
5. **Monitor**: Check application logs and performance

#### Post-Migration Verification
```sql
-- Verify all expected tables exist
SELECT table_name, table_type
FROM information_schema.tables
WHERE table_schema = 'public'
ORDER BY table_name;

-- Check constraint integrity
SELECT conname, contype, confdeltype
FROM pg_constraint
WHERE connamespace = 'public'::regnamespace;

-- Verify indexes are created
SELECT schemaname, tablename, indexname, indexdef
FROM pg_indexes
WHERE schemaname = 'public'
ORDER BY tablename, indexname;

-- Test basic functionality
SELECT COUNT(*) as user_count FROM users;
SELECT COUNT(*) as folder_count FROM folders;
SELECT COUNT(*) as prompt_count FROM prompts;
```

## Rollback Procedures

### 1. When to Rollback

Rollback should be considered when:
- Migration causes application errors
- Performance degradation is observed
- Data integrity issues are detected
- Critical business functionality is broken

### 2. Rollback Execution

#### Emergency Rollback
```bash
# 1. Stop application to prevent further writes
systemctl stop ai-prompt-app

# 2. Execute rollback script
psql -d production_db -c "BEGIN; \i database/rollbacks/001_rollback_initial_schema.sql; COMMIT;"

# 3. Restore from backup if rollback fails
psql -d production_db < backup_20250928_120000.sql

# 4. Restart application
systemctl start ai-prompt-app
```

#### Controlled Rollback
```bash
# 1. Enter maintenance mode
psql -d production_db -c "UPDATE system_settings SET maintenance_mode = true;"

# 2. Complete pending operations
# Wait for active sessions to complete

# 3. Execute rollback
psql -d production_db -c "BEGIN; \i database/rollbacks/001_rollback_initial_schema.sql; COMMIT;"

# 4. Exit maintenance mode
psql -d production_db -c "UPDATE system_settings SET maintenance_mode = false;"
```

## Version Control and Tracking

### 1. Migration Tracking Table

Create a migrations table to track applied migrations:

```sql
CREATE TABLE IF NOT EXISTS schema_migrations (
    id SERIAL PRIMARY KEY,
    version VARCHAR(10) NOT NULL UNIQUE,
    description TEXT,
    applied_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    applied_by VARCHAR(100) DEFAULT CURRENT_USER,
    execution_time INTERVAL,
    checksum VARCHAR(64)
);

-- Record migration application
INSERT INTO schema_migrations (version, description, execution_time)
VALUES ('001', 'Initial schema creation', '00:02:34');
```

### 2. Migration Status Commands

```sql
-- Check current migration status
SELECT version, description, applied_at, applied_by
FROM schema_migrations
ORDER BY version DESC;

-- Verify migration integrity
SELECT version, checksum
FROM schema_migrations
WHERE checksum != md5(
    pg_read_file('database/migrations/' || version || '_*.sql')
);
```

## Data Migration Strategies

### 1. Large Dataset Migrations

For large data transformations:

```sql
-- Use batch processing for large updates
DO $$
DECLARE
    batch_size INTEGER := 1000;
    total_rows INTEGER;
    processed INTEGER := 0;
BEGIN
    SELECT COUNT(*) INTO total_rows FROM large_table;

    WHILE processed < total_rows LOOP
        UPDATE large_table
        SET new_column = transform_function(old_column)
        WHERE id IN (
            SELECT id FROM large_table
            WHERE new_column IS NULL
            LIMIT batch_size
        );

        processed := processed + batch_size;
        RAISE NOTICE 'Processed % of % rows', processed, total_rows;

        -- Allow other operations to proceed
        COMMIT;
        BEGIN;
    END LOOP;
END $$;
```

### 2. Zero-Downtime Migrations

For production systems requiring zero downtime:

1. **Dual-Write Pattern**: Write to both old and new structures
2. **Background Migration**: Migrate data in batches
3. **Switchover**: Atomically switch to new structure
4. **Cleanup**: Remove old structure after verification

## Performance Considerations

### 1. Index Creation

Create indexes concurrently to avoid locks:

```sql
-- Safe for production
CREATE INDEX CONCURRENTLY idx_prompts_search
ON prompts USING GIN(to_tsvector('english', content));

-- Verify index creation
SELECT schemaname, tablename, indexname, indexdef
FROM pg_indexes
WHERE indexname = 'idx_prompts_search';
```

### 2. Large Table Alterations

For large tables, consider:

```sql
-- Add columns with defaults efficiently
ALTER TABLE large_table ADD COLUMN new_col INTEGER;
UPDATE large_table SET new_col = default_value WHERE new_col IS NULL;
ALTER TABLE large_table ALTER COLUMN new_col SET NOT NULL;
ALTER TABLE large_table ALTER COLUMN new_col SET DEFAULT default_value;
```

### 3. Migration Monitoring

```sql
-- Monitor long-running queries during migration
SELECT
    pid,
    now() - pg_stat_activity.query_start AS duration,
    query
FROM pg_stat_activity
WHERE (now() - pg_stat_activity.query_start) > interval '5 minutes'
AND state = 'active';
```

## Environment-Specific Considerations

### 1. Development Environment

- Use full seed data for comprehensive testing
- Enable detailed logging for debugging
- Allow rapid iteration with easy rollbacks

```bash
# Development migration script
#!/bin/bash
echo "Applying development migration..."
psql -d dev_db -f database/migrations/001_initial_schema.sql
psql -d dev_db -f database/seeds/development_seed.sql
echo "Development environment ready!"
```

### 2. Staging Environment

- Mirror production configuration
- Use production-like data volumes
- Test complete migration and rollback procedures

```bash
# Staging migration script
#!/bin/bash
echo "Creating staging backup..."
pg_dump dev_db > staging_backup_$(date +%Y%m%d).sql

echo "Applying migration to staging..."
psql -d staging_db -c "BEGIN; \i database/migrations/001_initial_schema.sql; COMMIT;"

echo "Verifying migration..."
psql -d staging_db -f database/verification/001_verify_schema.sql
```

### 3. Production Environment

- Require manual approval for migrations
- Comprehensive backup and monitoring
- Gradual rollout with canary deployments

```bash
# Production migration script
#!/bin/bash
set -e

echo "=== PRODUCTION MIGRATION ==="
echo "Migration: 001_initial_schema.sql"
echo "Timestamp: $(date)"

read -p "Have you completed the pre-migration checklist? (yes/no): " confirm
if [ "$confirm" != "yes" ]; then
    echo "Migration cancelled. Complete checklist first."
    exit 1
fi

echo "Creating production backup..."
pg_dump -h prod-db -U app_user production_db > "prod_backup_$(date +%Y%m%d_%H%M%S).sql"

echo "Applying migration with rollback on failure..."
psql -h prod-db -U app_user -d production_db -v ON_ERROR_STOP=1 << EOF
BEGIN;
\i database/migrations/001_initial_schema.sql
COMMIT;
EOF

echo "Migration completed successfully!"
```

## Troubleshooting Common Issues

### 1. Migration Failures

**Lock Timeouts**:
```sql
-- Check for blocking queries
SELECT blocked_locks.pid AS blocked_pid,
       blocked_activity.usename AS blocked_user,
       blocking_locks.pid AS blocking_pid,
       blocking_activity.usename AS blocking_user,
       blocked_activity.query AS blocked_statement,
       blocking_activity.query AS current_statement_in_blocking_process
FROM pg_catalog.pg_locks blocked_locks
JOIN pg_catalog.pg_stat_activity blocked_activity ON blocked_activity.pid = blocked_locks.pid
JOIN pg_catalog.pg_locks blocking_locks ON blocking_locks.locktype = blocked_locks.locktype
JOIN pg_catalog.pg_stat_activity blocking_activity ON blocking_activity.pid = blocking_locks.pid
WHERE NOT blocked_locks.granted;
```

**Constraint Violations**:
```sql
-- Identify constraint violations before migration
SELECT conname, contype, conrelid::regclass AS table_name
FROM pg_constraint
WHERE NOT convalidated;

-- Check for data that would violate new constraints
SELECT COUNT(*) FROM prompts WHERE title IS NULL OR trim(title) = '';
```

### 2. Rollback Issues

**Partial Rollback State**:
- Restore from backup if rollback script fails
- Use point-in-time recovery for precise restoration
- Document recovery procedures for each migration

### 3. Performance Issues

**Index Creation Timeouts**:
```sql
-- Monitor index creation progress
SELECT
    schemaname,
    tablename,
    indexname,
    regexp_replace(indexdef, '.* USING ([^ ]+) .*', '\1') AS access_method,
    pg_size_pretty(pg_relation_size(indexrelid)) AS size
FROM pg_indexes
JOIN pg_class ON pg_class.relname = indexname
WHERE schemaname = 'public'
ORDER BY pg_relation_size(indexrelid) DESC;
```

## Best Practices Summary

### 1. Migration Development
- Always write rollback scripts first
- Test on production-like data volumes
- Use transactions for atomic operations
- Include comprehensive verification queries

### 2. Production Deployment
- Schedule maintenance windows for major changes
- Monitor system performance during and after migrations
- Have rollback procedures readily available
- Document all changes and decisions

### 3. Team Coordination
- Review all migrations in pull requests
- Maintain migration documentation
- Communicate deployment schedules
- Share post-deployment reports

---

**Migration Guide Status**: Complete
**Last Updated**: 2025-09-28
**Next Review**: 2025-10-28