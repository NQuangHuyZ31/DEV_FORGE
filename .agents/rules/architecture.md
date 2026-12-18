# Repository Architecture Rules (Separated Frontend & Backend + Modular Core)

Scope: Entire DevForge repository structure and cross-boundary rules between `frontend/` and `backend/`.

## 1. Two-Part Workspace Separation
DevForge MUST be organized into two independent top-level directories at the repository root:

```text
DevForge/
├── frontend/                 # React 19 + TypeScript + Vite SPA (package.json)
│   └── src/
│       ├── core/             # Shared Core (components/, hooks/, services/http/, types/, utils/)
│       └── tools/
│           └── <tool-name>/  # Independent frontend tool module
└── backend/                  # PHP 8.3+ / Laravel API (composer.json)
    └── modules/
        ├── Core/             # Shared BaseController, BaseRepository, ApiResponseTrait, middleware
        └── <ModuleName>/     # Independent backend feature module (Controller -> Service -> Repository)
```

> **Transition Note:** Until a dedicated migration task moves the current root SPA into `frontend/`, the active frontend source remains at the repository root (`src/`, `package.json`, `vite.config.ts`). All new rules apply to the `frontend/` and `backend/` split as the target architecture.

## 2. Strict Frontend / Backend Isolation
- **Independent Dependencies & Tooling:** `frontend/` owns its own `package.json`, `vite.config.ts`, `tsconfig*.json`, and `node_modules/`. `backend/` owns its own `composer.json`, `.env`, and `vendor/`.
- **API-Only Communication:** `frontend/` and `backend/` MUST communicate exclusively via documented HTTP/JSON API contracts (and `VITE_API_BASE_URL` configuration).
- **No Cross-Boundary Imports:** NEVER import files, types, configs, or helpers directly across `frontend/` and `backend/`.
- **Independent Build & Test Gates:**
  - Frontend: `npm run lint`, `npm run build`, `npx vitest run <affected-test-file-or-dir>` (run inside `frontend/`, or repo root prior to migration; full `npm test` only for release or `Core`/config changes).
  - Backend: `php artisan test --filter <AffectedTestOrModule>` (run inside `backend/`; full `php artisan test` only for release or `Core`/config changes).

## 3. Modular Structure Within Both Sides

### Frontend (`Core` + Tool Modules)
- **`Core` Layer (`src/core/`):** `components/common/`, `components/layout/`, `hooks/`, `services/http/`, `types/`, `utils/`. MUST NOT import from `tools/*`.
- **Tool Modules (`tools/<tool-name>/`):** Self-contained per tool (`route.tsx`, `components/`, `hooks/`, `utils/`, `__tests__/`); registered via `tools/routes.ts`, `tools/registry.ts`, and `core/types/tools.ts`. MUST NOT cross-import other tool modules' internals.
- See `.agents/rules/frontend.md` for full frontend rules.

### Backend (`Core` + Feature Modules)
- **`Core` Module (`modules/Core/`):** Shared `BaseController`, `BaseRepository`, `ApiResponseTrait`, shared middleware/traits. MUST NOT import from domain feature modules.
- **Feature Modules (`modules/<ModuleName>/`):** Independent domain modules following strict 3-layer `Controller → Service → Repository`. MUST NOT couple tightly to other feature modules' internals; communicate via `Core` contracts or service interfaces.
- See `.agents/rules/backend.md` for full backend rules.
