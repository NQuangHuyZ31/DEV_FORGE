# Frontend Engineering Rules (React 19 + TypeScript + Ant Design 6)

Scope: `frontend/src/` (currently root `src/` prior to `frontend/` migration). Read when creating or editing frontend code.

## 1. Modular Architecture (`Core` + Tool Modules)
- **Module `Core` (`src/core/`):**
  - Consolidates all shared system UI, layout, hooks, HTTP client, types, and generic utilities (`src/core/components/`, `src/core/hooks/`, `src/core/services/http/`, `src/core/types/`, `src/core/utils/`).
  - Contains only system-level UI, layout, HTTP client, and generic helpers used by 2+ tool modules.
  - **Invariant:** `Core` MUST NOT import from `src/tools/*` or contain tool-specific business logic.
- **Tool Modules (`src/tools/<tool-name>/`):**
  - Each tool is an independent module owning its route (`route.tsx`), entry component (`<Name>Tool.tsx`), sub-components (`components/`), local hooks (`hooks/`), tool-specific types/configs/utils (`types/`, `configs/`, `utils/`), and tests (`__tests__/`).
  - Register every tool in `src/tools/routes.ts` (derived into `src/tools/registry.ts` and typed via `src/core/types/tools.ts`).
  - **Invariant:** Tool modules MUST NOT cross-import each other's internals; share reusable pieces via `Core`.
- **Strict 150-Line Limit (Hard Invariant):** Non-test `.ts` and `.tsx` source files MUST NOT exceed 150 lines. Decompose approaching ~120–130 lines into:
  1. Static configs/presets/columns → `configs/*.ts`
  2. Complex state & side effects → `hooks/use*.ts`
  3. Sub-sections/modals/tabs → `components/*.tsx`
  4. Pure data transformations → `utils/*.ts`
- **Static Configs & Constants Placement:**
  - Place tool-specific static arrays, presets, select options, lookup maps, and table column definitions (e.g., `WORLD_TIMEZONES`, `REGEX_PRESETS`, `SAMPLE_JSON`) in `src/tools/<tool-name>/configs/*.ts` — NOT inside `.tsx` components or `utils/*.ts` logic files.
  - Place system-wide or cross-module (2+ tools) static configs/constants in `src/core/configs/*.ts`.
  - Keep `utils/*.ts` strictly for pure functions/transformations and `*.tsx` for UI rendering.

## 2. Library-First Principle
- Before writing custom parsers, formatters, editors, validators, or UI widgets from scratch:
  1. Check installed libraries (`antd`, `@ant-design/icons`, `axios`) and standard Web APIs (`crypto`, `URL`, `Intl`, `TextEncoder`).
  2. For non-trivial problems (code/JSON editor, diff viewer, YAML/XML/JWT/Cron parser, QR code, Markdown), evaluate and propose a reputable, well-typed npm package in the **Plan** step before `npm install`.

## 3. TypeScript Invariants
- **No `any`:** New or modified code MUST NOT introduce `any`. Use explicit interfaces, generics, or `unknown` with narrowing.
- **Type Placement:** Shared types go in `src/core/types/`; tool-local types stay inside `src/tools/<tool-name>/types/`.
- **Component Props:** Declare an explicit typed interface for every component's props.

## 4. UI, CSS, Language & Ant Design Standards
- **Bilingual i18n (EN + VI):** All user-facing web UI text (titles, buttons, labels, placeholders, toasts, errors, empty states) MUST support both English (`en`, default) and Vietnamese (`vi`) via `src/core/i18n/` (`react-i18next`) + Ant Design `en_US` / `vi_VN` locale. Keep `en` and `vi` dictionaries in sync.
- **Design System:** Use Ant Design v6 components and theme tokens (`theme.useToken()`); avoid hardcoded light/dark colors that break theme switching.
- **CSS & Tailwind CSS:**
  - Use **Tailwind CSS** utility classes (with responsive prefixes `sm:`, `md:`, `lg:`, `xl:`) for layout, flex/grid, spacing, and responsive styling instead of adding scattered custom CSS classes.
  - **Ant Design Coexistence:** Ensure Tailwind's preflight/reset does not override Ant Design v6 component styles (use proper CSS `@layer` ordering or disable conflicting preflight when configuring Tailwind). Avoid `!important`.
  - **Theme-Safe Colors:** Use `theme.useToken()` or theme CSS variables for colors; avoid hardcoded light/dark Tailwind color utilities (e.g., `bg-white`, `text-black`) that break dark/light theme switching.
  - **Minimal Global CSS:** Keep `index.css` minimal (base resets, theme CSS variables, and shared utilities like `.monospace-editor`).
