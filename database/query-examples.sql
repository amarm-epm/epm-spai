-- AI Prompt Management Library - Query Examples
-- File: query-examples.sql
-- Created: 2025-09-28
-- Description: Common query patterns and examples for the AI Prompt Management Library

-- ============================================================================
-- HIERARCHICAL FOLDER QUERIES
-- ============================================================================

-- Get complete folder tree for a user
WITH RECURSIVE folder_tree AS (
    -- Base case: root folders
    SELECT
        id,
        parent_id,
        name,
        path,
        depth,
        ARRAY[name] as folder_path,
        name::text as full_path
    FROM folders
    WHERE user_id = $1 AND parent_id IS NULL AND is_deleted = FALSE

    UNION ALL

    -- Recursive case: child folders
    SELECT
        f.id,
        f.parent_id,
        f.name,
        f.path,
        f.depth,
        ft.folder_path || f.name,
        ft.full_path || ' > ' || f.name
    FROM folders f
    INNER JOIN folder_tree ft ON f.parent_id = ft.id
    WHERE f.is_deleted = FALSE
)
SELECT
    id,
    name,
    depth,
    full_path,
    (SELECT COUNT(*) FROM prompts WHERE folder_id = folder_tree.id AND is_deleted = FALSE) as prompt_count
FROM folder_tree
ORDER BY depth, name;

-- Get folder with all parent folders (breadcrumb)
WITH RECURSIVE folder_parents AS (
    -- Start with the target folder
    SELECT
        id,
        parent_id,
        name,
        depth,
        0 as level
    FROM folders
    WHERE id = $1

    UNION ALL

    -- Get parent folders
    SELECT
        f.id,
        f.parent_id,
        f.name,
        f.depth,
        fp.level + 1
    FROM folders f
    INNER JOIN folder_parents fp ON f.id = fp.parent_id
)
SELECT
    id,
    name,
    depth,
    level
FROM folder_parents
ORDER BY level DESC;

-- Move folder and update all child paths
UPDATE folders
SET parent_id = $1,
    path = (
        SELECT COALESCE(path, '/') FROM folders WHERE id = $1
    ) || id::text || '/'
WHERE id = $2;

-- Update all descendant paths after folder move
WITH RECURSIVE descendant_folders AS (
    -- Start with moved folder
    SELECT
        id,
        parent_id,
        name,
        (SELECT COALESCE(path, '/') FROM folders WHERE id = $1) || id::text || '/' as new_path
    FROM folders
    WHERE id = $2

    UNION ALL

    -- Get all descendants
    SELECT
        f.id,
        f.parent_id,
        f.name,
        df.new_path || f.id::text || '/'
    FROM folders f
    INNER JOIN descendant_folders df ON f.parent_id = df.id
)
UPDATE folders
SET path = descendant_folders.new_path
FROM descendant_folders
WHERE folders.id = descendant_folders.id;

-- ============================================================================
-- FULL-TEXT SEARCH QUERIES
-- ============================================================================

-- Basic full-text search across prompts
SELECT
    p.id,
    p.title,
    p.description,
    p.usage_count,
    p.is_favorite,
    f.name as folder_name,
    array_agg(DISTINCT t.name) FILTER (WHERE t.name IS NOT NULL) as tags,
    ts_rank(si.content_vector, plainto_tsquery('english', $2)) as content_rank,
    ts_rank(si.title_vector, plainto_tsquery('english', $2)) as title_rank,
    si.base_rank * si.usage_rank * si.freshness_rank as total_rank
FROM prompts p
LEFT JOIN folders f ON p.folder_id = f.id
LEFT JOIN prompt_tags pt ON p.id = pt.prompt_id
LEFT JOIN tags t ON pt.tag_id = t.id
INNER JOIN search_index si ON p.id = si.prompt_id
WHERE p.user_id = $1
    AND p.is_deleted = FALSE
    AND (
        si.content_vector @@ plainto_tsquery('english', $2)
        OR si.title_vector @@ plainto_tsquery('english', $2)
    )
GROUP BY p.id, p.title, p.description, p.usage_count, p.is_favorite,
         f.name, si.content_vector, si.title_vector, si.base_rank,
         si.usage_rank, si.freshness_rank
ORDER BY
    (ts_rank(si.title_vector, plainto_tsquery('english', $2)) * 2.0 +
     ts_rank(si.content_vector, plainto_tsquery('english', $2))) *
    (si.base_rank * si.usage_rank * si.freshness_rank) DESC
LIMIT 50;

