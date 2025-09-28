-- AI Prompt Management Library - Initial Database Schema
-- Migration: 001_initial_schema.sql
-- Created: 2025-09-28
-- Description: Creates the complete initial database schema with all tables, indexes, and constraints

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- ============================================================================
-- TABLES
-- ============================================================================

-- Users table: Store user accounts and authentication information
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    avatar_url TEXT,
    preferences JSONB DEFAULT '{}',
    email_verified BOOLEAN DEFAULT FALSE,
    is_active BOOLEAN DEFAULT TRUE,
    last_login_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

    -- Constraints
    CONSTRAINT users_email_format CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'),
    CONSTRAINT users_username_format CHECK (username ~* '^[a-zA-Z0-9_-]+$'),
    CONSTRAINT users_username_length CHECK (length(username) >= 3),
    CONSTRAINT users_password_hash_not_empty CHECK (length(password_hash) > 0)
);

-- Folders table: Hierarchical folder structure using materialized path pattern
CREATE TABLE folders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    parent_id UUID REFERENCES folders(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    path TEXT NOT NULL, -- Materialized path for efficient tree queries (e.g., '/1/2/3/')
    depth INTEGER NOT NULL DEFAULT 0,
    sort_order INTEGER DEFAULT 0,
    metadata JSONB DEFAULT '{}',
    is_deleted BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

    -- Constraints
    CONSTRAINT folders_depth_check CHECK (depth >= 0 AND depth <= 20),
    CONSTRAINT folders_name_not_empty CHECK (length(trim(name)) > 0),
    CONSTRAINT folders_name_length CHECK (length(name) <= 255),
    CONSTRAINT folders_no_self_reference CHECK (id != parent_id),
    CONSTRAINT folders_path_format CHECK (path ~ '^/.*/$'),
    CONSTRAINT folders_sort_order_positive CHECK (sort_order >= 0)
);

-- Prompts table: Core entity storing prompt content and metadata
CREATE TABLE prompts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    folder_id UUID REFERENCES folders(id) ON DELETE SET NULL,
    title VARCHAR(500) NOT NULL,
    content TEXT NOT NULL,
    description TEXT,
    variables JSONB DEFAULT '[]', -- Array of variable definitions
    metadata JSONB DEFAULT '{}', -- Flexible metadata storage

    -- Usage tracking
    usage_count INTEGER DEFAULT 0,
    last_used_at TIMESTAMP WITH TIME ZONE,

    -- File-like properties
    file_size INTEGER GENERATED ALWAYS AS (length(content)) STORED,

    -- Status tracking
    is_favorite BOOLEAN DEFAULT FALSE,
    is_template BOOLEAN DEFAULT FALSE,
    is_deleted BOOLEAN DEFAULT FALSE,

    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

    -- Constraints
    CONSTRAINT prompts_title_not_empty CHECK (length(trim(title)) > 0),
    CONSTRAINT prompts_title_length CHECK (length(title) <= 500),
    CONSTRAINT prompts_content_not_empty CHECK (length(trim(content)) > 0),
    CONSTRAINT prompts_content_max_size CHECK (length(content) <= 1048576), -- 1MB limit
    CONSTRAINT prompts_usage_count_positive CHECK (usage_count >= 0)
);

-- Tags table: Tag definitions with color coding and metadata
CREATE TABLE tags (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    color VARCHAR(7) DEFAULT '#6B7280', -- Hex color code
    description TEXT,
    usage_count INTEGER DEFAULT 0,
    metadata JSONB DEFAULT '{}',
    is_deleted BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

    -- Constraints
    CONSTRAINT tags_name_not_empty CHECK (length(trim(name)) > 0),
    CONSTRAINT tags_name_length CHECK (length(name) <= 100),
    CONSTRAINT tags_name_format CHECK (name ~ '^[a-zA-Z0-9_-]+$'),
    CONSTRAINT tags_color_hex_format CHECK (color ~ '^#[0-9A-Fa-f]{6}$'),
    CONSTRAINT tags_usage_count_positive CHECK (usage_count >= 0),
    CONSTRAINT tags_unique_per_user UNIQUE (user_id, name)
);

