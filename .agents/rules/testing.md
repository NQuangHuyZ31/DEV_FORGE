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

## 3. Quality Gate Enforcement (Filtered During Dev, Full Once Before Merge)
- **During Development / Iteration (Filtered Only):** Avoid running the full test suite repeatedly while coding or debugging (keeps logs concise and saves time/tokens). Run only targeted tests for affected files/modules:
  - Frontend: `npx vitest run <path-to-test-file-or-dir>`
  - Backend: `php artisan test --filter <TestName>`
- **Final Gate Before Merge / Ship (Run Once):** Run the full applicable Quality Gates **once** after implementation is complete (skip test runs for docs/rules-only changes):
  - Frontend (when frontend files changed): `npm run lint`, `npm run build`, `npm test`
  - Backend (when backend files changed): `php artisan test`
  - **Rule-Compliance Audit:** Verify modified `.ts`/`.tsx` files are `<= 150` lines, `Core` does not import `src/tools/*`, tools do not cross-import each other, and `en`/`vi` i18n keys stay in sync.
