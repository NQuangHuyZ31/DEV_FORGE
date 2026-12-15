# Complexity & Library-First Rules

## Core Principle

Implement the simplest correct solution that satisfies current requirements, leveraging existing libraries or vetted packages instead of reinventing from scratch.

## MUST

- **Library-First:** Check installed packages (`antd`, `@ant-design/icons`, `axios`, Laravel built-ins) and standard Web/PHP APIs first. For non-trivial problems, propose adding a reputable package in **Plan** rather than hand-coding complex parsers/widgets.
- Follow KISS, YAGNI, DRY, and pragmatic SOLID.
- Reuse existing `Core` components, services, and helpers before creating new ones.
- Justify every new dependency, abstraction, or architectural layer in the Plan.
- Review and remove dead or unnecessary code before completion.

## NEVER

- Write custom boilerplate from scratch when a standard library or installed package already solves the problem cleanly.
- Create one class per method or mechanical interfaces where no polymorphism/DI boundary is needed (outside Laravel's Repository Interface convention).
- Introduce speculative factories, managers, wrappers, or DTOs.
- Split simple logic across multiple files without a concrete benefit.
- Build hypothetical future functionality or refactor unrelated code.

## Strict DRY & No Code Duplication (Frontend & Backend)

- **Rule of Two:** NEVER copy-paste or duplicate logic across 2+ places (within the same file, across tabs/handlers, or across modules). Extract a shared helper, data-driven config/loop, component, hook, or trait instead.
- **Frontend (`src/`):**
  - Deduplicate repeated JSX blocks (forms, cards, toolbars, table columns) into parameterized components or `configs/*.ts` + `.map()`.
  - Deduplicate repeated state/API/effect logic into `hooks/use*.ts` (or `src/core/` when shared by 2+ tools).
- **Backend (`backend/modules/`):**
  - Deduplicate repeated HTTP responses, query scoping, ownership checks, or validation rules via `BaseController`, `BaseRepository`, `ApiResponseTrait`, FormRequests, or shared `Core` traits/services.
  - Keep `Core` free of domain-specific business logic; promote only truly generic, cross-module code.

## Before Creating a New Component or Utility

Ask:
1. Does an installed library or standard API already provide this?
2. Can an existing `Core` component or helper handle this?
3. If a new package is needed, is it lightweight, typed, and well-maintained?
4. Does the new code belong in a specific tool/feature module or in `Core` (used by 2+ modules)?

**Quality means correctness, clarity, and maintainability — not the amount of custom code written.**
