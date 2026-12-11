# Project Documentation & Git Safety Rules

## 1. Mandatory Documentation Maintenance

Whenever implementing, modifying, refactoring, or fixing a feature that changes behavior, architecture, modules, APIs, configuration, or setup, you MUST review and update both `README.md` and `DEVFORGE.md` when their documented content is affected.

Do not update documentation for trivial edits that have no impact on documented functionality, setup, or architecture.

### `README.md` Requirements (Developer & User-Facing)
Update relevant sections when applicable:
- Project overview and main features (tools, API cockpit, backend endpoints).
- Tech stack, prerequisites, and environment variables.
- Installation, development, build, and test commands.
- Directory structure and high-level architecture.

### `DEVFORGE.md` Requirements (Internal Project Summary)
Update relevant sections when applicable:
- Implemented features and current status.
- Module structure (`Core`, `src/tools/*`, `modules/*`), services, and key files.
- API endpoints, request/response contracts, authentication, and permissions.
- Database schema, migrations, relationships, and business rules.
- Dependencies, configuration, and known limitations.

### Documentation Workflow
1. Read existing `README.md` and `DEVFORGE.md` (if present) before editing.
2. Preserve existing structure, language, and formatting conventions.
3. Update existing sections instead of duplicating content; document only verified, implemented behavior.
4. If `DEVFORGE.md` does not exist yet and a significant feature/architecture change requires it, create it at the project root (note: `DEVFORGE.md` is currently listed in `.gitignore`).

### Completion Reporting
In the final **Ship** report, explicitly state the status of both files separately:
- `README.md`: Updated — *(brief summary)*, or Reviewed — no update required.
- `DEVFORGE.md`: Updated — *(brief summary)*, or Reviewed — no update required.

---

## 2. Git Operation Restrictions

- **Pre-Work Sync Exception:** At the start of a task, if the working tree is clean (`git status --short` empty), follow `.agents/rules/git-workflow.md` to `git fetch origin` and `git merge origin/main` before exploring/editing so you always work on the latest merged code.
- **Auto-Ship Exception:** Once an approved task is implemented and all Quality Gates pass, follow `.agents/rules/git-workflow.md` to sync `origin/main`, commit, push, merge into `main`, and sync clean worktrees.
- **Unfinished / Mid-Task Safety:** Do NOT commit or push partial/broken work that has not passed Quality Gates (`lint`, `build`, `test`).
- **Release & Deploy Safety:** NEVER bump versions, create/push release tags, or deploy to production unless explicitly requested by the user (`.agents/rules/release-and-deploy.md`).
- You may always use read-only Git commands (`git status`, `git diff`, `git log`, `git branch --show-current`) to inspect the repository.
