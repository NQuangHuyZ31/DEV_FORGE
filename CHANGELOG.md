# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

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
