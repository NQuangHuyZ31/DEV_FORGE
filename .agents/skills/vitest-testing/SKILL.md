---
name: vitest-testing
description: Guide for writing Vitest and React Testing Library unit/component tests in DevForge.
---

# Vitest & React Testing Library Skill

Use this skill during **Verify** when writing or debugging tests in `src/**/__tests__/`.

Rules: `.agents/rules/testing.md`

---

## 1. Conventions
- Setup file: `src/test/setup.ts` (`@testing-library/jest-dom` matchers available).
- Test environment: `jsdom` (configured in `vite.config.ts`).
- File naming:
  - Pure logic / services: `__tests__/<name>.test.ts`
  - React components: `__tests__/<ComponentName>.test.tsx`

## 2. Checklist for High-Quality Tests
1. **Pure Logic:** Test normal cases, empty/whitespace input, malformed syntax, Unicode/Vietnamese/emoji, and boundary values.
2. **HTTP & Async:** Mock `axios` cleanly; test `AbortController` cancellation, timeouts, and error mapping.
3. **Browser APIs:** Mock `navigator.clipboard.writeText`, `URL.createObjectURL`, or `crypto` when testing components that call them, and restore with `vi.restoreAllMocks()`.
4. **UI Interactions:** Query by accessible roles/labels (`getByRole`, `getByLabelText`, `getByPlaceholderText`) rather than brittle CSS classes.

## 3. Commands
```powershell
# Run tests for a single file or affected module (default)
npx vitest run src/core/utils/__tests__/json.test.ts
npx vitest related --run <changed-source-files>

# Watch mode during development
npm run test:watch

# Full suite (only for releases, shared Core/config changes, or explicit request)
npm test
```
