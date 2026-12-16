---
name: core-reusability-promoter
description: Enforces code reusability, Library-First checks, REUSE/EXTEND/CREATE strategy, and Core module promotion across DevForge.
---

# Code Reusability & Core Promotion Skill

Use this skill during **Explore** and **Plan** before creating or modifying UI components, hooks, utils, HTTP services, or backend modules.

Rules: `.agents/rules/frontend.md` | `.agents/rules/backend.md` | `.agents/rules/complexity.md`

---

## 1. Step-by-Step Analysis Workflow

1. **Check Libraries First (Library-First):**
   - Check `package.json` (`antd`, `@ant-design/icons`, `axios`) or `composer.json` (Laravel built-ins / installed packages) and standard Web/PHP APIs.
   - If a non-trivial capability is needed, evaluate a reputable package instead of writing custom logic from scratch.
2. **Search `Core` & Existing Modules:**
   - Frontend `Core`: `src/core/components/common/`, `src/core/components/layout/`, `src/core/services/http/`, `src/core/types/`, `src/core/utils/`, `src/core/i18n/`.
   - Backend `Core`: `backend/modules/Core/`.
   - Search existing tools (`src/tools/*`) or backend modules (`modules/*`) for similar patterns.
3. **Select Strategy:**
   - **REUSE:** Existing library or `Core` component satisfies requirements as-is.
   - **EXTEND:** Existing `Core` component/service covers the need via optional props/parameters (verify no regressions for existing consumers).
   - **CREATE:** Novel requirement only. Keep tool-specific code inside `src/tools/<tool-name>/` (or `modules/<ModuleName>/`).
4. **Core Promotion:**
   - Promote to `Core` ONLY when generic and needed by the system or 2+ modules.
   - `Core` MUST NOT import from any tool or feature module.

---

## 2. Shared Component Invariants

- Single responsibility, configurable via props/options, zero tool-specific business logic.
- Strict TypeScript types (no `any`) on Frontend; strict interface contracts on Backend.
- Bilingual `en` + `vi` i18n keys via `src/core/i18n/`.
- All non-test `.ts`/`.tsx` files `<= 150` lines.

---

## 3. Pre-Completion Checklist

- No duplicate utilities or UI widgets were introduced.
- Existing consumers of modified `Core` code still pass all tests.
- Report discovered, reused/extended, and newly created modules/packages in the **Ship** summary.
