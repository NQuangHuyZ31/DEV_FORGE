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

## 3. Quality Gate Enforcement
Before moving to **Review** / **Ship**, run and observe all applicable commands passing:
- `npm run lint` (`oxlint`)
- `npm run build` (`tsc -b && vite build`)
- `npm test` (`vitest run`)
- `php artisan test` (when backend is present)
