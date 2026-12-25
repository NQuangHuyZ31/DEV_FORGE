# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.7.0] - 2026-12-25

### Added
- **Webhook Studio (`src/tools/webhook-studio/`, `backend/modules/Webhook/`):** Real-time incoming webhook inspector with filters, configurable mock responses & delays, request replay, Slack/Svix presets, HMAC-SHA256 signature debugger/sender, and persisted sent history.
- **AI Hub & Global Floating AI Chat (`src/tools/ai-hub/`, `backend/modules/Ai/`, `src/core/components/ai/`):** Multi-provider BYOK AI integration (Gemini, OpenAI, Claude, Groq, OpenRouter, Custom) with live model discovery, task routing, fallback, usage stats, and an animated workspace-wide SSE streaming AI chat widget.
- **Home Launcher Dashboard (`src/core/components/home/`):** Dedicated `/` launcher with search, pinned favorites (synced per-user in PostgreSQL + scoped storage), and recent tools.
- **Cloud Storage Explorer & Google Drive (`src/tools/cloud-storage/`, `backend/modules/Integrations/`):** Added Google Drive driver (including Shared with me & Computers virtual folders), dual-pane Cross-Cloud Explorer & Sync, Data & Storage overview, folder create/delete, file rename, and client direct-to-cloud copy/move/sync with progress.
- **Website Maintenance Mode (`backend/modules/Core/`, `src/core/components/maintenance/`):** Global maintenance screen with animated countdown and admin bypass/control modal.

### Changed
- Streamlined sidebar & Home launcher cards (removed redundant badges, unified per-user pin sync, added `ToolPageSkeleton` fallback).
- Optimized AntD/CodeMirror bundle splitting, deduplicated backend HTTP clients/controller handlers/config lists (`config/ai.php`, `config/integrations.php`), and extracted `WebhookChannelManager`.
- Improved mobile header/card responsiveness and migrated deprecated AntD v6 props.

### Fixed & Security
- Hardened Webhook Studio mock responses, endpoint quotas, replay headers, and cURL escaping; enforced HTTPS base URLs, disabled redirects, and hardened AI model validation.
- Fixed SSE markdown line breaks, Gemini inline system prompt fallback, maintenance mode initial flash, and S3 ACL fallback on cross-cloud transfers.

## [1.6.0] - 2026-12-24

### Added
- **Database Studio (`src/tools/database/`, `backend/modules/Database/`):** Connect to remote MySQL and PostgreSQL databases with encrypted credentials, inspect tables/columns, format & highlight SQL (`@codemirror/lang-sql`), browse query history, and run guarded read-only or write-enabled SQL queries with CSV/JSON export.
- **Ops Monitor & Alerts (`src/tools/ops-hub/`, `backend/modules/Integrations/`):** Website uptime & SSL certificate monitoring, Sentry issue triage with UI-configurable `@sentry/react` browser error capture, incoming Sentry webhook receiver, and Slack/Discord/Telegram webhook alerts with per-webhook event categories and auto-notification toggles.
- **Video Studio (`src/tools/video-studio/`):** Browser-based video trimmer/compressor, frame capture & contact sheets, filter/aspect editor, dual-engine GIF & Images-to-GIF maker (boomerang, reverse, captions, CapCut-style transitions, Web Worker encoding), WAV extractor, and FFmpeg WASM MP3/MP4 converter.
- **Deploy Hub Upgrades (`src/tools/deploy-hub/`):** Deploy GitHub repositories directly to Vercel, edit Vercel project build settings, and manage/import `.env` environment variables (CRUD + dotenv import modal).
- **Notes & Spreadsheets (`src/tools/notes/`):** Added rich-text/DOCX import-export and Excel-compatible spreadsheets with formula parsing and templates.

### Changed
- Replaced `ajv` with CSP-safe `@cfworker/json-schema` for JSON Schema validation in JSON Formatter.
- Self-hosted Inter and JetBrains Mono variable fonts and removed forced `vendor-antd`/`vendor-icons` chunks for cleaner route-level code splitting.
- Enforced `BaseRepository` query helpers, promoted `BaseController::handle`, centralized `Core` `SystemAlertTriggered` events, and refactored deploy drivers with `AbstractDeployDriver`.

### Fixed & Security
- Hardened Database Studio against PDO `LOCAL INFILE`, DSN injection, MySQL TLS enforcement, read-only transaction guards, IPv6 SSRF, and raw PDO error leakage; preserved PostgreSQL TLS SNI via `host` + `hostaddr`.
- Prevented browser password manager autofill on token, env, and DB credential inputs.
- Fixed Video Studio FFmpeg progress/abort handling, crop preview, silent `AudioContext` export, and layout sticky footer (`100dvh`).
- Updated `sitemap.xml`, `site.webmanifest`, `llms.txt`, and `.well-known/ard.json` for all new tools and routes.

## [1.5.0] - 2026-12-18

