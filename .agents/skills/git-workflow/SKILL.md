---
name: git-workflow
description: Branch management, Conventional Commits, selective staging, and pre-commit quality gates for DevForge.
---

# Git Workflow Skill

Use this skill when checking git state, switching branches, running pre-commit checks, or committing/pushing upon explicit user request.

Rules: `.agents/rules/git-workflow.md` | `.agents/rules/agents.md`

---

## 1. Standard Branch Workflow

```powershell
# 1. Inspect state (Read-only during Explore)
git status --short
git branch --show-current
git fetch origin

# 2. Switch to category branch (feature, fix, refactor, hotfix, test, chore)
git checkout feature          # or: git checkout -b feature origin/main
# NEVER use git checkout -B, reset --hard, clean -fd, or force-push
```

## 2. Quality Gates (Run Before Review / Commit)

```powershell
# Frontend (from repo root)
npm run lint
npm run build
npm test

# Backend (from Laravel root, when integrated)
php artisan test
```

## 3. Commit & Push (Only When Explicitly Requested by User)

```powershell
# Stage explicit file paths only (NEVER git add .)
git add <explicit-file-paths>
git commit -m "feat(scope): clear description in english"

# Push to working branch only (NEVER push directly to main)
git push -u origin <branch>
```

## 4. Post-Commit: Ask to Merge into `main`

Immediately after committing (and pushing) on a working branch, **MUST ask the user**:
> *"Do you want to merge `<branch>` into `main` now?"*

Only if the user explicitly confirms:
- **Via PR (recommended if `main` is protected):** Open/merge the PR targeting `main` (e.g., `gh pr create --base main --head <branch>` / GitHub UI).
- **Via local merge (when user requests direct merge):**
  ```powershell
  git checkout main
  git pull origin main
  git merge --no-ff <branch>
  git push origin main
  ```
*(Note: If `main` is checked out in another worktree, run the merge from that worktree or via PR.)*

## 5. Pre-Commit Checklist

1. No `.env`, secrets, `node_modules/`, `dist/`, or `vendor/` staged.
2. `npm run lint`, `npm run build`, and `npm test` pass with 0 errors.
3. `php artisan test` passes (if backend files changed).
4. `README.md` and `DEVFORGE.md` reviewed/updated if behavior or architecture changed.
