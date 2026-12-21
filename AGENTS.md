# AGENTS.md — Engineering Rules

**Scope:** Entire DevForge repository (Frontend SPA + upcoming Laravel PHP Backend).

**Core Workflow (7 Steps):** `Define → Explore → Plan → Implement → Verify → Review → Ship`

`MUST` / `NEVER` = mandatory. `SHOULD` = recommended.

---

## 1. Project Context

| Area | Path | Stack |
|---|---|---|
| Frontend SPA | `frontend/src/` *(currently root `src/` prior to migration)* | React 19, TypeScript, Vite 8, Ant Design 6, Axios, Vitest, oxlint |
| Backend API *(planned/integrated)* | `backend/` (`backend/modules/`) | PHP 8.3+, Laravel, PHPUnit/Pest |

### Modular Architecture (`Core` + Feature/Tool Modules)

- **Module `Core` (Shared System Layer):**
  - Frontend: `src/core/` (`components/common/`, `components/layout/`, `hooks/`, `services/http/`, `types/`, `utils/`).
  - Backend: `modules/Core/` (`BaseController`, `BaseRepository`, `ApiResponseTrait`, `ApiFormRequest`, `ModuleServiceProvider`, shared middleware/traits).
  - **Rule:** `Core` MUST NOT import from any tool or feature module. Promote code to `Core` only when used by the system or 2+ modules.
- **Tool / Feature Modules:**
  - Frontend: Each tool is an independent module under `src/tools/<tool-name>/`, owning its `route.tsx`, components, hooks, utils, and tests, registered via `src/tools/routes.ts` and `src/tools/registry.ts`.
  - Backend: Each domain feature is an independent module under `modules/<ModuleName>/` following strict 3-layer `Controller → Service → Repository`.
  - **Rule:** Tool/feature modules MUST NOT cross-import each other's internals; share via `Core`.

### Domain Rules

Read only rules relevant to the task:

| Domain | Rule |
|---|---|
| Architecture (FE/BE Split) | `.agents/rules/architecture.md` |
| Frontend | `.agents/rules/frontend.md` |
| Backend | `.agents/rules/backend.md` |
| Database | `.agents/rules/database.md` |
| Testing | `.agents/rules/testing.md` |
| Security & Browser | `.agents/rules/security-and-browser.md` |
| Simplicity & Library-First | `.agents/rules/complexity.md` |
| Performance & Diagnostics | `.agents/rules/performance.md` |
| Git & Release | `.agents/rules/git-workflow.md` |
| Release & Deploy | `.agents/rules/release-and-deploy.md` |
| Docs Sync | `.agents/rules/agents.md` |

---

## 2. Mandatory 7-Step Workflow

Every task MUST follow this sequence:

| Step | Deliverable | Rules |
|---|---|---|
| **1. Define** | *Accepted specification* | Clarify requirements, scope, acceptance criteria, and constraints. |
| **2. Explore** | *Context map* | Read-only inspection: check `git status` & current branch, locate affected modules, **read `Core` (`src/core/`, `backend/modules/Core/`) first** to reuse existing components/services/helpers, and evaluate existing/candidate libraries (Library-First). **NEVER modify files during Define/Explore.** If unrelated uncommitted changes exist, STOP and ask. |
| **3. Plan** | *Reviewed plan* | Present a proportional plan with: **Objective, Current State, Solution, `REUSE / EXTEND / CREATE` & `Core` Promotion check** (promote new code to `Core` when generic and used by the system or 2+ modules), **Files (Create/Modify/Delete), Libraries/Abstractions & Justification, Risks, Verification**. **STOP and wait for explicit user approval.** A task request or silence is NOT approval. |
| **4. Implement** | *Reviewable diff* | Switch to the target category branch if needed. Implement strictly within the approved scope, applying modular boundaries and Library-First. If unexpected scope changes arise, STOP and request approval. |
| **5. Verify** | *Test evidence* | Write/update unit & component tests; run applicable quality gates (`npm run lint`, `npm run build`, and affected-only tests via `npx vitest run <affected>` / `php artisan test --filter <Affected>`). Run full test suite only for releases, shared `Core`/config changes, or explicit user request. |
| **6. Review** | *Approved change* | Inspect complete `git diff` for correctness, security, complexity, and module boundaries; remove dead code; sync `README.md` and `DEVFORGE.md` if applicable; present changes for user review. |
| **7. Ship** | *Release evidence* | Report implementation summary, files changed, reused/installed libraries, test evidence, and doc status. Follow `.agents/rules/git-workflow.md` to sync `origin/main`, commit, push, merge into `main`, and sync clean worktrees. Only tag releases or deploy when explicitly requested (`.agents/rules/release-and-deploy.md`). |

---

## 3. Universal Engineering Principles

- **Library-First:** Prefer existing installed packages (`antd`, `@ant-design/icons`, `axios`, Laravel built-ins) or standard Web/PHP APIs over writing custom utilities from scratch. For non-trivial capabilities (parsers, editors, diff, JWT, cron, QR, etc.), propose adding a reputable, well-typed package in the **Plan** step before installing.
- **KISS, YAGNI, DRY, Pragmatic SOLID, Minimal Change.**
- Do not create unnecessary classes, interfaces, DTOs, factories, or abstraction layers.
- Do not refactor unrelated code.
- **UI Language (Bilingual i18n):** All user-facing web UI text MUST support both English (`en`, default) and Vietnamese (`vi`) via `src/core/i18n/` keys (no hardcoded single-language UI strings in new/modified code).

---

## 4. Quality Gates

**During development & pre-merge gate (affected files/modules only):**
```powershell
# Frontend (from repo root, only when frontend files changed)
npm run lint
npm run build
npx vitest run <affected-test-file-or-dir>   # or: npx vitest related --run <changed-files>

# Backend (from backend/, only when backend files changed)
php artisan test --filter <AffectedTestOrModule>   # or: php artisan test <path-to-test-file>
```

**Full suite (`npm test` / `php artisan test`):** Run ONLY when preparing a release/tag/deploy, changing shared `Core` or global config (`src/core/`, `modules/Core/`, `package.json`, `vite.config.ts`, `tsconfig*.json`), or explicitly requested by the user.

Run only applicable checks (skip build/test for docs/rules-only edits). Report actual observed results, never assumptions.
