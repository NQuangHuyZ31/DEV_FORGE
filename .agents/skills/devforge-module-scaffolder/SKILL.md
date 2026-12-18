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
├── route.tsx                # ToolRouteModule metadata & lazy renderer
├── <Name>Tool.tsx           # Entry component (<= 150 lines)
├── components/              # Sub-components, tabs, modals (each <= 150 lines)
├── hooks/                   # Optional custom hooks (use*.ts, <= 150 lines)
├── configs/                 # Static options, presets, column definitions (<= 150 lines)
├── utils/                   # Tool-specific pure logic (<= 150 lines)
└── __tests__/               # Unit & component tests (*.test.ts / *.test.tsx)
```

### Scaffolding Checklist (Frontend)
1. **Library-First Check:** Check `antd`, `@ant-design/icons`, `axios`, Web APIs, or propose an npm package in **Plan** before writing custom parsers/editors.
2. **Core Reuse:** Reuse `CopyButton`, `StatusBadge`, `CorsInfoModal`, `http-client`, etc. from `Core`.
3. **Register Tool:**
   - Add `<tool-id>` to `ToolId` union in `src/core/types/tools.ts`.
   - Export `<name>Route` in `src/tools/<tool-name>/route.tsx` and register it in `src/tools/routes.ts`.
   - Register any new Ant Design icon in `src/core/components/layout/sidebarConfig.tsx` and add `en`/`vi` translations in `src/core/i18n/`.
4. **Tests & Quality Gates:** Add tests in `__tests__/` and run `npm run lint`, `npm run build`, and `npx vitest run src/tools/<tool-name>/`.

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
