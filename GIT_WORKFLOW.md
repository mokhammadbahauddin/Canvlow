# Git Branching & Deployment Workflow

## Branch Structure

```
main (production - live site)
  └── dev (staging - feature integration)
       └── feature/* (individual features)
       └── fix/* (bug fixes)
```

## Workflow Rules

### 1. Never Push Directly to `main`
- `main` = PRODUCTION. What users see.
- Always merge via Pull Request after testing.

### 2. Development Flow
```bash
# Start new feature
git checkout dev
git pull origin dev
git checkout -b feature/my-feature

# Work on feature...
git add .
git commit -m "feat: description"
git push origin feature/my-feature

# Create Pull Request: feature/my-feature → dev
# After review, merge to dev

# When dev is stable and tested:
# Create Pull Request: dev → main
# Merge deploys to production
```

### 3. Hotfixes
```bash
git checkout main
git checkout -b fix/critical-bug
# Fix the bug
git push origin fix/critical-bug
# Create PR directly to main (emergency only)
```

## Environment Setup

| Branch | Environment | URL |
|--------|-------------|-----|
| `main` | Production | yourapp.com |
| `dev` | Staging | dev.yourapp.com (preview) |
| `feature/*` | Preview | Auto-generated preview URLs |

## Commands Cheatsheet
```bash
# View branches
git branch -a

# Switch branch
git checkout dev

# Create & switch
git checkout -b feature/new-feature

# Merge dev into current
git merge dev

# Push feature branch
git push -u origin feature/my-feature
```

## Pre-Merge Checklist
- [ ] All TestSprite tests pass
- [ ] No console errors
- [ ] Performance verified (60 FPS canvas)
- [ ] Mobile responsive
- [ ] Auth flow works