-- Advanced search with filters
SELECT
    p.id,
    p.title,
    p.description,
    p.created_at,
    p.updated_at,
    f.name as folder_name,
    array_agg(DISTINCT t.name) FILTER (WHERE t.name IS NOT NULL) as tags
FROM prompts p
LEFT JOIN folders f ON p.folder_id = f.id
LEFT JOIN prompt_tags pt ON p.id = pt.prompt_id
LEFT JOIN tags t ON pt.tag_id = t.id
INNER JOIN search_index si ON p.id = si.prompt_id
WHERE p.user_id = $1
    AND p.is_deleted = FALSE
    AND ($2::text IS NULL OR si.content_vector @@ plainto_tsquery('english', $2))
    AND ($3::uuid IS NULL OR p.folder_id = $3)
    AND ($4::text[] IS NULL OR EXISTS (
        SELECT 1 FROM prompt_tags pt2
        INNER JOIN tags t2 ON pt2.tag_id = t2.id
        WHERE pt2.prompt_id = p.id AND t2.name = ANY($4)
    ))
    AND ($5::boolean IS NULL OR p.is_favorite = $5)
    AND ($6::boolean IS NULL OR p.is_template = $6)
    AND ($7::timestamp IS NULL OR p.created_at >= $7)
    AND ($8::timestamp IS NULL OR p.created_at <= $8)
GROUP BY p.id, p.title, p.description, p.created_at, p.updated_at, f.name
ORDER BY
    CASE WHEN $2::text IS NOT NULL THEN
        ts_rank(si.content_vector, plainto_tsquery('english', $2))
    ELSE 0 END DESC,
    p.updated_at DESC
LIMIT $9 OFFSET $10;

-- Search suggestions based on partial query
SELECT DISTINCT
    word,
    ts_rank(to_tsvector('english', word), plainto_tsquery('english', $2)) as rank
FROM (
    SELECT unnest(string_to_array(searchable_content, ' ')) as word
    FROM search_index si
    INNER JOIN prompts p ON si.prompt_id = p.id
    WHERE p.user_id = $1 AND p.is_deleted = FALSE
) words
WHERE word ILIKE $2 || '%'
    AND length(word) > 2
ORDER BY rank DESC, word
LIMIT 10;

-- ============================================================================
-- ANALYTICS AND REPORTING QUERIES
-- ============================================================================

-- User dashboard statistics
SELECT
    (SELECT COUNT(*) FROM prompts WHERE user_id = $1 AND is_deleted = FALSE) as total_prompts,
    (SELECT COUNT(*) FROM folders WHERE user_id = $1 AND is_deleted = FALSE) as total_folders,
    (SELECT COUNT(*) FROM tags WHERE user_id = $1 AND is_deleted = FALSE) as total_tags,
    (SELECT COUNT(*) FROM prompts WHERE user_id = $1 AND is_favorite = TRUE AND is_deleted = FALSE) as favorite_prompts,
    (SELECT COUNT(*) FROM prompts WHERE user_id = $1 AND is_template = TRUE AND is_deleted = FALSE) as template_prompts,
    (SELECT COALESCE(SUM(usage_count), 0) FROM prompts WHERE user_id = $1 AND is_deleted = FALSE) as total_usage,
    (SELECT COUNT(*) FROM prompts WHERE user_id = $1 AND last_used_at > CURRENT_DATE - INTERVAL '7 days' AND is_deleted = FALSE) as recently_used_prompts;

-- Most popular prompts
SELECT
    p.id,
    p.title,
    p.usage_count,
    p.last_used_at,
    f.name as folder_name,
    array_agg(DISTINCT t.name) FILTER (WHERE t.name IS NOT NULL) as tags
FROM prompts p
LEFT JOIN folders f ON p.folder_id = f.id
LEFT JOIN prompt_tags pt ON p.id = pt.prompt_id
LEFT JOIN tags t ON pt.tag_id = t.id
WHERE p.user_id = $1
    AND p.is_deleted = FALSE
    AND p.usage_count > 0
GROUP BY p.id, p.title, p.usage_count, p.last_used_at, f.name
ORDER BY p.usage_count DESC, p.last_used_at DESC
LIMIT 10;

-- Tag usage statistics
SELECT
    t.id,
    t.name,
    t.color,
    t.usage_count,
    COUNT(pt.prompt_id) as active_prompt_count,
    AVG(p.usage_count) as avg_prompt_usage
