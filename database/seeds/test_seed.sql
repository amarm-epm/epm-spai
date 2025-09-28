-- AI Prompt Management Library - Test Seed Data
-- File: test_seed.sql
-- Created: 2025-09-28
-- Description: Minimal seed data for testing and automated test suites

-- Clear existing data (in reverse dependency order)
TRUNCATE TABLE audit_logs RESTART IDENTITY CASCADE;
TRUNCATE TABLE user_sessions RESTART IDENTITY CASCADE;
TRUNCATE TABLE search_index RESTART IDENTITY CASCADE;
TRUNCATE TABLE prompt_tags RESTART IDENTITY CASCADE;
TRUNCATE TABLE tags RESTART IDENTITY CASCADE;
TRUNCATE TABLE prompts RESTART IDENTITY CASCADE;
TRUNCATE TABLE folders RESTART IDENTITY CASCADE;
TRUNCATE TABLE users RESTART IDENTITY CASCADE;

-- ============================================================================
-- TEST USERS
-- ============================================================================

INSERT INTO users (id, email, username, password_hash, first_name, last_name, email_verified, preferences) VALUES
-- Test user 1: Primary test user
('11111111-1111-1111-1111-111111111111', 'test1@example.com', 'testuser1', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/lewdBdXzogKLzPadu', 'Test', 'User1', true, '{"theme": "light"}'),

-- Test user 2: Secondary test user for multi-user scenarios
('22222222-2222-2222-2222-222222222222', 'test2@example.com', 'testuser2', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/lewdBdXzogKLzPadu', 'Test', 'User2', true, '{"theme": "dark"}'),

-- Test user 3: Inactive user for testing edge cases
('33333333-3333-3333-3333-333333333333', 'test3@example.com', 'testuser3', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/lewdBdXzogKLzPadu', 'Test', 'User3', false, '{}');

-- ============================================================================
-- TEST FOLDERS
-- ============================================================================

INSERT INTO folders (id, user_id, parent_id, name, description, sort_order) VALUES
-- Root folders for Test User 1
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', NULL, 'Test Root Folder', 'Root folder for testing', 1),
('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '11111111-1111-1111-1111-111111111111', NULL, 'Another Root Folder', 'Second root folder', 2),

-- Nested folders for Test User 1
('cccccccc-cccc-cccc-cccc-cccccccccccc', '11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Nested Folder Level 1', 'First level nested folder', 1),
('dddddddd-dddd-dddd-dddd-dddddddddddd', '11111111-1111-1111-1111-111111111111', 'cccccccc-cccc-cccc-cccc-cccccccccccc', 'Nested Folder Level 2', 'Second level nested folder', 1),

-- Folders for Test User 2
('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', '22222222-2222-2222-2222-222222222222', NULL, 'User2 Root Folder', 'Root folder for second test user', 1);

-- ============================================================================
-- TEST TAGS
-- ============================================================================

INSERT INTO tags (id, user_id, name, color, description) VALUES
-- Tags for Test User 1
('ffffffff-ffff-ffff-ffff-ffffffffffff', '11111111-1111-1111-1111-111111111111', 'test-tag', '#FF0000', 'Red test tag'),
('gggggggg-gggg-gggg-gggg-gggggggggggg', '11111111-1111-1111-1111-111111111111', 'automation', '#00FF00', 'Green automation tag'),
('hhhhhhhh-hhhh-hhhh-hhhh-hhhhhhhhhhhh', '11111111-1111-1111-1111-111111111111', 'testing', '#0000FF', 'Blue testing tag'),

-- Tags for Test User 2
('iiiiiiii-iiii-iiii-iiii-iiiiiiiiiiii', '22222222-2222-2222-2222-222222222222', 'user2-tag', '#FFFF00', 'Yellow tag for user 2');

-- ============================================================================
-- TEST PROMPTS
-- ============================================================================

INSERT INTO prompts (id, user_id, folder_id, title, content, description, variables, metadata, usage_count, is_favorite, is_template) VALUES

-- Simple prompts for Test User 1
('00000001-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
 'Test Prompt 1', 'This is a simple test prompt for {{variable1}}.', 'Basic test prompt',
 '[{"name": "variable1", "type": "text", "description": "Test variable"}]',
 '{"test": true, "complexity": "simple"}', 5, true, false),

('00000002-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', 'cccccccc-cccc-cccc-cccc-cccccccccccc',
 'Test Prompt 2', 'Another test prompt with {{var1}} and {{var2}}.', 'Multi-variable test prompt',
 '[{"name": "var1", "type": "text"}, {"name": "var2", "type": "number"}]',
 '{"test": true, "complexity": "medium"}', 2, false, true),

('00000003-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111', 'dddddddd-dddd-dddd-dddd-dddddddddddd',
 'Test Prompt 3', 'Complex test prompt with extensive content for search testing. This prompt contains multiple keywords and phrases that should be searchable including: analysis, data, visualization, reporting, and automation.', 'Complex prompt for search testing',
 '[]', '{"test": true, "complexity": "complex", "searchable": true}', 10, false, false),

-- Edge case prompts
('00000004-0000-0000-0000-000000000004', '11111111-1111-1111-1111-111111111111', NULL,
 'Orphaned Prompt', 'This prompt has no folder assignment.', 'Prompt without folder',
 '[]', '{"test": true, "edge_case": "no_folder"}', 0, false, false),

('00000005-0000-0000-0000-000000000005', '11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
 'Very Long Title That Exceeds Normal Length To Test Title Handling And Display In Various UI Components And Search Results', 'Short content.', 'Long title test',
 '[]', '{"test": true, "edge_case": "long_title"}', 1, false, false),

-- Prompts for Test User 2
('00000006-0000-0000-0000-000000000006', '22222222-2222-2222-2222-222222222222', 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee',
 'User2 Test Prompt', 'This prompt belongs to the second test user.', 'User isolation test',
 '[]', '{"test": true, "user": "test_user_2"}', 3, true, false);

-- ============================================================================
-- TEST PROMPT-TAG ASSOCIATIONS
-- ============================================================================

INSERT INTO prompt_tags (prompt_id, tag_id, created_by) VALUES
-- Test Prompt 1 tags
('00000001-0000-0000-0000-000000000001', 'ffffffff-ffff-ffff-ffff-ffffffffffff', '11111111-1111-1111-1111-111111111111'),
('00000001-0000-0000-0000-000000000001', 'hhhhhhhh-hhhh-hhhh-hhhh-hhhhhhhhhhhh', '11111111-1111-1111-1111-111111111111'),

-- Test Prompt 2 tags
('00000002-0000-0000-0000-000000000002', 'gggggggg-gggg-gggg-gggg-gggggggggggg', '11111111-1111-1111-1111-111111111111'),
('00000002-0000-0000-0000-000000000002', 'hhhhhhhh-hhhh-hhhh-hhhh-hhhhhhhhhhhh', '11111111-1111-1111-1111-111111111111'),

-- Test Prompt 3 tags (multiple tags for search testing)
('00000003-0000-0000-0000-000000000003', 'ffffffff-ffff-ffff-ffff-ffffffffffff', '11111111-1111-1111-1111-111111111111'),
('00000003-0000-0000-0000-000000000003', 'gggggggg-gggg-gggg-gggg-gggggggggggg', '11111111-1111-1111-1111-111111111111'),
('00000003-0000-0000-0000-000000000003', 'hhhhhhhh-hhhh-hhhh-hhhh-hhhhhhhhhhhh', '11111111-1111-1111-1111-111111111111'),

-- User2 prompt tags
('00000006-0000-0000-0000-000000000006', 'iiiiiiii-iiii-iiii-iiii-iiiiiiiiiiii', '22222222-2222-2222-2222-222222222222');

-- ============================================================================
-- TEST USER SESSIONS
-- ============================================================================

INSERT INTO user_sessions (id, user_id, session_token, refresh_token, expires_at, ip_address, user_agent) VALUES
-- Active session for Test User 1
('session01-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111',
 'test_session_token_1', 'test_refresh_token_1',
 CURRENT_TIMESTAMP + INTERVAL '7 days', '127.0.0.1', 'Test User Agent 1'),

-- Active session for Test User 2
('session02-2222-2222-2222-222222222222', '22222222-2222-2222-2222-222222222222',
 'test_session_token_2', 'test_refresh_token_2',
 CURRENT_TIMESTAMP + INTERVAL '7 days', '127.0.0.1', 'Test User Agent 2'),

-- Expired session (for testing cleanup)
('session03-3333-3333-3333-333333333333', '11111111-1111-1111-1111-111111111111',
 'expired_session_token', 'expired_refresh_token',
 CURRENT_TIMESTAMP - INTERVAL '1 day', '127.0.0.1', 'Test User Agent Expired');

-- ============================================================================
-- TEST DATA VERIFICATION
-- ============================================================================

-- Update usage statistics for testing
UPDATE prompts SET last_used_at = CURRENT_TIMESTAMP - INTERVAL '1 hour'
WHERE id IN ('00000001-0000-0000-0000-000000000001', '00000003-0000-0000-0000-000000000003');

-- Update tag usage counts (normally done by triggers)
UPDATE tags SET usage_count = (
    SELECT COUNT(*) FROM prompt_tags WHERE tag_id = tags.id
);

-- Verify test data integrity
SELECT 'Test Users' as entity, COUNT(*) as count FROM users
UNION ALL
SELECT 'Test Folders' as entity, COUNT(*) as count FROM folders
UNION ALL
SELECT 'Test Prompts' as entity, COUNT(*) as count FROM prompts
UNION ALL
SELECT 'Test Tags' as entity, COUNT(*) as count FROM tags
UNION ALL
SELECT 'Test Associations' as entity, COUNT(*) as count FROM prompt_tags
UNION ALL
SELECT 'Test Sessions' as entity, COUNT(*) as count FROM user_sessions
UNION ALL
SELECT 'Search Entries' as entity, COUNT(*) as count FROM search_index;

-- Test specific queries for verification

-- Test folder hierarchy
SELECT
    f.name,
    f.depth,
    f.path,
    CASE WHEN f.parent_id IS NULL THEN 'ROOT' ELSE p.name END as parent
FROM folders f
LEFT JOIN folders p ON f.parent_id = p.id
WHERE f.user_id = '11111111-1111-1111-1111-111111111111'
ORDER BY f.depth, f.sort_order;

-- Test search functionality
SELECT
    p.title,
    array_agg(t.name) as tags,
    si.base_rank * si.usage_rank * si.freshness_rank as total_rank
FROM prompts p
LEFT JOIN prompt_tags pt ON p.id = pt.prompt_id
LEFT JOIN tags t ON pt.tag_id = t.id
LEFT JOIN search_index si ON p.id = si.prompt_id
WHERE p.user_id = '11111111-1111-1111-1111-111111111111'
GROUP BY p.id, p.title, si.base_rank, si.usage_rank, si.freshness_rank
ORDER BY total_rank DESC NULLS LAST;

-- Test user isolation
SELECT
    u.username,
    COUNT(DISTINCT f.id) as folder_count,
    COUNT(DISTINCT p.id) as prompt_count,
    COUNT(DISTINCT t.id) as tag_count
FROM users u
LEFT JOIN folders f ON u.id = f.user_id
LEFT JOIN prompts p ON u.id = p.user_id
LEFT JOIN tags t ON u.id = t.user_id
GROUP BY u.id, u.username
ORDER BY u.username;

-- Test data creation completed successfully
SELECT 'Test seed data created successfully' as status,
       NOW() as created_at;