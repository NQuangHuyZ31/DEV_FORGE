# Testing & Verification Rules

Scope: Frontend (`src/**/*.test.{ts,tsx}`) and Backend (`tests/**/*.php` when integrated).

## 1. Frontend Testing (Vitest + React Testing Library + jsdom)
- **Test Setup:** Configured in `vite.config.ts` and `src/test/setup.ts`.
- **Required Coverage:**
  - Every pure utility, parser, formatter, mapper, and HTTP service helper MUST have unit tests in `__tests__/*.test.ts`.
  - Interactive UI flows and state transitions SHOULD have component tests (`*.test.tsx`) using `@testing-library/react`.
- **Edge Cases:** Test empty/whitespace input, malformed syntax, Unicode/Vietnamese accents/emoji, `AbortController` cancellation, timeouts, and network/CORS error mapping.
- **Mocking:** Mock `axios`, `navigator.clipboard`, `crypto`, and timers cleanly (`vi.mock`, `vi.spyOn`); restore mocks after tests (`vi.restoreAllMocks()`).

## 2. Backend Testing (PHPUnit / Pest — when Laravel is integrated)
- Write **Feature tests** for API endpoints (status codes, validation errors, auth/permissions, JSON structure).
- Write **Unit tests** for isolated Service business logic (mocking Repository Interfaces).
- Run against isolated test DB (`:memory:` SQLite or dedicated test DB); never touch real data.

## 3. Quality Gate Enforcement (Affected Files/Modules Only)
- **Default Policy (Dev & Pre-Merge Gate):** NEVER run the full test suite by default (slow and consumes excessive tokens). Run tests **only for affected files or modules** (skip build/test runs for docs/rules-only changes):
  - Frontend (when frontend files changed): `npm run lint`, `npm run build`, and `npx vitest run <affected-test-file-or-dir>` (or `npx vitest related --run <changed-files>`).
  - Backend (when backend files changed): `php artisan test <path-to-test-file>` or `php artisan test --filter <AffectedTestOrModule>`.
- **Full Suite Exception:** Run full `npm test` / `php artisan test` **only** when:
  1. Preparing a **Release / Tag / Deploy** (`.agents/rules/release-and-deploy.md`),
  2. Modifying shared `Core` or global config (`src/core/`, `modules/Core/`, `package.json`, `vite.config.ts`, `tsconfig*.json`), or
  3. Explicitly requested by the user.
- **Rule-Compliance Audit:** Verify modified `.ts`/`.tsx` files are `<= 150` lines, `Core` does not import `src/tools/*`, tools do not cross-import each other, and `en`/`vi` i18n keys stay in sync.