- **Responsive Design (Mandatory):** Every layout, page, and tool module MUST work cleanly across mobile (`< 768px`), tablet (`768px–1024px`), and desktop (`> 1024px`) viewports with no horizontal page overflow.
  - Use Ant Design v6 responsive primitives (`Row`/`Col` with `xs`/`sm`/`md`/`lg`/`xl` breakpoints, `Grid.useBreakpoint()`, `Space wrap`, and collapsible `Drawer`/`Sider` navigation on small screens) and/or Tailwind responsive utilities.
  - Avoid fixed pixel widths/heights that clip content on narrow screens; use flexible sizing (`width: 100%`, `maxWidth`, `flex-wrap`) and `overflow-x: auto` for code, JSON, and table containers.
- **Reuse `Core` Components:** Always check `src/core/components/common/` (`ToolHeader`, `CopyButton`, `StatusBadge`, `CorsInfoModal`), `src/core/utils/`, `src/core/hooks/`, and `src/core/services/http/` before creating new shared UI or HTTP helpers.

## 5. Imports & Linting
- **Path Alias:** Always use `@/` (mapped to `./src/`) for cross-directory imports (e.g., `@/core/components/common/CopyButton`, `@/core/services/http/http-client`). Sibling relative imports (`./`) are allowed within the same module. Avoid `../../` or deeper.
- **Hooks & Exports:** Satisfy `oxlint` rules (`react/rules-of-hooks`, `react/only-export-components`, `noUnusedLocals`, `noUnusedParameters`, `erasableSyntaxOnly`).

## 6. Frontend API & State Rules (Axios + Redux Toolkit Thunk & Slice)
- **Axios HTTP Transport:** All backend and external API calls MUST use `axios` via the shared `Core` HTTP layer (`src/core/services/http/`, configured with `VITE_API_BASE_URL` and shared interceptors/error mapping). NEVER use raw `fetch()` or ad-hoc `axios.create()` inside components.
- **Thunk & Slice Architecture (`@reduxjs/toolkit` + `react-redux`):**
  - **Store Layout:**
    - System-wide/shared store and typed hooks: `src/core/store/` (`store.ts`, `hooks.ts` exporting `useAppDispatch`/`useAppSelector`, and shared slices).
    - Tool-local slices and async thunks: `src/tools/<tool-name>/store/` (`<name>Slice.ts`, `<name>Thunks.ts`).
  - **Async API Flows (`createAsyncThunk`):** Wrap `src/tools/<tool-name>/services/*.ts` Axios calls inside `createAsyncThunk` (with `rejectWithValue` for typed error messages). Handle `pending` / `fulfilled` / `rejected` (`loading`, `error`, `data`) centrally in the slice's `extraReducers`.
  - **Minimize `useState` (Slice-First State):**
    - Avoid scattering multiple `useState` calls inside components or hooks for API data, loading/error flags, filters, pagination, selections, or state shared across child components — move them into a `slice`.
    - Reserve `useState` strictly for tiny, ephemeral UI-only state (e.g., single modal/drawer visibility, unsubmitted draft input, hover/focus).
  - **Rollout & Library Rule:** Before adding the first slice/thunk in code, propose installing `@reduxjs/toolkit` + `react-redux` in the **Plan** step. Apply to new API modules/features and targeted refactors without forcing unrelated bulk rewrites of existing legacy hooks.
