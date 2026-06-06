# Contributing Guide

Thanks for your interest in contributing! This guide will help you get started.

> **Note**: Common sections of this file are synced from `template-base`. Template-specific additions are marked.

## Quick Start

1. **Fork** the repository on Gitea
2. **Clone** your fork locally
3. **Create** a feature branch
4. **Make** your changes
5. **Test** your changes
6. **Submit** a Pull Request

```bash
# Clone your fork
git clone https://gitea.{{DOMAIN}}/{{ORG}}/{{PROJECT_NAME}}.git
cd {{PROJECT_NAME}}

# Create a branch
git checkout -b feature/your-feature-name

# Install dependencies
bun install

# Make your changes...

# Run tests
bun test

# Commit and push
git add .
git commit -m "feat: your feature description"
git push origin feature/your-feature-name
```

## Development Setup

### Requirements
- Bun 1.0+
- Git

### First Time Setup
```bash
bun install
bun run dev
```

## Code Style

We keep things simple:

### JavaScript
```javascript
// Use JSDoc for type hints
/**
 * Calculates the total price
 * @param {number[]} items - Array of item prices
 * @returns {number} Total price
 */
function calculateTotal(items) {
  return items.reduce((sum, item) => sum + item, 0)
}

// Use const/let, avoid var
const API_URL = 'https://api.example.com'
let currentPage = 1

// Use arrow functions for callbacks
const doubled = numbers.map(n => n * 2)

// Use async/await for async code
async function fetchUser(id) {
  const response = await fetch(`/users/${id}`)
  return response.json()
}
```

### Formatting
We use Prettier. Run before committing:
```bash
bun run format
```

### Linting
We use ESLint. Check your code:
```bash
bun run lint
```

## Testing

### Write Tests First (TDD)
We practice Test-Driven Development:

1. Write a failing test
2. Write code to make it pass
3. Refactor if needed
4. Repeat

### Test Structure
```javascript
import { describe, test, expect } from 'bun:test'
import { myFunction } from '../src/myModule.js'

describe('myFunction', () => {
  test('should work correctly', () => {
    expect(myFunction('input')).toBe('expected output')
  })

  test('should handle errors', () => {
    expect(() => myFunction(null)).toThrow()
  })
})
```

### Run Tests
```bash
# All tests
bun test

# Specific file
bun test tests/myModule.test.js

# With coverage
bun test --coverage
```

**Coverage target: 85% minimum**

## Git Workflow

### Branch Names
Use descriptive names with prefixes:
- `feature/add-user-auth` - New features
- `fix/login-bug` - Bug fixes
- `refactor/simplify-config` - Code improvements
- `docs/update-readme` - Documentation

### Commit Messages
Follow conventional commits:

```
type: short description

[optional body]
```

**Types:**
- `feat:` New feature
- `fix:` Bug fix
- `docs:` Documentation
- `refactor:` Code cleanup
- `test:` Tests
- `chore:` Maintenance

**Examples:**
```
feat: add user registration endpoint
fix: correct JWT token validation
docs: add API documentation
```

## Pull Request Process

### Before Submitting
- [ ] Tests pass (`bun test`)
- [ ] Lint passes (`bun run lint`)
- [ ] Coverage ≥ 85%
- [ ] Commit messages follow convention
- [ ] Branch is up to date with main

### PR Title
Use conventional commit format:
```
feat: add password reset functionality
```

### PR Description
```markdown
## What
Brief description of changes

## Why
Reason for the change

## How
Technical details if relevant

## Testing
How to test these changes

## Checklist
- [ ] Tests added
- [ ] Documentation updated
- [ ] No breaking changes
```

### Review Process
1. At least one approval required
2. CI must pass
3. Address review comments
4. Squash commits if requested
5. Maintainer will merge

## Questions?

- Check existing issues at https://gitea.{{DOMAIN}}/{{ORG}}/{{PROJECT_NAME}}/issues
- Ask in team chat
- Create an issue with `question` label

## Code of Conduct

Be respectful and constructive. We're all here to build great software together.