-- Prompt Tags Association table: Many-to-many relationship between prompts and tags
CREATE TABLE prompt_tags (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    prompt_id UUID NOT NULL REFERENCES prompts(id) ON DELETE CASCADE,
    tag_id UUID NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_by UUID NOT NULL REFERENCES users(id),

    -- Ensure unique associations
    CONSTRAINT prompt_tags_unique UNIQUE (prompt_id, tag_id)
);

-- Search Index table: Preprocessed search data for efficient full-text search
CREATE TABLE search_index (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    prompt_id UUID NOT NULL REFERENCES prompts(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

    -- Search content
    searchable_content TEXT NOT NULL, -- Combined title + content + tags
    content_vector tsvector GENERATED ALWAYS AS (
        to_tsvector('english', searchable_content)
    ) STORED,

    -- Search metadata
    title_vector tsvector GENERATED ALWAYS AS (
        to_tsvector('english', coalesce((prompt_metadata->>'title')::text, ''))
    ) STORED,

    prompt_metadata JSONB NOT NULL, -- Denormalized prompt data for search

    -- Ranking factors
    base_rank REAL DEFAULT 1.0,
    usage_rank REAL DEFAULT 1.0,
    freshness_rank REAL DEFAULT 1.0,

    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT search_index_unique_prompt UNIQUE (prompt_id),
    CONSTRAINT search_index_ranks_positive CHECK (
        base_rank > 0 AND usage_rank > 0 AND freshness_rank > 0
    )
);

-- User Sessions table: Session management for authentication
CREATE TABLE user_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    session_token VARCHAR(255) UNIQUE NOT NULL,
    refresh_token VARCHAR(255) UNIQUE,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    last_accessed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    ip_address INET,
    user_agent TEXT,
    is_active BOOLEAN DEFAULT TRUE,

    -- Constraints
    CONSTRAINT user_sessions_expires_future CHECK (expires_at > created_at),
    CONSTRAINT user_sessions_token_not_empty CHECK (length(session_token) > 0)
);

-- Audit Log table: Comprehensive audit trail for all important operations
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    entity_type VARCHAR(50) NOT NULL, -- 'prompt', 'folder', 'tag', etc.
    entity_id UUID NOT NULL,
    action VARCHAR(50) NOT NULL, -- 'create', 'update', 'delete', 'view'
    old_values JSONB,
    new_values JSONB,
    metadata JSONB DEFAULT '{}',
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

    -- Constraints
    CONSTRAINT audit_logs_entity_type_valid CHECK (
        entity_type IN ('user', 'folder', 'prompt', 'tag', 'session')
    ),
    CONSTRAINT audit_logs_action_valid CHECK (
        action IN ('create', 'update', 'delete', 'view', 'restore', 'move', 'login', 'logout')
    )
);

-- ============================================================================
-- INDEXES
-- ============================================================================

-- Users table indexes
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_active ON users(is_active) WHERE is_active = TRUE;
CREATE INDEX idx_users_email_verified ON users(email_verified) WHERE email_verified = TRUE;

-- Folders table indexes
CREATE INDEX idx_folders_user_id ON folders(user_id);
CREATE INDEX idx_folders_parent_id ON folders(parent_id);
CREATE INDEX idx_folders_path ON folders USING GIST(path gist_trgm_ops);
CREATE INDEX idx_folders_user_path ON folders(user_id, path);
CREATE INDEX idx_folders_active ON folders(user_id) WHERE is_deleted = FALSE;
CREATE INDEX idx_folders_user_parent_sort ON folders(user_id, parent_id, sort_order) WHERE is_deleted = FALSE;
CREATE INDEX idx_folders_depth ON folders(user_id, depth);

