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

- Do NOT automatically run `git add`, `git commit`, `git push`, or any Git command that modifies repository history or pushes to a remote.
- Do NOT stage files or create commits automatically after implementing features, fixing bugs, or updating docs.
- Leave all changes in the working tree for the user to review during the **Review** step.
- You may use read-only Git commands (`git status`, `git diff`, `git log`, `git branch --show-current`) to inspect the repository.
- Only perform Git state-modifying operations when the user explicitly requests that specific operation.
