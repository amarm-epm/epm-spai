-- AI Prompt Management Library - Rollback Initial Schema
-- Rollback: 001_rollback_initial_schema.sql
-- Created: 2025-09-28
-- Description: Rollback script for the initial database schema migration

-- WARNING: This script will completely remove the database schema and all data
-- Use with extreme caution in production environments

-- ============================================================================
-- DROP TRIGGERS (in reverse order of creation)
-- ============================================================================

-- Audit logging triggers
DROP TRIGGER IF EXISTS trigger_audit_tags ON tags;
DROP TRIGGER IF EXISTS trigger_audit_prompts ON prompts;
DROP TRIGGER IF EXISTS trigger_audit_folders ON folders;
DROP TRIGGER IF EXISTS trigger_audit_users ON users;

-- Tag usage count trigger
DROP TRIGGER IF EXISTS trigger_update_tag_usage_count ON prompt_tags;

-- Search index maintenance trigger
DROP TRIGGER IF EXISTS trigger_maintain_search_index ON prompts;

-- Folder hierarchy triggers
DROP TRIGGER IF EXISTS trigger_check_folder_circular_reference ON folders;
DROP TRIGGER IF EXISTS trigger_update_folder_path ON folders;

-- Updated timestamp triggers
DROP TRIGGER IF EXISTS trigger_tags_updated_at ON tags;
DROP TRIGGER IF EXISTS trigger_prompts_updated_at ON prompts;
DROP TRIGGER IF EXISTS trigger_folders_updated_at ON folders;
DROP TRIGGER IF EXISTS trigger_users_updated_at ON users;

-- ============================================================================
-- DROP FUNCTIONS
-- ============================================================================

DROP FUNCTION IF EXISTS create_audit_log();
DROP FUNCTION IF EXISTS update_tag_usage_count();
DROP FUNCTION IF EXISTS maintain_search_index();
DROP FUNCTION IF EXISTS check_folder_circular_reference();
DROP FUNCTION IF EXISTS update_folder_path();
DROP FUNCTION IF EXISTS update_updated_at_column();

-- ============================================================================
-- DROP INDEXES (in reverse order of dependency)
-- ============================================================================

-- Audit log indexes
DROP INDEX IF EXISTS idx_audit_logs_action;
DROP INDEX IF EXISTS idx_audit_logs_user_created;
DROP INDEX IF EXISTS idx_audit_logs_created;
DROP INDEX IF EXISTS idx_audit_logs_entity;
DROP INDEX IF EXISTS idx_audit_logs_user_id;

-- Session management indexes
DROP INDEX IF EXISTS idx_user_sessions_active;
DROP INDEX IF EXISTS idx_user_sessions_expires;
DROP INDEX IF EXISTS idx_user_sessions_refresh_token;
DROP INDEX IF EXISTS idx_user_sessions_token;
DROP INDEX IF EXISTS idx_user_sessions_user_id;

-- Search index table indexes
DROP INDEX IF EXISTS idx_search_index_prompt_metadata_gin;
DROP INDEX IF EXISTS idx_search_index_combined_rank;
DROP INDEX IF EXISTS idx_search_index_title_vector_gin;
DROP INDEX IF EXISTS idx_search_index_content_vector_gin;
DROP INDEX IF EXISTS idx_search_index_user_id;

-- Prompt tags association indexes
DROP INDEX IF EXISTS idx_prompt_tags_compound;
DROP INDEX IF EXISTS idx_prompt_tags_tag_id;
DROP INDEX IF EXISTS idx_prompt_tags_prompt_id;

-- Tags table indexes
DROP INDEX IF EXISTS idx_tags_usage;
DROP INDEX IF EXISTS idx_tags_active;
DROP INDEX IF EXISTS idx_tags_name;
DROP INDEX IF EXISTS idx_tags_user_id;

-- JSONB indexes for metadata queries
DROP INDEX IF EXISTS idx_prompts_variables_gin;
DROP INDEX IF EXISTS idx_prompts_metadata_gin;

-- Prompts table composite indexes
DROP INDEX IF EXISTS idx_prompts_recent_activity;
DROP INDEX IF EXISTS idx_prompts_user_folder_active;

-- Prompts table individual indexes
DROP INDEX IF EXISTS idx_prompts_updated;
DROP INDEX IF EXISTS idx_prompts_created;
DROP INDEX IF EXISTS idx_prompts_usage;
DROP INDEX IF EXISTS idx_prompts_templates;
DROP INDEX IF EXISTS idx_prompts_favorites;
DROP INDEX IF EXISTS idx_prompts_active;
DROP INDEX IF EXISTS idx_prompts_content_gin;
DROP INDEX IF EXISTS idx_prompts_title_gin;
DROP INDEX IF EXISTS idx_prompts_folder_id;
DROP INDEX IF EXISTS idx_prompts_user_id;

-- Folders table indexes
DROP INDEX IF EXISTS idx_folders_depth;
DROP INDEX IF EXISTS idx_folders_user_parent_sort;
DROP INDEX IF EXISTS idx_folders_active;
DROP INDEX IF EXISTS idx_folders_user_path;
DROP INDEX IF EXISTS idx_folders_path;
DROP INDEX IF EXISTS idx_folders_parent_id;
DROP INDEX IF EXISTS idx_folders_user_id;

-- Users table indexes
DROP INDEX IF EXISTS idx_users_email_verified;
DROP INDEX IF EXISTS idx_users_active;
DROP INDEX IF EXISTS idx_users_username;
DROP INDEX IF EXISTS idx_users_email;

-- ============================================================================
-- DROP TABLES (in reverse order of dependency)
-- ============================================================================

-- Drop dependent tables first
DROP TABLE IF EXISTS audit_logs CASCADE;
DROP TABLE IF EXISTS user_sessions CASCADE;
DROP TABLE IF EXISTS search_index CASCADE;
DROP TABLE IF EXISTS prompt_tags CASCADE;

-- Drop main entity tables
DROP TABLE IF EXISTS tags CASCADE;
DROP TABLE IF EXISTS prompts CASCADE;
DROP TABLE IF EXISTS folders CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- ============================================================================
-- DROP EXTENSIONS (if no longer needed)
-- ============================================================================

-- Note: Be careful dropping extensions as they might be used by other applications
-- DROP EXTENSION IF EXISTS "pg_trgm";
-- DROP EXTENSION IF EXISTS "uuid-ossp";

-- ============================================================================
-- VERIFICATION
-- ============================================================================

-- Verify all tables are dropped
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
AND table_name IN (
    'users', 'folders', 'prompts', 'tags', 'prompt_tags',
    'search_index', 'user_sessions', 'audit_logs'
);

-- Verify all functions are dropped
SELECT routine_name
FROM information_schema.routines
WHERE routine_schema = 'public'
AND routine_name IN (
    'update_updated_at_column', 'update_folder_path',
    'check_folder_circular_reference', 'maintain_search_index',
    'update_tag_usage_count', 'create_audit_log'
);

-- Rollback completed
SELECT 'Initial schema rollback completed successfully' as status,
       'All tables, indexes, triggers, and functions have been removed' as details,
       NOW() as rollback_timestamp;