-- Prompts table indexes
CREATE INDEX idx_prompts_user_id ON prompts(user_id);
CREATE INDEX idx_prompts_folder_id ON prompts(folder_id);
CREATE INDEX idx_prompts_title_gin ON prompts USING GIN(to_tsvector('english', title));
CREATE INDEX idx_prompts_content_gin ON prompts USING GIN(to_tsvector('english', content));
CREATE INDEX idx_prompts_active ON prompts(user_id) WHERE is_deleted = FALSE;
CREATE INDEX idx_prompts_favorites ON prompts(user_id) WHERE is_favorite = TRUE;
CREATE INDEX idx_prompts_templates ON prompts(user_id) WHERE is_template = TRUE;
CREATE INDEX idx_prompts_usage ON prompts(user_id, usage_count DESC, last_used_at DESC);
CREATE INDEX idx_prompts_created ON prompts(user_id, created_at DESC);
CREATE INDEX idx_prompts_updated ON prompts(user_id, updated_at DESC);
CREATE INDEX idx_prompts_user_folder_active ON prompts(user_id, folder_id) WHERE is_deleted = FALSE;
CREATE INDEX idx_prompts_recent_activity ON prompts(user_id, updated_at DESC) WHERE is_deleted = FALSE;

-- JSONB indexes for metadata queries
CREATE INDEX idx_prompts_metadata_gin ON prompts USING GIN(metadata);
CREATE INDEX idx_prompts_variables_gin ON prompts USING GIN(variables);

-- Tags table indexes
CREATE INDEX idx_tags_user_id ON tags(user_id);
CREATE INDEX idx_tags_name ON tags(user_id, name);
CREATE INDEX idx_tags_active ON tags(user_id) WHERE is_deleted = FALSE;
CREATE INDEX idx_tags_usage ON tags(user_id, usage_count DESC);

-- Prompt tags association indexes
CREATE INDEX idx_prompt_tags_prompt_id ON prompt_tags(prompt_id);
CREATE INDEX idx_prompt_tags_tag_id ON prompt_tags(tag_id);
CREATE INDEX idx_prompt_tags_compound ON prompt_tags(tag_id, prompt_id);

-- Search index table indexes
CREATE INDEX idx_search_index_user_id ON search_index(user_id);
CREATE INDEX idx_search_index_content_vector_gin ON search_index USING GIN(content_vector);
CREATE INDEX idx_search_index_title_vector_gin ON search_index USING GIN(title_vector);
CREATE INDEX idx_search_index_combined_rank ON search_index(user_id, (base_rank * usage_rank * freshness_rank) DESC);
CREATE INDEX idx_search_index_prompt_metadata_gin ON search_index USING GIN(prompt_metadata);

-- Session management indexes
CREATE INDEX idx_user_sessions_user_id ON user_sessions(user_id);
CREATE INDEX idx_user_sessions_token ON user_sessions(session_token);
CREATE INDEX idx_user_sessions_refresh_token ON user_sessions(refresh_token);
CREATE INDEX idx_user_sessions_expires ON user_sessions(expires_at);
CREATE INDEX idx_user_sessions_active ON user_sessions(user_id) WHERE is_active = TRUE;

-- Audit log indexes
CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX idx_audit_logs_created ON audit_logs(created_at DESC);
CREATE INDEX idx_audit_logs_user_created ON audit_logs(user_id, created_at DESC);
CREATE INDEX idx_audit_logs_action ON audit_logs(action, created_at DESC);

-- ============================================================================
-- FUNCTIONS AND TRIGGERS
-- ============================================================================

-- Generic function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply timestamp triggers to all relevant tables
CREATE TRIGGER trigger_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trigger_folders_updated_at
    BEFORE UPDATE ON folders
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trigger_prompts_updated_at
    BEFORE UPDATE ON prompts
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trigger_tags_updated_at
    BEFORE UPDATE ON tags
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Function to maintain folder path materialization
CREATE OR REPLACE FUNCTION update_folder_path()
RETURNS TRIGGER AS $$
DECLARE
    parent_path TEXT := '/';
BEGIN
    -- Get parent path if parent exists
    IF NEW.parent_id IS NOT NULL THEN
        SELECT path INTO parent_path
        FROM folders
        WHERE id = NEW.parent_id;

        IF parent_path IS NULL THEN
            RAISE EXCEPTION 'Parent folder not found';
        END IF;

        -- Calculate depth
        NEW.depth = (SELECT depth + 1 FROM folders WHERE id = NEW.parent_id);
    ELSE
        NEW.depth = 0;
    END IF;

    -- Build materialized path
    NEW.path = parent_path || NEW.id::text || '/';

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_folder_path
    BEFORE INSERT OR UPDATE ON folders
    FOR EACH ROW
    EXECUTE FUNCTION update_folder_path();

