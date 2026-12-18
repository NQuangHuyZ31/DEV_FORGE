---
name: git-workflow
description: Branch management, Conventional Commits, selective staging, and pre-commit quality gates for DevForge.
---

# Git Workflow Skill

Use this skill when checking git state, switching branches, running pre-commit checks, or committing/pushing upon explicit user request.

Rules: `.agents/rules/git-workflow.md` | `.agents/rules/agents.md`

---

## 1. Pre-Work Sync & Branch Setup (Mandatory Before Explore/Edit)

```powershell
# 1. Inspect state and fetch latest remote refs
git status --short
git branch --show-current
git fetch origin

# 2. If working tree is clean and branch is behind origin/main, sync immediately
git rev-list --count HEAD..origin/main
git merge origin/main
# If uncommitted changes exist OR merge conflicts occur -> STOP and ask the user

# 3. Switch to category branch if needed (feature, fix, refactor, hotfix, test, chore)
git checkout fix              # or: git checkout -b fix origin/main
# NEVER use git checkout -B, reset --hard, clean -fd, or force-push
```

## 2. Quality Gates (Run Before Review / Commit — Affected Only)

```powershell
# Frontend (from repo root, only when frontend files changed)
npm run lint
npm run build
npx vitest run <affected-test-file-or-dir>   # or: npx vitest related --run <changed-files>

# Backend (from backend/, only when backend files changed)
php artisan test --filter <AffectedTestOrModule>   # or: php artisan test <path-to-test-file>
```
*(Run full `npm test` / `php artisan test` only for releases, shared `Core`/config changes, or explicit user request; skip for docs/rules-only edits.)*

## 3. Auto-Ship & Sync Flow (After Quality Gates Pass)

1. **Pre-Commit Sync (`origin/main` → working branch):**
   ```powershell
   git fetch origin
   git merge origin/main
   ```
   *(If a merge conflict occurs, STOP and resolve with the user before committing/merging.)*

2. **Stage & Commit on Working Branch (NEVER `git add .`):**
   ```powershell
   git add <explicit-file-paths>
   git commit -m "feat(scope): clear description in english"
   git push -u origin <branch>
   ```

3. **Merge into `main` & Push:**
   ```powershell
   git checkout main
   git pull origin main
   git merge --no-ff <branch>
   git push origin main
   git checkout <branch>
   ```

4. **Sync Other Clean Worktrees:**
   For each sibling worktree (`..\DevForge`, `..\DevForge-feature`, `..\DevForge-fix`, `..\DevForge-refactor`):
   - Check `git -C <path> status --short`.
   - If clean, fast-forward from `origin/main`: `git -C <path> merge origin/main`.
   - If dirty (uncommitted work), **skip** that worktree and inform the user.

## 4. Pre-Commit Checklist

1. No `.env`, secrets, `node_modules/`, `dist/`, or `vendor/` staged.
2. `npm run lint`, `npm run build`, and affected `vitest` tests pass with 0 errors (if frontend files changed).
3. Affected `php artisan test` tests pass (if backend files changed).
4. `README.md` and `DEVFORGE.md` reviewed/updated if behavior or architecture changed.
