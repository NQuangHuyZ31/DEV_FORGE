# Git Workflow & Release Safety Rules

Scope: All branches, commits, PRs, and releases in DevForge.

## 1. Branching Strategy
- **Category Branches Only:** Always use the fixed base category branches (`feature`, `fix`, `refactor`, `hotfix`, `test`, `chore`). Do NOT create scoped sub-branches like `feature/<name>` or `fix/<name>`.
- If the current branch contains unrelated uncommitted work: **STOP and ask the user** before making changes.

## 2. Invariants & Prohibitions
- **NO Direct Commit on `main`:** Always develop and commit on a fixed category branch (`feature`, `fix`, `refactor`, `hotfix`, `test`, `chore`), then merge into `main`.
- **Pre-Work Sync (`origin/main` First):** Before exploring code, planning, or editing on any working branch:
  1. Run `git status --short`, `git branch --show-current`, and `git fetch origin`.
  2. If the working tree is clean and the branch is behind `origin/main`, immediately run `git merge origin/main` so work starts on the latest merged code (if a merge conflict occurs, **STOP and report**).
  3. If the working tree has uncommitted changes, **STOP and ask the user** before merging `origin/main`.
- **Auto-Ship & Sync After Task Completion:** Once an approved task is implemented and passes all Quality Gates (`lint`, `build`, `test`), automatically:
  1. Fetch and merge `origin/main` into the working branch first (if a merge conflict occurs, **STOP and report** to the user — never force-overwrite).
  2. Stage explicit file paths (`git add <file>...`), commit using Conventional Commits (English), and push `origin/<branch>`.
  3. Merge `<branch>` into `main` (`--no-ff`) and push `origin/main`.
  4. Fast-forward `origin/main` into other clean worktrees (`chore`, `feature`, `fix`, `refactor`); **skip** any worktree with uncommitted changes and report it.
- **NO Destructive Git:** NEVER run `git reset --hard`, `git checkout -B` over active branches, `git clean -fd`, force-push, or `git stash drop`.
- **Selective Staging:** Stage explicit file paths (`git add <file>...`). NEVER blind `git add .`.
- **No Sensitive/Build Artifacts:** NEVER commit `.env`, secrets, `node_modules/`, `dist/`, or `vendor/`.

## 3. Conventional Commits (Strict English)
- Format: `type(scope): subject` (`feat`, `fix`, `refactor`, `test`, `chore`, `docs`, `ci`).
- Language: 100% English.

## 4. Branch Mapping

| Task Intent | Target Branch | Commit Prefix |
|---|---|---|
| New tool / module / API / UI | `feature` | `feat(scope): ...` |
| Bug / build / UI / API fix | `fix` | `fix(scope): ...` |
| Urgent production fix | `hotfix` | `fix(scope): ...` |
| Code restructure (no behavior change) | `refactor` | `refactor(scope): ...` |
| Tests only | `test` | `test(scope): ...` |
| Config / deps / docs / CI / rules | `chore` | `chore\|docs\|ci(scope): ...` |