-- Function to prevent circular references in folder hierarchy
CREATE OR REPLACE FUNCTION check_folder_circular_reference()
RETURNS TRIGGER AS $$
DECLARE
    ancestor_path TEXT;
BEGIN
    -- Check if the new parent would create a circular reference
    IF NEW.parent_id IS NOT NULL THEN
        WITH RECURSIVE folder_ancestors AS (
            -- Base case: start with the proposed parent
            SELECT id, parent_id, path, 1 as level
            FROM folders
            WHERE id = NEW.parent_id

            UNION ALL

            -- Recursive case: find all ancestors
            SELECT f.id, f.parent_id, f.path, fa.level + 1
            FROM folders f
            INNER JOIN folder_ancestors fa ON f.id = fa.parent_id
            WHERE fa.level < 20  -- Prevent infinite loops
        )
        SELECT path INTO ancestor_path
        FROM folder_ancestors
        WHERE id = NEW.id;

        IF ancestor_path IS NOT NULL THEN
            RAISE EXCEPTION 'Circular reference detected in folder hierarchy';
        END IF;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_check_folder_circular_reference
    BEFORE INSERT OR UPDATE ON folders
    FOR EACH ROW
    EXECUTE FUNCTION check_folder_circular_reference();

-- Function to maintain search index
CREATE OR REPLACE FUNCTION maintain_search_index()
RETURNS TRIGGER AS $$
DECLARE
    tags_text TEXT := '';
    folder_path TEXT := '';
BEGIN
    -- Get associated tags
    SELECT string_agg(t.name, ' ')
    INTO tags_text
    FROM tags t
    INNER JOIN prompt_tags pt ON t.id = pt.tag_id
    WHERE pt.prompt_id = COALESCE(NEW.id, OLD.id);

    -- Get folder path
    SELECT COALESCE(name, '')
    INTO folder_path
    FROM folders
    WHERE id = COALESCE(NEW.folder_id, OLD.folder_id);

    IF TG_OP = 'DELETE' THEN
        DELETE FROM search_index WHERE prompt_id = OLD.id;
        RETURN OLD;
    ELSE
        INSERT INTO search_index (
            prompt_id,
            user_id,
            searchable_content,
            prompt_metadata,
            base_rank,
            usage_rank,
            freshness_rank
        )
        VALUES (
            NEW.id,
            NEW.user_id,
            NEW.title || ' ' || NEW.content || ' ' || COALESCE(NEW.description, '') || ' ' || COALESCE(tags_text, '') || ' ' || folder_path,
            jsonb_build_object(
                'title', NEW.title,
                'description', NEW.description,
                'folder_id', NEW.folder_id,
                'is_favorite', NEW.is_favorite,
                'is_template', NEW.is_template,
                'usage_count', NEW.usage_count,
                'last_used_at', NEW.last_used_at
            ),
            CASE WHEN NEW.is_favorite THEN 1.5 ELSE 1.0 END,
            CASE
                WHEN NEW.usage_count = 0 THEN 1.0
                WHEN NEW.usage_count < 10 THEN 1.1
                WHEN NEW.usage_count < 50 THEN 1.3
                ELSE 1.5
            END,
            CASE
                WHEN NEW.updated_at > CURRENT_TIMESTAMP - INTERVAL '7 days' THEN 1.2
                WHEN NEW.updated_at > CURRENT_TIMESTAMP - INTERVAL '30 days' THEN 1.1
                ELSE 1.0
            END
        )
        ON CONFLICT (prompt_id) DO UPDATE SET
            searchable_content = EXCLUDED.searchable_content,
            prompt_metadata = EXCLUDED.prompt_metadata,
            base_rank = EXCLUDED.base_rank,
            usage_rank = EXCLUDED.usage_rank,
            freshness_rank = EXCLUDED.freshness_rank,
            updated_at = CURRENT_TIMESTAMP;

        RETURN NEW;
    END IF;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_maintain_search_index
    AFTER INSERT OR UPDATE OR DELETE ON prompts
    FOR EACH ROW
    EXECUTE FUNCTION maintain_search_index();

