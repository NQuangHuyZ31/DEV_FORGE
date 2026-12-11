---
name: devforge-module-scaffolder
description: Scaffolds a new DevForge module for Frontend (src/tools/<tool-name>/) or Backend (Laravel modules/<ModuleName>/) following Core + modular boundaries.
---

# DevForge Module Scaffolder Skill

Use this skill when adding a new Developer Tool module on the Frontend or a new Laravel feature module on the Backend.

Rules: `.agents/rules/frontend.md` | `.agents/rules/backend.md` | `.agents/rules/testing.md`

---

## 1. Frontend Tool Module (`src/tools/<tool-name>/`)

### Directory Structure
```text
src/tools/<tool-name>/
├── <Name>Tool.tsx           # Entry component (<= 150 lines)
├── components/              # Sub-components, tabs, modals (each <= 150 lines)
├── hooks/                   # Optional custom hooks (use*.ts)
├── configs/                 # Static options, presets, column definitions
├── utils/                   # Tool-specific pure logic (if not promoted to Core)
└── __tests__/               # Unit & component tests (*.test.ts / *.test.tsx)
```

### Scaffolding Checklist (Frontend)
1. **Library-First Check:** Check `antd`, `@ant-design/icons`, `axios`, Web APIs, or propose an npm package in **Plan** before writing custom parsers/editors.
2. **Core Reuse:** Reuse `CopyButton`, `StatusBadge`, `CorsInfoModal`, `http-client`, etc. from `Core`.
3. **Register Tool:**
   - Add `<tool-id>` to `ToolId` union in `src/types/tools.ts`.
   - Add `ToolMetadata` entry in `src/tools/registry.ts` (English name, description, tags, icon, category).
   - Wire lazy/direct rendering in `src/components/layout/AppLayout.tsx` (or tool router).
4. **Tests & Quality Gates:** Add tests in `__tests__/` and run `npm run lint`, `npm run build`, `npm test`.

---

## 2. Backend Feature Module (`modules/<ModuleName>/`, Laravel)

### Directory Structure
```text
modules/<ModuleName>/
├── composer.json
├── database/migrations/
├── routes/api.php
└── src/
    ├── Http/Controllers/    # Extends Modules\Core\Http\Controllers\BaseController
    ├── Http/Requests/       # FormRequest validation
    ├── Models/              # Explicit $fillable, $casts, $hidden
    ├── Providers/           # Binds <Model>RepositoryInterface -> <Model>Repository
    ├── Repositories/
    │   └── Interfaces/
    ├── Resources/           # API Resources
    └── Services/            # Business logic, DB::transaction(), depends only on Interfaces
```

### Scaffolding Checklist (Backend)
1. **Migration & Model:** Additive migration; explicit `$fillable` & `$casts`.
2. **Repository & Interface:** Extend `BaseRepository`; bind in `<ModuleName>ServiceProvider`.
3. **Service:** Inject Repository Interface only (NO direct `Model::...` or `DB::table()`).
4. **FormRequest, Resource & Controller:** Extend `BaseController`; keep helper methods `protected`/`private`.
5. **Tests:** Add Feature & Unit tests and run `php artisan test --filter <ModuleName>`.
