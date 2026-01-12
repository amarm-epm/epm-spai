-- AI Prompt Management Library - Initial Database Schema (SQLite)
-- Migration: 001_initial_schema.sqlite.sql
-- Created: 2025-09-30
-- Description: Creates the complete initial database schema for SQLite

-- Enable foreign keys
PRAGMA foreign_keys = ON;

-- ============================================================================
-- TABLES
-- ============================================================================

-- Users table: Store user accounts and authentication information
CREATE TABLE users (
    id TEXT PRIMARY KEY, -- UUID as TEXT
    email TEXT UNIQUE NOT NULL,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    first_name TEXT,
    last_name TEXT,
    avatar_url TEXT,
    preferences TEXT DEFAULT '{}', -- JSON as TEXT
    email_verified INTEGER DEFAULT 0, -- BOOLEAN as INTEGER (0/1)
    is_active INTEGER DEFAULT 1,
    last_login_at TEXT, -- TIMESTAMP as TEXT (ISO 8601)
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),

    -- Constraints
    CHECK (email LIKE '%@%.%'),
    CHECK (length(username) >= 3),
    CHECK (length(password_hash) > 0)
);

-- Folders table: Hierarchical folder structure using materialized path pattern
CREATE TABLE folders (
    id TEXT PRIMARY KEY, -- UUID as TEXT
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    parent_id TEXT REFERENCES folders(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    path TEXT NOT NULL, -- Materialized path for efficient tree queries (e.g., '/1/2/3/')
    depth INTEGER NOT NULL DEFAULT 0,
    sort_order INTEGER DEFAULT 0,
    metadata TEXT DEFAULT '{}', -- JSON as TEXT
    is_deleted INTEGER DEFAULT 0, -- BOOLEAN as INTEGER
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),

    -- Constraints
    CHECK (depth >= 0 AND depth <= 20),
    CHECK (length(trim(name)) > 0),
    CHECK (length(name) <= 255),
    CHECK (id != parent_id),
    CHECK (path LIKE '/%/%'),
    CHECK (sort_order >= 0)
);

-- Prompts table: Core entity storing prompt content and metadata
CREATE TABLE prompts (
    id TEXT PRIMARY KEY, -- UUID as TEXT
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    folder_id TEXT REFERENCES folders(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    description TEXT,
    variables TEXT DEFAULT '[]', -- JSON array as TEXT
    metadata TEXT DEFAULT '{}', -- JSON as TEXT

    -- Usage tracking
    usage_count INTEGER DEFAULT 0,
    last_used_at TEXT, -- TIMESTAMP as TEXT

    -- File-like properties (computed in application or via trigger)
    file_size INTEGER DEFAULT 0,

    -- Status tracking
    is_favorite INTEGER DEFAULT 0, -- BOOLEAN as INTEGER
    is_template INTEGER DEFAULT 0,
    is_deleted INTEGER DEFAULT 0,

    -- Timestamps
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),

    -- Constraints
    CHECK (length(trim(title)) > 0),
    CHECK (length(title) <= 500),
    CHECK (length(trim(content)) > 0),
    CHECK (length(content) <= 1048576), -- 1MB limit
    CHECK (usage_count >= 0)
);

-- Tags table: Tag definitions with color coding and metadata
CREATE TABLE tags (
    id TEXT PRIMARY KEY, -- UUID as TEXT
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    color TEXT DEFAULT '#6B7280', -- Hex color code
    description TEXT,
    usage_count INTEGER DEFAULT 0,
    metadata TEXT DEFAULT '{}', -- JSON as TEXT
    is_deleted INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),

    -- Constraints
    CHECK (length(trim(name)) > 0),
    CHECK (length(name) <= 100),
    CHECK (color LIKE '#______'),
    CHECK (usage_count >= 0),
    UNIQUE (user_id, name)
);

-- Prompt Tags Association table: Many-to-many relationship between prompts and tags
CREATE TABLE prompt_tags (
    id TEXT PRIMARY KEY, -- UUID as TEXT
    prompt_id TEXT NOT NULL REFERENCES prompts(id) ON DELETE CASCADE,
    tag_id TEXT NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
    created_at TEXT DEFAULT (datetime('now')),
    created_by TEXT NOT NULL REFERENCES users(id),

    -- Ensure unique associations
    UNIQUE (prompt_id, tag_id)
);