### Added
- **Image Studio (`src/tools/image-studio/`):** Browser Canvas studio for batch compress/convert, crop & filters, shape masks, custom frame creator, ICO favicon suite, Base64/SVG export, Pica Lanczos3 & lazy-loaded ONNX WebGPU/WASM AI Upscale (x2/x4) with tiling, worker pre-denoise, before/after compare slider + 1:1 inspect, and direct Cloud upload / auth-gated Saved Images with multi-select & bulk delete.
- **Integrations & Cloud Storage (`src/tools/integrations/`, `src/tools/cloud-storage/`, `backend/modules/Integrations/`):** Extensible integrations module featuring GitHub Cockpit (repo selector, branches, paginated commits/PRs, workflow actions) and Multi-Provider Cloud Storage (AWS S3 presigned & Cloudinary signed direct uploads).
- **DevOps, Linux, Cron & SSH Suite (`src/tools/devops-cli/`):** Linux chmod/command builder, Cron schedule builder, SSH key helper, and upgraded Docker Compose presets.
- **Bilingual EN/VI i18n (`src/core/i18n/`):** Complete English and Vietnamese translations across Core, Auth, modals, sidebar, and all tools with `LanguageSwitcher` and Ant Design locale sync.
- **URL Encoder QR Code Generator:** QR code submenu with PNG/SVG export (`src/tools/url-encoder/`).
- **API Client & Regex Upgrades:** Multi-level folders, multi-env profiles, Postman/DevForge import, dynamic variables, folder runner, form-data/binary file uploads, Laravel CORS proxy with SSRF protection, and Regex Tester cloud sync (`backend/modules/Regex/`).
- **SEO & Security Hardening:** Dynamic per-route SEO metadata, `robots.txt`, `sitemap.xml`, DevForge favicons/manifest, Auth/2FA rate throttling, CORS/SSRF hardening, and `vercel.json` CSP/security headers.

### Changed
- Split Integrations & Cloud Storage into dedicated sidebar blocks and decoupled `connectProvider` via `IntegrationConnectorManager`.
- Extracted shared Core helpers for cloud sync, auth checks, ownership queries, and `BaseRepository` query methods.
- Updated testing rules to run affected-only tests by default during development and pre-merge gates (full suite reserved for releases and `Core`/config changes).

### Fixed
- Image Studio memory/OOM prevention (debounced slider previews, stale Pica job cancellation, canvas cleanup), WASM fallback when WebGPU Clip fails, 1:1 mask bounds, multi-file dropzone batching, and SavedCloudImagesPanel card alignment.
- Auth-sync guest `localStorage` isolation on logout, dark/light theme class sync on `documentElement`, admin-only global theme preset selector, and mobile AntD card header wrapping.

## [1.4.0] - 2026-12-14

### Added
- **Laravel Backend API & Dynamic Module Routing:** Initialized `backend/` with PostgreSQL support, `Core` module package, and dynamic controller/route discovery.
- **Auth & Security Suite:** JWT authentication, user registration, Google OAuth, env-toggleable 2FA (`Input.OTP`), refresh token rotation, and automatic 401 retry (`backend/modules/Auth/`, `src/core/components/auth/`).
- **Theme Module:** Admin-managed global theme presets, local preview, intensity levels, and interactive Framer Motion / `canvas-confetti` effects (`backend/modules/Theme/`, `src/core/components/theme/`).
- **Docker & Infra Suite:** Dockerfile, Docker Compose, CLI, Nginx/Apache, Kubernetes, and CI/CD config generators (`src/tools/docker-infra/`).
- **Developer Notes & Folders:** Markdown editor (`CodeMirror`) with live sanitized preview and PostgreSQL cloud sync (`src/tools/notes/`, `backend/modules/Notes/`).
- **Tool Suite Upgrades:**
  - **JSON Formatter:** Submenu suite with CodeMirror 6, YAML/XML/CSV converters, TS/Zod/PHP codegen, JSONPath query, JSON repair, and schema validator.
  - **API Client:** Postman-style collections & folders with PostgreSQL cloud sync (`backend/modules/ApiClient/`), cURL import, codegen, history, environments, and response assertions.
  - **Base64:** Submenu views (`Text`, `File & Image`, `Hex Bytes`, `JWT & Basic Auth`) and shared import/export.
  - **UUID:** v1/v7/ULID/NanoID generator, timestamp inspector, and deterministic v3/v5 namespace generator.
  - **Timestamp & URL Encoder:** World timezones matrix, date math calculator, URL parser, query/UTM/QR builder, and batch/form encoding.
  - **Regex Tester:** Multi-block visual Quick Builder, split/batch testing, token explainer, and multi-language codegen.

### Changed
- Consolidated shared frontend modules into `src/core/`, adopted `react-router-dom` per-tool routing with lazy loading and Rolldown vendor code splitting, and removed deprecated API Explorer module.
- Enforced Tailwind CSS, static `configs/` placement, `BaseRepository` query rules, backend Library-First, and pre-work/auto-ship git workflows.

### Fixed
- Responsive layouts across API Client, sidebar submenus, and tool headers; CodeMirror light/dark theme sync; CORS/Vercel SPA routing; and 404/auth guard edge cases.

## [1.3.0] - 2026-12-11

### Added
- HTTP API Client tool with request builder, response viewer, and CORS proxy support (`src/tools/api-client/`).
- HTTP client service with request builder, response parsing, and error mapping (`src/services/http/`).
- Base64 encoder/decoder and Regex Tester developer tools (`src/tools/base64/`, `src/tools/regex-tester/`).
- `AppLayout`, header components, and global theme styles.
- Project engineering rules and skills under `.agents/rules/`, `.agents/skills/`, and `AGENTS.md` (architecture FE/BE split, git workflow, release & deploy, responsive frontend standard).

### Changed
- Enforced fixed category branches (`feature`, `fix`, `refactor`, `hotfix`, `test`, `chore`), post-commit `main` merge prompt, and tracked `.agents/` in Git.