-- Function to update tag usage counts
CREATE OR REPLACE FUNCTION update_tag_usage_count()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE tags SET usage_count = usage_count + 1 WHERE id = NEW.tag_id;
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE tags SET usage_count = GREATEST(usage_count - 1, 0) WHERE id = OLD.tag_id;
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_tag_usage_count
    AFTER INSERT OR DELETE ON prompt_tags
    FOR EACH ROW
    EXECUTE FUNCTION update_tag_usage_count();

-- Function to create audit log entries
CREATE OR REPLACE FUNCTION create_audit_log()
RETURNS TRIGGER AS $$
DECLARE
    entity_type_name TEXT;
BEGIN
    -- Determine entity type from table name
    entity_type_name = TG_TABLE_NAME;

    -- Remove 's' suffix for singular form
    IF entity_type_name LIKE '%s' THEN
        entity_type_name = left(entity_type_name, -1);
    END IF;

    IF TG_OP = 'INSERT' THEN
        INSERT INTO audit_logs (user_id, entity_type, entity_id, action, new_values, metadata)
        VALUES (
            NEW.user_id,
            entity_type_name,
            NEW.id,
            'create',
            to_jsonb(NEW),
            jsonb_build_object('ip_address', inet_client_addr())
        );
        RETURN NEW;
    ELSIF TG_OP = 'UPDATE' THEN
        INSERT INTO audit_logs (user_id, entity_type, entity_id, action, old_values, new_values, metadata)
        VALUES (
            NEW.user_id,
            entity_type_name,
            NEW.id,
            'update',
            to_jsonb(OLD),
            to_jsonb(NEW),
            jsonb_build_object('ip_address', inet_client_addr())
        );
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        INSERT INTO audit_logs (user_id, entity_type, entity_id, action, old_values, metadata)
        VALUES (
            OLD.user_id,
            entity_type_name,
            OLD.id,
            'delete',
            to_jsonb(OLD),
            jsonb_build_object('ip_address', inet_client_addr())
        );
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Apply audit logging to relevant tables
CREATE TRIGGER trigger_audit_users
    AFTER INSERT OR UPDATE OR DELETE ON users
    FOR EACH ROW
    EXECUTE FUNCTION create_audit_log();

CREATE TRIGGER trigger_audit_folders
    AFTER INSERT OR UPDATE OR DELETE ON folders
    FOR EACH ROW
    EXECUTE FUNCTION create_audit_log();

CREATE TRIGGER trigger_audit_prompts
    AFTER INSERT OR UPDATE OR DELETE ON prompts
    FOR EACH ROW
    EXECUTE FUNCTION create_audit_log();

CREATE TRIGGER trigger_audit_tags
    AFTER INSERT OR UPDATE OR DELETE ON tags
    FOR EACH ROW
    EXECUTE FUNCTION create_audit_log();

-- ============================================================================
-- COMMENTS
-- ============================================================================

COMMENT ON TABLE users IS 'User accounts and authentication information';
COMMENT ON TABLE folders IS 'Hierarchical folder structure for organizing prompts';
COMMENT ON TABLE prompts IS 'Core prompt content and metadata storage';
COMMENT ON TABLE tags IS 'Tag definitions for categorizing prompts';
COMMENT ON TABLE prompt_tags IS 'Many-to-many relationship between prompts and tags';
COMMENT ON TABLE search_index IS 'Preprocessed search data for efficient full-text search';
COMMENT ON TABLE user_sessions IS 'User authentication sessions';
COMMENT ON TABLE audit_logs IS 'Audit trail for all database operations';

COMMENT ON COLUMN folders.path IS 'Materialized path for efficient tree traversal (e.g., /root/child/grandchild/)';
COMMENT ON COLUMN prompts.variables IS 'JSON array of variable definitions for prompt templates';
COMMENT ON COLUMN prompts.file_size IS 'Computed file size based on content length';
COMMENT ON COLUMN search_index.content_vector IS 'Full-text search vector for content';
COMMENT ON COLUMN search_index.title_vector IS 'Full-text search vector for titles';

-- Migration completed successfully
SELECT 'Initial schema migration completed successfully' as status;