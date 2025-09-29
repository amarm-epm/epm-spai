# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This repository is for an AI Prompt Management Library - a web-based tool for organizing, discovering, and managing AI prompt templates. The project is currently in the initial planning phase with a project specification document located in `docs/project-idea-example.md`.

## Project Vision

The application is designed to be a modern prompt management tool with:
- Hierarchical folder structure for organizing prompts
- Powerful search capabilities across titles, tags, and content
- Clean editor interface with syntax highlighting
- Tagging system for cross-folder categorization
- Familiar UI similar to modern development tools

## Development Status

This is a greenfield project. When implementing:
1. Review the project specification in `docs/project-idea-example.md` before starting development
2. The application should focus on user-friendly prompt organization and discovery
3. Core features include folder navigation, search, tagging, and prompt editing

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
- Document findings in retrospectives

**Example workflow:**
```bash
# Start servers
npm run dev # in both client/ and server/

# Then use Playwright MCP:
# - Navigate to http://localhost:5173
# - Snapshot page state
# - Test CRUD operations
# - Verify API calls and console
```