# Performance Measurement, Diagnostics & Optimization Rules

Scope: Frontend (`src/`), Backend (`backend/`), and heavy data/media processing tasks in DevForge.

## 1. Core Principle — Measure Before Optimizing
- **No Blind Optimization:** NEVER optimize or refactor for "performance" based on guesswork.
- **Baseline & Post-Change Measurement:** For any task involving performance optimization, latency/memory issues, large payloads, or heavy computation, measure and record a concrete baseline **before** editing and re-measure **after** editing (e.g., build chunk KB, execution duration in ms, SQL query count, or heap/object URL cleanup).
- **Proportionality:** Apply deep profiling only when working on performance-sensitive code, bottlenecks, heavy media/data processing, or when explicitly requested by the user.

## 2. Performance Diagnostics & Optimization Checklist

### Frontend (React 19 + Vite / Rolldown)
- **Bundle & Code-Splitting:**
  - Inspect `npm run build` output (`dist/assets/*`). Watch for chunks exceeding `500 kB` and keep heavy tools/libraries lazy-loaded via `React.lazy` + `Suspense` and split via `rolldownOptions`.
- **Render & Async Bottlenecks:**
  - Diagnose unnecessary re-renders, unmemoized expensive transformations, and missing debounce/throttle on high-frequency inputs (sliders, live search, editors).
  - Ensure async/HTTP flows cancel stale in-flight requests via `AbortController` and avoid state updates after unmount.
- **Memory & Heavy Computation:**
  - Offload heavy pixel, WASM/AI, or large-data processing to Web Workers when it would block the main UI thread.
  - Always revoke temporary `URL.createObjectURL(...)` handles and release large `HTMLCanvasElement` / typed array buffers when replaced or unmounted.

### Backend (Laravel + PostgreSQL)
- **Query & Database Bottlenecks:**
  - Diagnose N+1 queries (enforce eager loading `with(...)`), missing indexes on filter/sort/foreign-key columns, `SELECT *` on wide tables, and unpaginated list endpoints (use `paginate()` or bounded limits).
  - Cache repeated expensive lookups or external API responses where appropriate with explicit TTLs.
- **I/O, Payloads & Timeouts:**
  - Configure explicit HTTP timeouts on outbound requests (`Http::timeout(...)`).
  - Avoid proxying large binaries through PHP memory when direct/presigned uploads or streaming can be used.

## 3. Verification & Reporting
- When reporting a performance fix or optimization, state **observed before/after metrics** (exact ms, KB, query count, or memory behavior) rather than unverified claims such as "faster" or "optimized".