FROM tags t
LEFT JOIN prompt_tags pt ON t.id = pt.tag_id
LEFT JOIN prompts p ON pt.prompt_id = p.id AND p.is_deleted = FALSE
WHERE t.user_id = $1 AND t.is_deleted = FALSE
GROUP BY t.id, t.name, t.color, t.usage_count
ORDER BY t.usage_count DESC, t.name;

-- Folder size analysis
SELECT
    f.id,
    f.name,
    f.depth,
    COUNT(p.id) as prompt_count,
    COALESCE(SUM(p.usage_count), 0) as total_usage,
    AVG(length(p.content))::int as avg_content_length,
    MAX(p.updated_at) as last_activity
FROM folders f
LEFT JOIN prompts p ON f.id = p.folder_id AND p.is_deleted = FALSE
WHERE f.user_id = $1 AND f.is_deleted = FALSE
GROUP BY f.id, f.name, f.depth
ORDER BY prompt_count DESC, total_usage DESC;

-- Recent activity feed
SELECT
    'prompt' as activity_type,
    p.id as entity_id,
    p.title as entity_name,
    'created' as action,
    p.created_at as activity_time,
    f.name as context
FROM prompts p
LEFT JOIN folders f ON p.folder_id = f.id
WHERE p.user_id = $1 AND p.is_deleted = FALSE
    AND p.created_at > CURRENT_TIMESTAMP - INTERVAL '30 days'

UNION ALL

SELECT
    'prompt' as activity_type,
    p.id as entity_id,
    p.title as entity_name,
    'used' as action,
    p.last_used_at as activity_time,
    f.name as context
FROM prompts p
LEFT JOIN folders f ON p.folder_id = f.id
WHERE p.user_id = $1 AND p.is_deleted = FALSE
    AND p.last_used_at IS NOT NULL
    AND p.last_used_at > CURRENT_TIMESTAMP - INTERVAL '30 days'

UNION ALL

SELECT
    'folder' as activity_type,
    f.id as entity_id,
    f.name as entity_name,
    'created' as action,
    f.created_at as activity_time,
    NULL as context
FROM folders f
WHERE f.user_id = $1 AND f.is_deleted = FALSE
    AND f.created_at > CURRENT_TIMESTAMP - INTERVAL '30 days'

ORDER BY activity_time DESC
LIMIT 20;

-- ============================================================================
-- PERFORMANCE MONITORING QUERIES
-- ============================================================================

-- Database size analysis
SELECT
    schemaname,
    tablename,
    attname,
    n_distinct,
    correlation,
    most_common_vals,
    most_common_freqs
FROM pg_stats
WHERE schemaname = 'public'
    AND tablename IN ('users', 'folders', 'prompts', 'tags', 'prompt_tags')
ORDER BY tablename, attname;

-- Index usage statistics
SELECT
    schemaname,
    tablename,
    indexname,
    idx_scan as index_scans,
    idx_tup_read as tuples_read,
    idx_tup_fetch as tuples_fetched
FROM pg_stat_user_indexes
WHERE schemaname = 'public'
ORDER BY idx_scan DESC;

-- Table size information
SELECT
    schemaname,
    tablename,
    pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) as total_size,
    pg_size_pretty(pg_relation_size(schemaname||'.'||tablename)) as table_size,
    pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename) - pg_relation_size(schemaname||'.'||tablename)) as index_size
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;

-- Slow query identification
SELECT
    query,
    calls,
    total_time,
    mean_time,
    rows,
    100.0 * shared_blks_hit / nullif(shared_blks_hit + shared_blks_read, 0) AS hit_percent
FROM pg_stat_statements
WHERE query LIKE '%prompts%' OR query LIKE '%folders%'
ORDER BY mean_time DESC
LIMIT 10;

-- ============================================================================
-- DATA INTEGRITY CHECKS
-- ============================================================================

-- Check for orphaned records
SELECT 'Orphaned prompts' as issue_type, COUNT(*) as count
FROM prompts p
LEFT JOIN users u ON p.user_id = u.id
WHERE u.id IS NULL

UNION ALL

SELECT 'Orphaned folders' as issue_type, COUNT(*) as count
FROM folders f
LEFT JOIN users u ON f.user_id = u.id
WHERE u.id IS NULL

UNION ALL

SELECT 'Orphaned tags' as issue_type, COUNT(*) as count
FROM tags t
LEFT JOIN users u ON t.user_id = u.id
WHERE u.id IS NULL

UNION ALL

SELECT 'Orphaned prompt_tags' as issue_type, COUNT(*) as count
FROM prompt_tags pt
LEFT JOIN prompts p ON pt.prompt_id = p.id
LEFT JOIN tags t ON pt.tag_id = t.id
WHERE p.id IS NULL OR t.id IS NULL

