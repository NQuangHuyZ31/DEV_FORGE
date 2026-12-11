# Security, Browser & API Safety Rules

Scope: Frontend client-side execution, Vite CORS proxy (`vite.config.ts`), and Laravel API backend.

## 1. Client-Side Security
- **No Unsafe Code Execution:** NEVER use `eval()`, `new Function()`, or unescaped `dangerouslySetInnerHTML` on user-supplied data.
- **Secret Hygiene:** Do NOT persist sensitive auth tokens, API keys, or credentials to `localStorage` by default unless explicitly required and clearly disclosed to the user.
- **ReDoS Awareness:** Avoid vulnerable nested-quantifier regexes in built-in presets; handle invalid or runaway regex inputs safely.
- **CORS Proxy Safety:** When extending `/api/proxy` (`vite.config.ts`) or a backend proxy endpoint, strip hop-by-hop/sensitive headers (`host`, `origin`, `referer`, cookies) and validate target URLs (block `file://`, invalid schemes, or SSRF to private metadata endpoints in production).

## 2. Browser Performance & Lifecycle
- **Payload Guards:** Enforce safe size limits (e.g., 5MB response cap) and truncation/warning for huge payloads so the browser tab never freezes.
- **Resource Cleanup:** Always revoke `URL.createObjectURL(...)` after use, abort in-flight requests via `AbortController` on unmount/cancel, and clear timers/intervals.
- **Debouncing:** Debounce heavy real-time transformations (JSON formatting, regex matching) on large inputs.

## 3. Backend API Security (Laravel)
- Enforce authentication (`Sanctum`) and authorization policies/gates on protected endpoints.
- Never return stack traces, `.env` values, or raw internal exceptions in production JSON responses.
- Use rate limiting (`throttle`) on proxy, auth, and compute-heavy endpoints.
