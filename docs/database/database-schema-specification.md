# Database Schema Specification - AI Prompt Management Library

**Version:** 1.0
**Date:** 2025-09-28
**Status:** Draft

## Table of Contents
1. [Overview](#overview)
2. [Design Principles](#design-principles)
3. [Entity Relationship Model](#entity-relationship-model)
4. [Table Definitions](#table-definitions)
5. [Indexing Strategy](#indexing-strategy)
6. [Constraints and Validation](#constraints-and-validation)
7. [Sample Data Examples](#sample-data-examples)
8. [Migration Strategy](#migration-strategy)
9. [Performance Considerations](#performance-considerations)
10. [Future Scalability](#future-scalability)

## Overview

This document defines the complete database schema for the AI Prompt Management Library using PostgreSQL. The schema supports hierarchical folder organization, flexible tagging, full-text search capabilities, and user management with audit trails.

### Core Requirements Supported
- **Hierarchical Folder Structure**: Unlimited nesting with efficient tree queries using CTEs
- **Prompt Management**: Full metadata support with JSONB for flexible properties
- **Tagging System**: Many-to-many relationships for cross-folder categorization
- **Full-Text Search**: PostgreSQL's built-in search with GIN indexes
- **User Management**: Authentication and authorization foundation
- **Audit Trails**: Comprehensive tracking of changes and timestamps

## Design Principles

### 1. Data Integrity
- Use foreign key constraints to maintain referential integrity
- Implement check constraints for business rules
- Use NOT NULL constraints for required fields
- Implement unique constraints where appropriate

### 2. Performance Optimization
- Strategic indexing for common query patterns
- Full-text search indexes for content search
- Efficient hierarchical queries using materialized paths
- JSONB indexes for metadata queries

### 3. Scalability
- Design for large datasets (10,000+ prompts per user)
- Support concurrent access patterns
- Prepare for future multi-tenancy requirements
- Consider read-heavy workload optimization

### 4. Flexibility
- JSONB fields for extensible metadata
- Soft delete patterns for data recovery
- Version-friendly schema design
- Support for future feature additions

## Entity Relationship Model

```
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│    Users    │    │   Folders   │    │   Prompts   │
│             │◄──►│             │◄──►│             │
│ • id        │    │ • id        │    │ • id        │
│ • email     │    │ • name      │    │ • title     │
│ • username  │    │ • parent_id │    │ • content   │
│ • ...       │    │ • user_id   │    │ • folder_id │
└─────────────┘    │ • path      │    │ • user_id   │
                   └─────────────┘    │ • metadata  │
                                      └─────────────┘
                                             │
                                             │ M:N
                                             ▼
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│    Tags     │◄──►│PromptTags   │    │SearchIndex  │
│             │    │             │    │             │
│ • id        │    │ • prompt_id │    │ • prompt_id │
│ • name      │    │ • tag_id    │    │ • content   │
│ • color     │    │ • created_at│    │ • vector    │
│ • user_id   │    └─────────────┘    │ • rank      │
└─────────────┘                       └─────────────┘
```

## Table Definitions

### Users Table
Stores user accounts and authentication information.

```sql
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
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
```

### Folders Table
Hierarchical folder structure using materialized path pattern for efficient queries.

```sql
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
    CONSTRAINT folders_no_self_reference CHECK (id != parent_id)
);
```

### Prompts Table
Core entity storing prompt content and metadata.

```sql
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
    CONSTRAINT prompts_content_not_empty CHECK (length(trim(content)) > 0),
    CONSTRAINT prompts_usage_count_positive CHECK (usage_count >= 0)
);
```

### Tags Table
Tag definitions with color coding and metadata.

```sql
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
    CONSTRAINT tags_color_hex_format CHECK (color ~ '^#[0-9A-Fa-f]{6}$'),
    CONSTRAINT tags_usage_count_positive CHECK (usage_count >= 0),
    CONSTRAINT tags_unique_per_user UNIQUE (user_id, name)
);
```

### Prompt Tags Association Table
Many-to-many relationship between prompts and tags.

```sql
CREATE TABLE prompt_tags (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    prompt_id UUID NOT NULL REFERENCES prompts(id) ON DELETE CASCADE,
    tag_id UUID NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_by UUID NOT NULL REFERENCES users(id),

    -- Ensure unique associations
    CONSTRAINT prompt_tags_unique UNIQUE (prompt_id, tag_id)
);
```

### Search Index Table
Preprocessed search data for efficient full-text search.

```sql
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

    CONSTRAINT search_index_unique_prompt UNIQUE (prompt_id)
);
```

### User Sessions Table
Session management for authentication.

```sql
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
    is_active BOOLEAN DEFAULT TRUE
);
```

### Audit Log Table
Comprehensive audit trail for all important operations.

```sql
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
    CONSTRAINT audit_logs_action_valid CHECK (
        action IN ('create', 'update', 'delete', 'view', 'restore', 'move')
    )
);
```

## Indexing Strategy

### Primary Indexes

```sql
-- Users table indexes
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_active ON users(is_active) WHERE is_active = TRUE;

-- Folders table indexes
CREATE INDEX idx_folders_user_id ON folders(user_id);
CREATE INDEX idx_folders_parent_id ON folders(parent_id);
CREATE INDEX idx_folders_path ON folders USING GIST(path);
CREATE INDEX idx_folders_user_path ON folders(user_id, path);
CREATE INDEX idx_folders_active ON folders(user_id) WHERE is_deleted = FALSE;

-- Prompts table indexes
CREATE INDEX idx_prompts_user_id ON prompts(user_id);
CREATE INDEX idx_prompts_folder_id ON prompts(folder_id);
CREATE INDEX idx_prompts_title ON prompts USING GIN(to_tsvector('english', title));
CREATE INDEX idx_prompts_content ON prompts USING GIN(to_tsvector('english', content));
CREATE INDEX idx_prompts_active ON prompts(user_id) WHERE is_deleted = FALSE;
CREATE INDEX idx_prompts_favorites ON prompts(user_id) WHERE is_favorite = TRUE;
CREATE INDEX idx_prompts_templates ON prompts(user_id) WHERE is_template = TRUE;
CREATE INDEX idx_prompts_usage ON prompts(user_id, usage_count DESC, last_used_at DESC);
CREATE INDEX idx_prompts_created ON prompts(user_id, created_at DESC);
CREATE INDEX idx_prompts_updated ON prompts(user_id, updated_at DESC);

-- JSONB indexes for metadata queries
CREATE INDEX idx_prompts_metadata ON prompts USING GIN(metadata);
CREATE INDEX idx_prompts_variables ON prompts USING GIN(variables);

-- Tags table indexes
CREATE INDEX idx_tags_user_id ON tags(user_id);
CREATE INDEX idx_tags_name ON tags(user_id, name);
CREATE INDEX idx_tags_active ON tags(user_id) WHERE is_deleted = FALSE;
CREATE INDEX idx_tags_usage ON tags(user_id, usage_count DESC);

-- Prompt tags association indexes
CREATE INDEX idx_prompt_tags_prompt_id ON prompt_tags(prompt_id);
CREATE INDEX idx_prompt_tags_tag_id ON prompt_tags(tag_id);

-- Search index table indexes
CREATE INDEX idx_search_index_user_id ON search_index(user_id);
CREATE INDEX idx_search_index_content_vector ON search_index USING GIN(content_vector);
CREATE INDEX idx_search_index_title_vector ON search_index USING GIN(title_vector);
CREATE INDEX idx_search_index_combined_rank ON search_index(user_id, (base_rank * usage_rank * freshness_rank) DESC);

-- Session management indexes
CREATE INDEX idx_user_sessions_user_id ON user_sessions(user_id);
CREATE INDEX idx_user_sessions_token ON user_sessions(session_token);
CREATE INDEX idx_user_sessions_expires ON user_sessions(expires_at);
CREATE INDEX idx_user_sessions_active ON user_sessions(user_id) WHERE is_active = TRUE;

-- Audit log indexes
CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX idx_audit_logs_created ON audit_logs(created_at DESC);
CREATE INDEX idx_audit_logs_user_created ON audit_logs(user_id, created_at DESC);
```

### Composite Indexes for Common Query Patterns

```sql
-- Common search patterns
CREATE INDEX idx_prompts_user_folder_active ON prompts(user_id, folder_id)
    WHERE is_deleted = FALSE;

-- Folder tree traversal
CREATE INDEX idx_folders_user_parent_sort ON folders(user_id, parent_id, sort_order)
    WHERE is_deleted = FALSE;

-- Tag-based filtering
CREATE INDEX idx_prompt_tags_compound ON prompt_tags(tag_id, prompt_id);

-- Recent activity patterns
CREATE INDEX idx_prompts_recent_activity ON prompts(user_id, updated_at DESC)
    WHERE is_deleted = FALSE;
```

## Constraints and Validation

### Business Logic Constraints

```sql
-- Prevent circular references in folder hierarchy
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
```

### Update Timestamp Triggers

```sql
-- Generic function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply to all relevant tables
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
```

### Search Index Maintenance

```sql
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
```

## Sample Data Examples

### Sample Users
```sql
INSERT INTO users (email, username, first_name, last_name, preferences) VALUES
('john.doe@example.com', 'johndoe', 'John', 'Doe', '{"theme": "dark", "language": "en"}'),
('jane.smith@example.com', 'janesmith', 'Jane', 'Smith', '{"theme": "light", "language": "en"}');
```

### Sample Folder Structure
```sql
-- Root folders
INSERT INTO folders (user_id, name, path, depth) VALUES
((SELECT id FROM users WHERE username = 'johndoe'), 'Work Projects', '/work/', 0),
((SELECT id FROM users WHERE username = 'johndoe'), 'Personal', '/personal/', 0);

-- Nested folders
INSERT INTO folders (user_id, parent_id, name, path, depth) VALUES
((SELECT id FROM users WHERE username = 'johndoe'),
 (SELECT id FROM folders WHERE name = 'Work Projects'),
 'Data Analysis', '/work/data-analysis/', 1),
((SELECT id FROM users WHERE username = 'johndoe'),
 (SELECT id FROM folders WHERE name = 'Work Projects'),
 'Content Writing', '/work/content/', 1);
```

### Sample Tags
```sql
INSERT INTO tags (user_id, name, color, description) VALUES
((SELECT id FROM users WHERE username = 'johndoe'), 'python', '#3776AB', 'Python programming related prompts'),
((SELECT id FROM users WHERE username = 'johndoe'), 'analysis', '#FF6B35', 'Data analysis and insights'),
((SELECT id FROM users WHERE username = 'johndoe'), 'writing', '#4ECDC4', 'Content writing and copywriting'),
((SELECT id FROM users WHERE username = 'johndoe'), 'meeting', '#95E1D3', 'Meeting-related prompts');
```

### Sample Prompts
```sql
INSERT INTO prompts (user_id, folder_id, title, content, description, variables, metadata) VALUES
((SELECT id FROM users WHERE username = 'johndoe'),
 (SELECT id FROM folders WHERE name = 'Data Analysis'),
 'Python Data Analysis Starter',
 'Analyze the following dataset and provide insights:\n\n{{dataset_description}}\n\nFocus on:\n1. Data quality assessment\n2. Key patterns and trends\n3. Actionable recommendations\n\nUse Python pandas and provide code examples.',
 'A comprehensive prompt for starting data analysis projects',
 '[{"name": "dataset_description", "type": "text", "description": "Description of the dataset to analyze"}]',
 '{"complexity": "intermediate", "estimated_time": "30-60 minutes"}'),

((SELECT id FROM users WHERE username = 'johndoe'),
 (SELECT id FROM folders WHERE name = 'Content Writing'),
 'Blog Post Outline Generator',
 'Create a detailed outline for a blog post about {{topic}}.\n\nTarget audience: {{audience}}\nTone: {{tone}}\nLength: {{word_count}} words\n\nInclude:\n- Compelling headline\n- Introduction hook\n- Main sections with key points\n- Conclusion with call-to-action',
 'Generate structured blog post outlines for any topic',
 '[{"name": "topic", "type": "text"}, {"name": "audience", "type": "text"}, {"name": "tone", "type": "select", "options": ["professional", "casual", "friendly"]}, {"name": "word_count", "type": "number"}]',
 '{"category": "content-marketing", "difficulty": "beginner"}');
```

### Sample Tag Associations
```sql
INSERT INTO prompt_tags (prompt_id, tag_id, created_by) VALUES
((SELECT id FROM prompts WHERE title = 'Python Data Analysis Starter'),
 (SELECT id FROM tags WHERE name = 'python'),
 (SELECT id FROM users WHERE username = 'johndoe')),
((SELECT id FROM prompts WHERE title = 'Python Data Analysis Starter'),
 (SELECT id FROM tags WHERE name = 'analysis'),
 (SELECT id FROM users WHERE username = 'johndoe')),
((SELECT id FROM prompts WHERE title = 'Blog Post Outline Generator'),
 (SELECT id FROM tags WHERE name = 'writing'),
 (SELECT id FROM users WHERE username = 'johndoe'));
```

## Migration Strategy

### Version Control Approach
1. **Sequential Migrations**: Each schema change gets a numbered migration file
2. **Rollback Support**: Every migration includes rollback instructions
3. **Data Preservation**: Migrations preserve existing data where possible
4. **Validation**: Each migration includes validation steps

### Migration File Structure
```
migrations/
├── 001_initial_schema.sql
├── 002_add_search_index.sql
├── 003_add_audit_logging.sql
├── rollbacks/
│   ├── 001_rollback_initial_schema.sql
│   ├── 002_rollback_search_index.sql
│   └── 003_rollback_audit_logging.sql
└── seeds/
    ├── development_seed.sql
    └── test_seed.sql
```

### Migration Best Practices
1. **Backward Compatibility**: New columns should be nullable or have defaults
2. **Index Creation**: Create indexes concurrently to avoid locks
3. **Data Migration**: Separate data migration from schema changes
4. **Testing**: Validate migrations on copy of production data
5. **Monitoring**: Track migration performance and rollback procedures

## Performance Considerations

### Query Optimization Strategies

#### Hierarchical Folder Queries
```sql
-- Efficient folder tree retrieval using CTEs
WITH RECURSIVE folder_tree AS (
    -- Root folders
    SELECT id, parent_id, name, path, depth, 0 as level
    FROM folders
    WHERE user_id = $1 AND parent_id IS NULL AND is_deleted = FALSE

    UNION ALL

    -- Child folders
    SELECT f.id, f.parent_id, f.name, f.path, f.depth, ft.level + 1
    FROM folders f
    INNER JOIN folder_tree ft ON f.parent_id = ft.id
    WHERE f.is_deleted = FALSE AND ft.level < 10
)
SELECT * FROM folder_tree ORDER BY level, name;
```

#### Full-Text Search Optimization
```sql
-- Optimized search query with ranking
SELECT
    p.id,
    p.title,
    p.content,
    si.base_rank * si.usage_rank * si.freshness_rank as total_rank,
    ts_rank(si.content_vector, query) as content_rank,
    ts_rank(si.title_vector, query) as title_rank
FROM prompts p
INNER JOIN search_index si ON p.id = si.prompt_id
CROSS JOIN plainto_tsquery('english', $2) as query
WHERE p.user_id = $1
    AND p.is_deleted = FALSE
    AND (si.content_vector @@ query OR si.title_vector @@ query)
ORDER BY
    (ts_rank(si.title_vector, query) * 2 + ts_rank(si.content_vector, query))
    * (si.base_rank * si.usage_rank * si.freshness_rank) DESC
LIMIT 50;
```

### Caching Strategy
1. **Application Level**: Cache frequently accessed folder trees
2. **Database Level**: Use materialized views for complex aggregations
3. **Search Results**: Cache popular search queries
4. **User Preferences**: Cache user settings and preferences

### Connection Pooling
- Configure connection pool size based on expected concurrent users
- Use read replicas for search-heavy operations
- Implement connection retry logic with exponential backoff

## Future Scalability

### Multi-Tenancy Preparation
The current schema supports future multi-tenancy through:
- User-scoped data isolation
- Tenant-aware indexing strategies
- Prepared for row-level security policies

### Horizontal Scaling Considerations
1. **Partitioning**: Partition large tables by user_id or date
2. **Read Replicas**: Separate read and write workloads
3. **Sharding**: Plan for user-based sharding if needed
4. **Caching**: Implement distributed caching layer

### Feature Expansion Support
The schema accommodates future features:
- **Collaboration**: User sharing and permissions framework
- **Versioning**: Prompt version history tracking
- **AI Integration**: Metadata for AI-generated content
- **Analytics**: Usage pattern analysis and recommendations
- **Import/Export**: Bulk operations and format support

---

**Document Status**: Complete Draft
**Next Review Date**: 2025-10-05
**Implementation Priority**: High