UNION ALL

SELECT 'Missing search index' as issue_type, COUNT(*) as count
FROM prompts p
LEFT JOIN search_index si ON p.id = si.prompt_id
WHERE si.prompt_id IS NULL AND p.is_deleted = FALSE;

-- Check constraint violations
SELECT
    conname as constraint_name,
    conrelid::regclass as table_name,
    'CHECK constraint violation' as issue_type
FROM pg_constraint
WHERE contype = 'c' AND NOT convalidated;

-- Verify folder hierarchy integrity
WITH RECURSIVE folder_check AS (
    SELECT id, parent_id, name, path, depth, 1 as level
    FROM folders
    WHERE parent_id IS NULL

    UNION ALL

    SELECT f.id, f.parent_id, f.name, f.path, f.depth, fc.level + 1
    FROM folders f
    INNER JOIN folder_check fc ON f.parent_id = fc.id
    WHERE fc.level < 100  -- Prevent infinite recursion
)
SELECT
    'Incorrect depth' as issue_type,
    COUNT(*) as count
FROM folder_check fc
INNER JOIN folders f ON fc.id = f.id
WHERE fc.level - 1 != f.depth;

-- ============================================================================
-- BACKUP AND MAINTENANCE QUERIES
-- ============================================================================

-- Clean up expired sessions
DELETE FROM user_sessions
WHERE expires_at < CURRENT_TIMESTAMP
   OR (last_accessed_at < CURRENT_TIMESTAMP - INTERVAL '30 days' AND is_active = FALSE);

-- Update search index for modified prompts
INSERT INTO search_index (prompt_id, user_id, searchable_content, prompt_metadata, base_rank, usage_rank, freshness_rank)
SELECT
    p.id,
    p.user_id,
    p.title || ' ' || p.content || ' ' || COALESCE(p.description, '') || ' ' ||
    COALESCE((
        SELECT string_agg(t.name, ' ')
        FROM tags t
        INNER JOIN prompt_tags pt ON t.id = pt.tag_id
        WHERE pt.prompt_id = p.id
    ), '') as searchable_content,
    jsonb_build_object(
        'title', p.title,
        'description', p.description,
        'folder_id', p.folder_id,
        'is_favorite', p.is_favorite,
        'is_template', p.is_template,
        'usage_count', p.usage_count,
        'last_used_at', p.last_used_at
    ) as prompt_metadata,
    CASE WHEN p.is_favorite THEN 1.5 ELSE 1.0 END as base_rank,
    CASE
        WHEN p.usage_count = 0 THEN 1.0
        WHEN p.usage_count < 10 THEN 1.1
        WHEN p.usage_count < 50 THEN 1.3
        ELSE 1.5
    END as usage_rank,
    CASE
        WHEN p.updated_at > CURRENT_TIMESTAMP - INTERVAL '7 days' THEN 1.2
        WHEN p.updated_at > CURRENT_TIMESTAMP - INTERVAL '30 days' THEN 1.1
        ELSE 1.0
    END as freshness_rank
FROM prompts p
LEFT JOIN search_index si ON p.id = si.prompt_id
WHERE p.is_deleted = FALSE
    AND (si.prompt_id IS NULL OR si.updated_at < p.updated_at)
ON CONFLICT (prompt_id) DO UPDATE SET
    searchable_content = EXCLUDED.searchable_content,
    prompt_metadata = EXCLUDED.prompt_metadata,
    base_rank = EXCLUDED.base_rank,
    usage_rank = EXCLUDED.usage_rank,
    freshness_rank = EXCLUDED.freshness_rank,
    updated_at = CURRENT_TIMESTAMP;

-- Vacuum and analyze tables for performance
VACUUM ANALYZE users;
VACUUM ANALYZE folders;
VACUUM ANALYZE prompts;
VACUUM ANALYZE tags;
VACUUM ANALYZE prompt_tags;
VACUUM ANALYZE search_index;

-- Archive old audit logs (older than 1 year)
CREATE TABLE IF NOT EXISTS audit_logs_archive (LIKE audit_logs INCLUDING ALL);

INSERT INTO audit_logs_archive
SELECT * FROM audit_logs
WHERE created_at < CURRENT_TIMESTAMP - INTERVAL '1 year';

DELETE FROM audit_logs
WHERE created_at < CURRENT_TIMESTAMP - INTERVAL '1 year';

-- Query examples complete