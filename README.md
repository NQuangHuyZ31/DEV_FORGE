# DevForge

> **DevForge** is a fullstack Developer Utilities & API Cockpit combining fast, privacy-first in-browser developer tools with a modular **Laravel 12 + PostgreSQL** backend for authentication, cloud-synced API collections, developer notes, regex presets, integrations, deployments, and admin-managed themes.

[![React](https://img.shields.io/badge/React-19-blue.svg)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-7-blue.svg)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8-purple.svg)](https://vite.dev/)
[![Ant Design](https://img.shields.io/badge/Ant%20Design-6-1677ff.svg)](https://ant.design/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4-06b6d4.svg)](https://tailwindcss.com/)
[![Laravel](https://img.shields.io/badge/Laravel-12%20(PHP%208.3%2B)-ff2d20.svg)](https://laravel.com/)
[![Vitest](https://img.shields.io/badge/Vitest-264%20passed-brightgreen.svg)](https://vitest.dev/)
[![PHPUnit](https://img.shields.io/badge/PHPUnit-61%20passed-brightgreen.svg)](https://phpunit.de/)
[![Version](https://img.shields.io/badge/Version-1.7.0-blue.svg)](./CHANGELOG.md)

---

## Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Security & CORS Handling](#security--cors-handling)
- [Changelog](#changelog)

---

## Overview

DevForge is organized into two cleanly separated parts with modular **Core + Feature/Tool** architecture on both sides:

- **Frontend SPA (`src/`):** React 19 + TypeScript + Vite 8 + Ant Design 6 + Tailwind CSS 4 + Redux Toolkit (thunks & slices). Data utilities execute locally in the browser for instant feedback, with lazy-loaded tool routes and Rolldown vendor chunk splitting.
- **Backend API (`backend/`):** PHP 8.3+ / Laravel 12 + PostgreSQL using modular packages (`modules/Core/`, `modules/Auth/`, `modules/Ai/`, `modules/ApiClient/`, `modules/Database/`, `modules/Integrations/`, `modules/Notes/`, `modules/Regex/`, `modules/Theme/`, `modules/Webhook/`) and strict `Controller → Service → Repository` layering.

---

## Key Features

### 1. Data & Developer Utilities
- **JSON Formatter & Validator (`F-01`):** CodeMirror 6 editor with 2/4-space & minify formatting, RFC 8259 syntax validation (line/column error reporting), auto-format, interactive Tree inspector with JSONPath copy, JSONPath query, YAML/XML/CSV conversion, TypeScript/Zod/PHP codegen, JSON repair, JSON Schema validation, structural diff, and `.json` import/export.
- **Base64 Multi-Format Suite (`F-02`):** UTF-8 safe Text/String encode & decode, Base64URL (RFC 4648 §5) with padding & line-wrap options, Hex Bytes ↔ Base64 conversion, File/Image Data URL generator & previewer, JWT & Basic Auth inspector, and shared file import/export.
- **UUID & Modern ID Suite (`F-03`):** Batch generator (1–100) for UUID v1/v4/v7, ULID, NanoID, NIL, and MAX; Validator & Inspector with embedded timestamp decoding; deterministic Namespace UUID v3/v5 generator.
- **Timestamp Converter (`F-04`):** Unix epoch (seconds/ms) ↔ UTC, ISO 8601, Local, and relative time converter; World Timezones matrix; Date math & diff calculator.
- **URL Encoder / Decoder (`F-05`):** Component (`encodeURIComponent`) and Full URL (`encodeURI`) modes, URL parser, query parameter builder, UTM & QR code builder, and batch/form encoding.
- **Regex Tester & Builder (`F-15`):** Real-time regex testing (`g`, `i`, `m`, `s`, `u` flags), match highlighting, capture/named groups, substitution playground, split & batch test tabs, multi-block visual Quick Builder, token explainer, and multi-language codegen.
- **Docker & Infra / DevOps CLI Suites:** Generators for `Dockerfile`, `docker-compose.yml`, Docker CLI, Nginx/Apache, Kubernetes, CI/CD, Linux chmod, Cron, and SSH keys with editable outputs (`Edit` / `Done` / `Reset`) and bilingual EN/VI support (`src/tools/docker-infra/`, `src/tools/devops-cli/`).
- **Image Studio (`src/tools/image-studio/`):** Browser Canvas & ONNX WebGPU/WASM AI Upscale (x2/x4) studio for batch compression, crop/filters, shape masks, custom frames, ICO favicons, sticky preview, before/after comparison, direct cloud image gallery with multi-select/bulk delete, and full EN/VI i18n.
- **Video Studio (`src/tools/video-studio/`):** Client-side video trimmer/compressor, frame capture & contact sheets, filter/aspect editor, dual-engine GIF & Images-to-GIF maker (boomerang, reverse, captions, transitions, Web Worker encoding), WAV extractor, and FFmpeg WASM MP3/MP4 converter.
- **Database Studio (`F-18`, `src/tools/database/`, `backend/modules/Database/`):** Connect to remote MySQL & PostgreSQL databases with encrypted credentials, inspect tables/columns, format & highlight SQL (`@codemirror/lang-sql`), browse query history, and run guarded read-only or write-enabled SQL queries with CSV/JSON export.
- **Integrations, Cloud Storage, Deploy Hub & Ops Monitor (`src/tools/integrations/`, `src/tools/cloud-storage/`, `src/tools/deploy-hub/`, `src/tools/ops-hub/`):** GitHub Cockpit, multi-provider Cloud Storage (AWS S3 presigned, Cloudinary signed uploads, Google Drive driver, dual-pane Cross-Cloud Explorer & Sync, Data & Storage overview), Deploy Hub (Vercel, Netlify, Cloudflare Pages, GitHub repo deploys, build settings, `.env` import/CRUD), and Ops Monitor & Alerts (Uptime/SSL monitoring, Sentry issues & incoming webhooks, `@sentry/react` browser capture, Slack/Discord/Telegram alerts).
- **AI Hub & Floating AI Chat (`src/tools/ai-hub/`, `backend/modules/Ai/`, `src/core/components/ai/`):** Multi-provider BYOK AI integration (Gemini, OpenAI, Claude, Groq, OpenRouter, Custom) with live model discovery, task routing, fallback, usage stats, and workspace-wide SSE streaming AI chat.
- **Developer Notes & Spreadsheets (`src/tools/notes/`):** CodeMirror Markdown & rich-text editor with sanitized live preview (`marked` + `DOMPurify`), DOCX import/export (`mammoth`), Excel-compatible spreadsheets with formulas & templates, folder organization, and PostgreSQL cloud sync.

### 2. REST API & Webhook Cockpit (`F-09`, `F-19`)
- **REST API Client (`src/tools/api-client/`):** Full HTTP method support (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`) powered by Axios with `AbortController` cancellation, 30s timeout, and 5MB payload safety guard.
- **Webhook Studio (`src/tools/webhook-studio/`, `backend/modules/Webhook/`):** Real-time incoming webhook inspector with filters, configurable mock responses & delays, request replay, Slack/Svix presets, HMAC-SHA256 signature debugger/sender, and persisted sent history.
- Postman-style **Collections & Folders** persisted in PostgreSQL with cloud sync, folder rename/move, request history, environments, cURL import, multi-language codegen, and response assertions.
- **Dual CORS Proxy:** Local Vite middleware (`/api/proxy`) in development and configurable proxy/fallback handling, plus smart preflight optimization (omitting `Content-Type` on bodyless `GET` requests).

### 3. Auth, Theme & Workspace Experience
- **Authentication (`backend/modules/Auth/`):** JWT authentication with refresh token rotation & automatic 401 retry, registration, password change modal/endpoint, Google OAuth, env-toggleable Two-Factor Authentication (`Input.OTP` + recovery codes), and rate-limit throttling.
- **Theme Module (`backend/modules/Theme/`):** Light/Dark mode, Ant Design primary color sync, local preview, intensity levels, and admin-managed global presets with Framer Motion & `canvas-confetti` effects.
- **Home Launcher, Maintenance Mode & Responsive Bilingual UI (EN/VI):** Dedicated `/` Home Launcher with search, per-user synced pinned favorites, and recents; global Maintenance Mode with animated countdown & admin bypass; full English & Vietnamese `i18n` with `LanguageSwitcher`, sticky collapsible sidebar, mobile drawer, and unified clipboard utilities.

---

## Tech Stack

| Layer | Technology | Version |
|---|---|---|
| **Frontend UI** | React, Ant Design, Tailwind CSS, Framer Motion | React 19, AntD 6, Tailwind 4 |
| **Routing & State** | React Router, Redux Toolkit, React Redux, Axios | `react-router-dom` 7, RTK (`createAsyncThunk`/`createSlice`), Axios 1.x |
| **i18n** | `i18next`, `react-i18next` | Bilingual EN/VI with lazy-loaded `vi` locale |
| **Editors, Media & Parsers** | CodeMirror 6 (JSON, Markdown, SQL), `@cfworker/json-schema`, `js-yaml`, `fast-xml-parser`, `papaparse`, `jsonpath-plus`, `jsonrepair`, `diff`, `marked`, `DOMPurify`, `mammoth`, `pica`, `onnxruntime-web`, `gifenc`, `@ffmpeg/ffmpeg`, `@sentry/react`, `qrcode.react`, `jszip`, `uuid`, `ulid`, `nanoid` | Latest |
| **Bundler & Lint** | Vite (Rolldown), TypeScript, oxlint | Vite 8, TS 7, oxlint 1.x |
| **Backend API** | Laravel, PHP, PostgreSQL, Socialite, Google2FA | Laravel 12, PHP 8.3+ |
| **Testing** | Vitest + React Testing Library, PHPUnit | Vitest 5, PHPUnit |

---

## Project Structure

```text
DevForge/
├── .agents/                        # AI agent engineering rules & skills
├── backend/                        # Laravel 12 Modular API (PHP 8.3+ / PostgreSQL)
│   ├── modules/
│   │   ├── Core/                   # BaseController, BaseRepository, ApiResponseTrait, SafeUrlValidator, Maintenance, dynamic routing
│   │   ├── Auth/                   # JWT auth, refresh rotation, user UI prefs, change password, Google OAuth, 2FA
│   │   ├── Ai/                     # Multi-provider BYOK AI connections, model discovery, SSE streaming & routing
│   │   ├── ApiClient/              # Saved folders, environments, HTTP requests & SSRF-safe CORS proxy
│   │   ├── Database/               # Remote MySQL/PostgreSQL connections, schema explorer & guarded SQL runner
│   │   ├── Integrations/           # GitHub, Cloud Storage (S3/Cloudinary/Google Drive), Deploy Hub & Ops Monitor/Alerts
│   │   ├── Notes/                  # Notes, spreadsheets & folders persistence
│   │   ├── Regex/                  # Cloud-synced custom regex presets
│   │   ├── Theme/                  # Admin-managed global theme presets
│   │   └── Webhook/                # Incoming webhook inspector, mock responses, replay & HMAC debugger
│   ├── routes/
│   ├── tests/
│   └── composer.json
├── public/                         # Favicons, webmanifest, robots.txt, sitemap.xml, llms.txt, .well-known/ard.json
├── src/                            # Frontend SPA (React 19 + TypeScript + Vite 8)
│   ├── core/                       # Shared system layer (auth, theme, layout, store, i18n, common UI, http, utils)
│   └── tools/                      # 19 isolated tool modules (route.tsx, components/, store/, hooks/, utils/, configs/)
│       ├── routes.ts               # Aggregates RouteObject[] for react-router-dom
│       ├── registry.ts             # Tool metadata derived from toolRouteModules
│       ├── ai-hub/
│       ├── api-client/
│       ├── base64/
│       ├── cloud-storage/
│       ├── database/
│       ├── deploy-hub/
│       ├── devops-cli/
│       ├── docker-infra/
│       ├── image-studio/
│       ├── integrations/
│       ├── json-formatter/
│       ├── notes/
│       ├── ops-hub/
│       ├── regex-tester/
│       ├── timestamp/
│       ├── url-encoder/
│       ├── uuid/
│       ├── video-studio/
│       └── webhook-studio/
├── CHANGELOG.md
├── AGENTS.md
├── package.json
├── vite.config.ts
└── vercel.json
```

---

## Getting Started

### Prerequisites
- **Node.js** >= 18 (Node 20+ or 24 LTS recommended) & **npm** >= 9
- **PHP** >= 8.3, **Composer**, and **PostgreSQL** (for backend API features)

### 1. Frontend Setup
```powershell
# Install dependencies
npm ci

# Optional: configure backend API URL (defaults to http://localhost:8000/api in dev)
Copy-Item .env.example .env

# Run development server (http://localhost:5173)
npm run dev
```

Frontend quality gates (affected-only tests by default; full `npm test` for releases or shared `Core`/config changes):
```powershell
npm run lint
npm run build
npx vitest run <affected-test-file-or-dir>   # or: npm test for full suite
```

### 2. Backend Setup (`backend/`)
```powershell
cd backend
composer install
Copy-Item .env.example .env
php artisan key:generate
# Configure DB_*, JWT_SECRET, FRONTEND_URL, CORS_ALLOWED_ORIGINS, and GOOGLE_* in backend/.env
php artisan migrate
php artisan serve
```

Backend test suite (affected-only by default; full `php artisan test` for releases or `Core`/config changes):
```powershell
cd backend
php artisan test --filter <AffectedTestOrModule>   # or: php artisan test for full suite
```

---

## Security & CORS Handling

1. **Auth & Token Hygiene:**
   - User sessions use short-lived JWT access tokens (`devforge_jwt`) paired with single-use rotating refresh tokens (`devforge_refresh_jwt`) and automatic single-flight 401 retry.
   - Never commit `.env` files or place private secrets in `VITE_*` client variables.
2. **CORS Proxy & Request Safety:**
   - The local Vite dev proxy (`/api/proxy`) and Laravel production proxy enforce protocol/SSRF validation (`SafeUrlValidator`), strip hop-by-hop/sensitive headers, and block private/loopback/IPv6-mapped IP ranges.
   - API Client requests enforce `AbortController` cancellation, 30s timeouts, and a 5MB response size cap.
3. **Rate Limiting & Hosting Security:**
   - Login and 2FA challenge endpoints are rate-limited via throttle middleware.
   - Production hosting configures strict CSP and security headers in `vercel.json` (including `blob:` workers for Image Studio).

---

## Changelog

### [1.7.0] - 2026-12-25
- Added **Webhook Studio** (`src/tools/webhook-studio/`, `backend/modules/Webhook/`) with real-time incoming inspector, mock responses, request replay, and HMAC-SHA256 debugger/sender.
- Added **AI Integration & Settings** (`src/tools/ai-hub/`, `backend/modules/Ai/`) and global **Floating AI Chat** with SSE streaming across Gemini, OpenAI, Claude, Groq, OpenRouter, and Custom providers.
- Added **Home Launcher (`/`)** with search, per-user synced pinned favorites, and recents, plus **Website Maintenance Mode** with admin controls.
- Upgraded **Cloud Storage** with **Google Drive** driver, dual-pane **Cross-Cloud Explorer & Sync**, and **Data & Storage** overview.

### [1.6.0] - 2026-12-24
- Added **Database Studio** (`src/tools/database/`, `backend/modules/Database/`) for remote MySQL/PostgreSQL connections, schema inspection, SQL formatting/highlighting, and guarded query execution with CSV/JSON export.
- Added **Ops Monitor & Alerts** (`src/tools/ops-hub/`) for uptime & SSL monitoring, Sentry issue triage & incoming webhook receiver, `@sentry/react` browser capture, and Slack/Discord/Telegram alerts.
- Added **Video Studio** (`src/tools/video-studio/`) with trim/compress, frame capture, filters/aspect editor, dual-engine GIF & Images-to-GIF (boomerang, reverse, captions, transitions), WAV extractor, and FFmpeg MP3/MP4 conversion.
- Upgraded **Deploy Hub** (GitHub repo deploy to Vercel, build settings, `.env` import & env CRUD) and **Notes** (DOCX & Excel spreadsheet support).
- Hardened Database Studio PDO/DSN/TLS/SSRF security, replaced `ajv` with CSP-safe `@cfworker/json-schema`, and self-hosted Inter & JetBrains Mono variable fonts.

### [1.5.0] - 2026-12-18
- Added **Image Studio** (Canvas editor, batch compress/convert, shape masks, frames, ICO favicons, Pica Lanczos3 & ONNX WebGPU/WASM AI Upscale x2/x4, before/after compare slider, and direct cloud image gallery).
- Added **Integrations & Cloud Storage** (`backend/modules/Integrations/`) with GitHub Cockpit and multi-provider Cloud Storage (AWS S3 presigned & Cloudinary signed direct uploads).
- Added **DevOps, Linux, Cron & SSH Suite** and **Bilingual EN/VI i18n** with `LanguageSwitcher`.
- Added **URL Encoder QR Code Generator**, **API Client** multi-level folders / multi-env / form-data / SSRF-safe Laravel proxy, and **Regex Tester** cloud sync (`backend/modules/Regex/`).
- Added dynamic route SEO metadata, `robots.txt`, `sitemap.xml`, Auth/2FA rate throttling, and `vercel.json` security/CSP headers.

See [CHANGELOG.md](./CHANGELOG.md) for the complete version history.
