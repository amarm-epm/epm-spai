# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## ⚠️ CRITICAL RULE: Language Requirements

**ALL code and documentation MUST be written in English, regardless of the language used in communication.**

This applies to:
- All source code files
- All comments in code
- All documentation files
- All variable names, function names, class names
- All commit messages
- All API documentation
- All error messages and logs

See `CODE_STYLE.md` for complete style guidelines.

## Project Overview

This repository is for an AI Prompt Management Library - a web-based tool for organizing, discovering, and managing AI prompt templates.

**Project Documentation:** `docs/` - Organized documentation covering planning, API, database, frontend, guides, and testing. Start with `docs/README.md` for navigation.

**Key Documents:**
- Project Vision: `docs/planning/project-idea-example.md`
- Technical Architecture: `docs/planning/technical-architecture-specification.md`
- API Specification: `docs/api/api-specification.md`
- Database Schema: `docs/database/database-schema-specification.md`

## Project Vision

The application is designed to be a modern prompt management tool with:
- Hierarchical folder structure for organizing prompts
- Powerful search capabilities across titles, tags, and content
- Clean editor interface with syntax highlighting
- Tagging system for cross-folder categorization
- Familiar UI similar to modern development tools

## Development Status

**Current Status:** Active development with core features implemented.

**Completed Features:**
- ✅ Backend API with PostgreSQL database
- ✅ Folder management (create, read, update, delete)
- ✅ Prompt CRUD operations
- ✅ Tagging system
- ✅ Search functionality with autocomplete
- ✅ Frontend React application with TypeScript
- ✅ E2E testing completed (100% pass rate)

**When implementing new features:**
1. Review relevant documentation in `docs/` directory
2. Check `docs/api/api-specification.md` for API contracts
3. Follow component patterns in `docs/frontend/frontend-component-architecture-specification.md`
4. Update documentation after implementing changes

## Architecture Considerations

When building this application, consider:
- Modern web stack suitable for a responsive, interactive UI
- Support for hierarchical data structures (folders and prompts)
- Full-text search capabilities
- Real-time or near-real-time save functionality
- Syntax highlighting in the editor

## Key Features to Implement

Based on the project specification:
1. Sidebar navigation with folder tree structure
2. Home page with search functionality
3. Prompt editor with metadata support (tags, descriptions)
4. Tagging system for cross-boundary categorization
5. Unsaved changes indicators
6. Syntax highlighting for prompt content

## Testing Strategy

### Playwright MCP for E2E Testing

Use Playwright MCP tools proactively during development:

**When to use:**
- After implementing new UI features
- When debugging frontend issues
- Before creating pull requests
- When integration between frontend/backend changes

**How to use:**
1. `browser_navigate` - Open the application
2. `browser_snapshot` - Capture accessible page state (better than screenshots)
3. `browser_click`, `browser_type` - Interact with elements
4. `browser_console_messages` - Check for JavaScript errors
5. `browser_network_requests` - Verify API calls

**Testing workflow:**
- Start local dev servers (frontend + backend)
- Use Playwright to validate user workflows
- Check console for errors
- Verify network requests succeed
- Document findings in `docs/testing/`

**Example workflow:**
```bash
# Start servers (Docker Compose)
docker-compose up -d

# Then use Playwright MCP:
# - Navigate to http://localhost:5173
# - Snapshot page state
# - Test CRUD operations
# - Verify API calls and console
```

**Test Documentation:**
- Latest E2E test report: `docs/testing/E2E_TEST_REPORT.md`
- Retrospectives: `docs/testing/retro-*.md`