-- Search Index table: Preprocessed search data for efficient full-text search
-- Note: SQLite doesn't support tsvector, so we use FTS5 virtual table for full-text search
CREATE TABLE search_index (
    id TEXT PRIMARY KEY, -- UUID as TEXT
    prompt_id TEXT NOT NULL REFERENCES prompts(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,

    -- Search content (plain text for FTS5)
    searchable_content TEXT NOT NULL, -- Combined title + content + tags
    prompt_metadata TEXT NOT NULL, -- JSON as TEXT

    -- Ranking factors
    base_rank REAL DEFAULT 1.0,
    usage_rank REAL DEFAULT 1.0,
    freshness_rank REAL DEFAULT 1.0,

    updated_at TEXT DEFAULT (datetime('now')),

    UNIQUE (prompt_id),
    CHECK (base_rank > 0 AND usage_rank > 0 AND freshness_rank > 0)
);

-- FTS5 virtual table for full-text search
CREATE VIRTUAL TABLE search_index_fts USING fts5(
    searchable_content,
    prompt_id UNINDEXED,
    user_id UNINDEXED,
    content='search_index',
    content_rowid='rowid'
);

-- User Sessions table: Session management for authentication
CREATE TABLE user_sessions (
    id TEXT PRIMARY KEY, -- UUID as TEXT
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    session_token TEXT UNIQUE NOT NULL,
    refresh_token TEXT UNIQUE,
    expires_at TEXT NOT NULL, -- TIMESTAMP as TEXT
    created_at TEXT DEFAULT (datetime('now')),
    last_accessed_at TEXT DEFAULT (datetime('now')),
    ip_address TEXT, -- INET as TEXT
    user_agent TEXT,
    is_active INTEGER DEFAULT 1,

    -- Constraints
    CHECK (datetime(expires_at) > datetime(created_at)),
    CHECK (length(session_token) > 0)
);

-- Audit Log table: Comprehensive audit trail for all important operations
CREATE TABLE audit_logs (
    id TEXT PRIMARY KEY, -- UUID as TEXT
    user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
    entity_type TEXT NOT NULL, -- 'prompt', 'folder', 'tag', etc.
    entity_id TEXT NOT NULL,
    action TEXT NOT NULL, -- 'create', 'update', 'delete', 'view'
    old_values TEXT, -- JSON as TEXT
    new_values TEXT, -- JSON as TEXT
    metadata TEXT DEFAULT '{}', -- JSON as TEXT
    ip_address TEXT, -- INET as TEXT
    user_agent TEXT,
    created_at TEXT DEFAULT (datetime('now')),

    -- Constraints
    CHECK (entity_type IN ('user', 'folder', 'prompt', 'tag', 'session')),
    CHECK (action IN ('create', 'update', 'delete', 'view', 'restore', 'move', 'login', 'logout'))
);

-- ============================================================================
-- INDEXES
-- ============================================================================

-- Users table indexes
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_active ON users(is_active) WHERE is_active = 1;
CREATE INDEX idx_users_email_verified ON users(email_verified) WHERE email_verified = 1;

-- Folders table indexes
CREATE INDEX idx_folders_user_id ON folders(user_id);
CREATE INDEX idx_folders_parent_id ON folders(parent_id);
CREATE INDEX idx_folders_path ON folders(path);
CREATE INDEX idx_folders_user_path ON folders(user_id, path);
CREATE INDEX idx_folders_active ON folders(user_id) WHERE is_deleted = 0;
CREATE INDEX idx_folders_user_parent_sort ON folders(user_id, parent_id, sort_order) WHERE is_deleted = 0;
CREATE INDEX idx_folders_depth ON folders(user_id, depth);

-- Prompts table indexes
CREATE INDEX idx_prompts_user_id ON prompts(user_id);
CREATE INDEX idx_prompts_folder_id ON prompts(folder_id);
CREATE INDEX idx_prompts_title ON prompts(title);
CREATE INDEX idx_prompts_active ON prompts(user_id) WHERE is_deleted = 0;
CREATE INDEX idx_prompts_favorites ON prompts(user_id) WHERE is_favorite = 1;
CREATE INDEX idx_prompts_templates ON prompts(user_id) WHERE is_template = 1;
CREATE INDEX idx_prompts_usage ON prompts(user_id, usage_count DESC, last_used_at DESC);
CREATE INDEX idx_prompts_created ON prompts(user_id, created_at DESC);
CREATE INDEX idx_prompts_updated ON prompts(user_id, updated_at DESC);
CREATE INDEX idx_prompts_user_folder_active ON prompts(user_id, folder_id) WHERE is_deleted = 0;
CREATE INDEX idx_prompts_recent_activity ON prompts(user_id, updated_at DESC) WHERE is_deleted = 0;

-- Tags table indexes
CREATE INDEX idx_tags_user_id ON tags(user_id);
CREATE INDEX idx_tags_name ON tags(user_id, name);
CREATE INDEX idx_tags_active ON tags(user_id) WHERE is_deleted = 0;
CREATE INDEX idx_tags_usage ON tags(user_id, usage_count DESC);

-- Prompt tags association indexes
CREATE INDEX idx_prompt_tags_prompt_id ON prompt_tags(prompt_id);
CREATE INDEX idx_prompt_tags_tag_id ON prompt_tags(tag_id);
CREATE INDEX idx_prompt_tags_compound ON prompt_tags(tag_id, prompt_id);

-- Search index table indexes
CREATE INDEX idx_search_index_user_id ON search_index(user_id);
CREATE INDEX idx_search_index_combined_rank ON search_index(user_id, (base_rank * usage_rank * freshness_rank) DESC);

-- Session management indexes
CREATE INDEX idx_user_sessions_user_id ON user_sessions(user_id);
CREATE INDEX idx_user_sessions_token ON user_sessions(session_token);
CREATE INDEX idx_user_sessions_refresh_token ON user_sessions(refresh_token);
CREATE INDEX idx_user_sessions_expires ON user_sessions(expires_at);
CREATE INDEX idx_user_sessions_active ON user_sessions(user_id) WHERE is_active = 1;

-- Audit log indexes
CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX idx_audit_logs_created ON audit_logs(created_at DESC);
CREATE INDEX idx_audit_logs_user_created ON audit_logs(user_id, created_at DESC);
CREATE INDEX idx_audit_logs_action ON audit_logs(action, created_at DESC);

-- ============================================================================
-- TRIGGERS
-- ============================================================================

-- Trigger to update updated_at timestamp
CREATE TRIGGER trigger_users_updated_at
    AFTER UPDATE ON users
    FOR EACH ROW
    WHEN NEW.updated_at = OLD.updated_at
BEGIN
    UPDATE users SET updated_at = datetime('now') WHERE id = NEW.id;
END;

CREATE TRIGGER trigger_folders_updated_at
    AFTER UPDATE ON folders
    FOR EACH ROW
    WHEN NEW.updated_at = OLD.updated_at
BEGIN
    UPDATE folders SET updated_at = datetime('now') WHERE id = NEW.id;
END;

CREATE TRIGGER trigger_prompts_updated_at
    AFTER UPDATE ON prompts
    FOR EACH ROW
    WHEN NEW.updated_at = OLD.updated_at
BEGIN
    UPDATE prompts SET updated_at = datetime('now') WHERE id = NEW.id;
END;

CREATE TRIGGER trigger_tags_updated_at
    AFTER UPDATE ON tags
    FOR EACH ROW
    WHEN NEW.updated_at = OLD.updated_at
BEGIN
    UPDATE tags SET updated_at = datetime('now') WHERE id = NEW.id;
END;

-- Trigger to update file_size when content changes
CREATE TRIGGER trigger_prompts_file_size
    AFTER INSERT OR UPDATE OF content ON prompts
    FOR EACH ROW
BEGIN
    UPDATE prompts SET file_size = length(NEW.content) WHERE id = NEW.id;
END;

-- Trigger to maintain folder path materialization
-- Note: This is simplified - path calculation should be done in application code
-- This trigger just ensures path is set if not provided
CREATE TRIGGER trigger_update_folder_path
    BEFORE INSERT ON folders
    FOR EACH ROW
    WHEN NEW.path = '' OR NEW.path IS NULL
BEGIN
    -- Path will be calculated in application code
    -- This is a placeholder to ensure path is not empty
    SELECT CASE
        WHEN NEW.path IS NULL OR NEW.path = '' THEN '/' || NEW.id || '/'
        ELSE NEW.path
    END;
END;

-- Trigger to update tag usage counts
CREATE TRIGGER trigger_update_tag_usage_count_insert
    AFTER INSERT ON prompt_tags
    FOR EACH ROW
BEGIN
    UPDATE tags SET usage_count = usage_count + 1 WHERE id = NEW.tag_id;
END;

CREATE TRIGGER trigger_update_tag_usage_count_delete
    AFTER DELETE ON prompt_tags
    FOR EACH ROW
BEGIN
    UPDATE tags SET usage_count = MAX(usage_count - 1, 0) WHERE id = OLD.tag_id;
END;

-- Trigger to maintain search index (simplified version)
-- Full implementation should be done in application code
CREATE TRIGGER trigger_maintain_search_index_insert
    AFTER INSERT ON prompts
    FOR EACH ROW
BEGIN
    INSERT OR REPLACE INTO search_index (
        id,
        prompt_id,
        user_id,
        searchable_content,
        prompt_metadata,
        base_rank,
        usage_rank,
        freshness_rank
    )
    VALUES (
        lower(hex(randomblob(16))),
        NEW.id,
        NEW.user_id,
        NEW.title || ' ' || NEW.content || ' ' || COALESCE(NEW.description, ''),
        json_object(
            'title', NEW.title,
            'description', NEW.description,
            'folder_id', NEW.folder_id,
            'is_favorite', NEW.is_favorite,
            'is_template', NEW.is_template,
            'usage_count', NEW.usage_count,
            'last_used_at', NEW.last_used_at
        ),
        CASE WHEN NEW.is_favorite = 1 THEN 1.5 ELSE 1.0 END,
        CASE
            WHEN NEW.usage_count = 0 THEN 1.0
            WHEN NEW.usage_count < 10 THEN 1.1
            WHEN NEW.usage_count < 50 THEN 1.3
            ELSE 1.5
        END,
        1.0 -- Freshness rank calculated in application
    );
    
    -- Update FTS5 index
    INSERT INTO search_index_fts(rowid, searchable_content, prompt_id, user_id)
    VALUES (
        (SELECT rowid FROM search_index WHERE prompt_id = NEW.id),
        NEW.title || ' ' || NEW.content || ' ' || COALESCE(NEW.description, ''),
        NEW.id,
        NEW.user_id
    );
END;

CREATE TRIGGER trigger_maintain_search_index_update
    AFTER UPDATE ON prompts
    FOR EACH ROW
BEGIN
    UPDATE search_index SET
        searchable_content = NEW.title || ' ' || NEW.content || ' ' || COALESCE(NEW.description, ''),
        prompt_metadata = json_object(
            'title', NEW.title,
            'description', NEW.description,
            'folder_id', NEW.folder_id,
            'is_favorite', NEW.is_favorite,
            'is_template', NEW.is_template,
            'usage_count', NEW.usage_count,
            'last_used_at', NEW.last_used_at
        ),
        base_rank = CASE WHEN NEW.is_favorite = 1 THEN 1.5 ELSE 1.0 END,
        usage_rank = CASE
            WHEN NEW.usage_count = 0 THEN 1.0
            WHEN NEW.usage_count < 10 THEN 1.1
            WHEN NEW.usage_count < 50 THEN 1.3
            ELSE 1.5
        END,
        updated_at = datetime('now')
    WHERE prompt_id = NEW.id;
    
    -- Update FTS5 index (using INSERT OR REPLACE for virtual table)
    DELETE FROM search_index_fts WHERE prompt_id = NEW.id;
    INSERT INTO search_index_fts(rowid, searchable_content, prompt_id, user_id)
    VALUES (
        (SELECT rowid FROM search_index WHERE prompt_id = NEW.id),
        NEW.title || ' ' || NEW.content || ' ' || COALESCE(NEW.description, ''),
        NEW.id,
        NEW.user_id
    );
END;

CREATE TRIGGER trigger_maintain_search_index_delete
    AFTER DELETE ON prompts
    FOR EACH ROW
BEGIN
    DELETE FROM search_index WHERE prompt_id = OLD.id;
    DELETE FROM search_index_fts WHERE prompt_id = OLD.id;
END;

-- Migration completed successfully
SELECT 'Initial schema migration completed successfully' as status;
