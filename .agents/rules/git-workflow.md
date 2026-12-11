# Git Workflow & Release Safety Rules

Scope: All branches, commits, PRs, and releases in DevForge.

## 1. Branching Strategy
- **Category Branches Only:** Always use the fixed base category branches (`feature`, `fix`, `refactor`, `hotfix`, `test`, `chore`). Do NOT create scoped sub-branches like `feature/<name>` or `fix/<name>`.
- If the current branch contains unrelated uncommitted work: **STOP and ask the user** before making changes.

## 2. Invariants & Prohibitions
- **NO Direct Push to `main`:** Always push to a working branch (`git push -u origin <branch>`) and open a PR targeting `main` (unless the user explicitly approves merging into `main` after commit).
- **Post-Commit `main` Merge Prompt:** Immediately after completing a commit on a working branch, MUST ask the user whether they want to merge that branch into `main`. Only proceed to merge into `main` after explicit user confirmation.
- **NO Destructive Git:** NEVER run `git reset --hard`, `git checkout -B` over active branches, `git clean -fd`, force-push, or `git stash drop`.
- **Selective Staging:** Stage explicit file paths (`git add <file>...`). NEVER blind `git add .`.
- **No Sensitive/Build Artifacts:** NEVER commit `.env`, secrets, `node_modules/`, `dist/`, or `vendor/`.
- **No Unrequested Git Mutations:** Do NOT commit or push unless explicitly instructed by the user.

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
