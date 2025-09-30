# Development Guidelines

## Git Workflow

### Branch Strategy

**NEVER push directly to `main` branch!**

Always use feature branches for development:

```bash
# Create a feature branch
git checkout -b feature/your-feature-name

# Or for bug fixes
git checkout -b fix/bug-description

# Or for documentation
git checkout -b docs/what-you-are-documenting
```

### Branch Naming Convention

- `feature/` - New features (e.g., `feature/drag-and-drop`)
- `fix/` - Bug fixes (e.g., `fix/search-crash`)
- `docs/` - Documentation updates (e.g., `docs/api-spec`)
- `refactor/` - Code refactoring (e.g., `refactor/folder-tree`)
- `test/` - Test additions/updates (e.g., `test/e2e-dnd`)
- `chore/` - Maintenance tasks (e.g., `chore/update-deps`)

### Workflow Steps

1. **Create feature branch from main:**
   ```bash
   git checkout main
   git pull origin main
   git checkout -b feature/your-feature-name
   ```

2. **Make your changes and commit:**
   ```bash
   git add .
   git commit -m "Your descriptive commit message"
   ```

3. **Push feature branch to remote:**
   ```bash
   git push origin feature/your-feature-name
   ```

4. **Create Pull Request:**
   - Go to GitHub
   - Create PR from your feature branch to `main`
   - Add description of changes
   - Request review if needed

5. **After PR is merged:**
   ```bash
   git checkout main
   git pull origin main
   git branch -d feature/your-feature-name  # Delete local branch
   ```

### Protected Branches

- `main` - Production-ready code, protected from direct pushes
- Always require PR review before merging to main (when team grows)

### Commit Message Format

Follow the conventional commit format:

```
<type>: <subject>

<body>

🤖 Generated with [Claude Code](https://claude.com/claude-code)

Co-Authored-By: Claude <noreply@anthropic.com>
```

**Types:**
- `feat:` - New feature
- `fix:` - Bug fix
- `docs:` - Documentation changes
- `refactor:` - Code refactoring
- `test:` - Adding/updating tests
- `chore:` - Maintenance tasks
- `perf:` - Performance improvements

**Example:**
```
feat: Add drag-and-drop for moving prompts between folders

Implemented @dnd-kit integration with visual feedback,
optimistic updates, and error handling.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

Co-Authored-By: Claude <noreply@anthropic.com>
```

## Code Review Guidelines

### Before Creating PR

- [ ] Code is tested locally
- [ ] No console errors
- [ ] TypeScript compiles without errors
- [ ] All tests pass (if applicable)
- [ ] Code follows project style guidelines
- [ ] Documentation updated (if needed)

### PR Description Template

```markdown
## Description
Brief description of what this PR does

## Type of Change
- [ ] New feature
- [ ] Bug fix
- [ ] Documentation update
- [ ] Refactoring
- [ ] Performance improvement

## Testing
Describe how you tested the changes

## Screenshots (if applicable)
Add screenshots for UI changes

## Checklist
- [ ] Code compiles without errors
- [ ] Tests added/updated
- [ ] Documentation updated
- [ ] No breaking changes (or documented)
```

## Development Process

### Starting New Work

1. Check existing issues/tasks
2. Create/update issue if needed
3. Create feature branch
4. Implement changes
5. Test thoroughly
6. Create PR
7. Address review comments
8. Merge after approval

### Code Quality Standards

- Write TypeScript with proper types (no `any` unless absolutely necessary)
- Use existing patterns from the codebase
- Add comments for complex logic
- Keep functions small and focused
- Follow DRY (Don't Repeat Yourself) principle

### Testing Requirements

- Test new features manually before PR
- Add E2E tests for user-facing features (when applicable)
- Test error cases and edge cases
- Verify accessibility (keyboard navigation, screen readers)

## Emergency Hotfixes

If an urgent fix is needed in production:

1. Create `hotfix/` branch from `main`
2. Make minimal necessary changes
3. Test thoroughly
4. Create PR with "HOTFIX" label
5. Get expedited review
6. Merge and deploy

**Still requires PR - no direct pushes to main!**

## Questions?

If you're unsure about any of these guidelines, ask before proceeding.
Better to ask than to make mistakes that need to be reverted.

---

**Remember:** These guidelines exist to maintain code quality and prevent
issues. Following them helps everyone on the team! 🚀