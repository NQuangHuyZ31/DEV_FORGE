# DevForge

> **DevForge** is a fullstack Developer Utilities & API Cockpit combining fast, privacy-first in-browser developer tools with a modular **Laravel 12 + PostgreSQL** backend for authentication, cloud-synced API collections, developer notes, and admin-managed themes.

[![React](https://img.shields.io/badge/React-19-blue.svg)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-7-blue.svg)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8-purple.svg)](https://vite.dev/)
[![Ant Design](https://img.shields.io/badge/Ant%20Design-6-1677ff.svg)](https://ant.design/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4-06b6d4.svg)](https://tailwindcss.com/)
[![Laravel](https://img.shields.io/badge/Laravel-12%20(PHP%208.3%2B)-ff2d20.svg)](https://laravel.com/)
[![Vitest](https://img.shields.io/badge/Vitest-200%20passed-brightgreen.svg)](https://vitest.dev/)
[![PHPUnit](https://img.shields.io/badge/PHPUnit-48%20passed-brightgreen.svg)](https://phpunit.de/)
[![Version](https://img.shields.io/badge/Version-1.5.0-blue.svg)](./CHANGELOG.md)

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

- **Frontend SPA (`src/`):** React 19 + TypeScript + Vite 8 + Ant Design 6 + Tailwind CSS 4. Data utilities execute locally in the browser for instant feedback, with lazy-loaded tool routes and Rolldown vendor chunk splitting.
- **Backend API (`backend/`):** PHP 8.3+ / Laravel 12 + PostgreSQL using modular packages (`modules/Core/`, `modules/Auth/`, `modules/ApiClient/`, `modules/Notes/`, `modules/Theme/`) and strict `Controller → Service → Repository` layering.

---

## Key Features

### 1. Data & Developer Utilities
- **JSON Formatter & Validator (`F-01`):** CodeMirror 6 editor with 2/4-space & minify formatting, RFC 8259 syntax validation (line/column error reporting), auto-format, interactive Tree inspector with JSONPath copy, JSONPath query, YAML/XML/CSV conversion, TypeScript/Zod/PHP codegen, JSON repair, JSON Schema validation, structural diff, and `.json` import/export.
- **Base64 Multi-Format Suite (`F-02`):** UTF-8 safe Text/String encode & decode, Base64URL (RFC 4648 §5) with padding & line-wrap options, Hex Bytes ↔ Base64 conversion, File/Image Data URL generator & previewer, JWT & Basic Auth inspector, and shared file import/export.
- **UUID & Modern ID Suite (`F-03`):** Batch generator (1–100) for UUID v1/v4/v7, ULID, NanoID, NIL, and MAX; Validator & Inspector with embedded timestamp decoding; deterministic Namespace UUID v3/v5 generator.
- **Timestamp Converter (`F-04`):** Unix epoch (seconds/ms) ↔ UTC, ISO 8601, Local, and relative time converter; World Timezones matrix; Date math & diff calculator.
- **URL Encoder / Decoder (`F-05`):** Component (`encodeURIComponent`) and Full URL (`encodeURI`) modes, URL parser, query parameter builder, UTM & QR code builder, and batch/form encoding.
- **Regex Tester & Builder (`F-15`):** Real-time regex testing (`g`, `i`, `m`, `s`, `u` flags), match highlighting, capture/named groups, substitution playground, split & batch test tabs, multi-block visual Quick Builder, token explainer, and multi-language codegen.
- **Docker & Infra / DevOps CLI Suites:** Generators for `Dockerfile`, `docker-compose.yml`, Docker CLI, Nginx/Apache, Kubernetes, CI/CD, Linux chmod, Cron, and SSH keys (`src/tools/docker-infra/`, `src/tools/devops-cli/`).
- **Image Studio (`src/tools/image-studio/`):** Browser Canvas & ONNX WebGPU/WASM AI Upscale (x2/x4) studio for batch compression, crop/filters, shape masks, custom frames, ICO favicons, before/after comparison, and direct cloud image storage.
- **Integrations & Cloud Storage (`src/tools/integrations/`, `src/tools/cloud-storage/`):** GitHub Cockpit (repos, branches, commits, PRs, Actions) and multi-provider Cloud Storage (AWS S3 presigned & Cloudinary signed direct uploads).
- **Developer Notes & Folders:** CodeMirror Markdown editor with sanitized live preview (`marked` + `DOMPurify`), folder organization, and PostgreSQL cloud sync.

### 2. REST API Cockpit (`F-09`)
- Full HTTP method support (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`) powered by Axios with `AbortController` cancellation, 30s timeout, and 5MB payload safety guard.
- Postman-style **Collections & Folders** persisted in PostgreSQL with cloud sync, folder rename/move, request history, environments, cURL import, multi-language codegen, and response assertions.
- **Dual CORS Proxy:** Local Vite middleware (`/api/proxy`) in development and configurable proxy/fallback handling, plus smart preflight optimization (omitting `Content-Type` on bodyless `GET` requests).

### 3. Auth, Theme & Workspace Experience
- **Authentication (`backend/modules/Auth/`):** JWT authentication with refresh token rotation & automatic 401 retry, registration, Google OAuth, and env-toggleable Two-Factor Authentication (`Input.OTP` + recovery codes).
- **Theme Module (`backend/modules/Theme/`):** Light/Dark mode, Ant Design primary color sync, local preview, intensity levels, and admin-managed global presets with Framer Motion & `canvas-confetti` effects.
- **Responsive Bilingual Cockpit UI (EN/VI):** Full English & Vietnamese `i18n` with `LanguageSwitcher`, sticky collapsible sidebar on desktop, drawer navigation on mobile, live tool search, and unified clipboard utilities.

---

## Tech Stack

| Layer | Technology | Version |
|---|---|---|
| **Frontend UI** | React, Ant Design, Tailwind CSS, Framer Motion | React 19, AntD 6, Tailwind 4 |
| **Routing & State** | React Router, React Context, Axios | `react-router-dom` 7, Axios 1.x |
| **Editors & Parsers** | CodeMirror 6, `ajv`, `js-yaml`, `fast-xml-parser`, `papaparse`, `jsonpath-plus`, `jsonrepair`, `diff`, `marked`, `DOMPurify`, `uuid`, `ulid`, `nanoid` | Latest |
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
│   │   ├── Core/                   # BaseController, BaseRepository, ApiResponseTrait, dynamic routing
│   │   ├── Auth/                   # JWT auth, refresh rotation, Google OAuth, 2FA
│   │   ├── ApiClient/              # Saved folders & HTTP requests persistence
│   │   ├── Notes/                  # Notes & folders persistence
│   │   └── Theme/                  # Admin-managed global theme presets
│   ├── routes/
│   ├── tests/
│   └── composer.json
├── public/                         # Static public assets
├── src/                            # Frontend SPA (React 19 + TypeScript + Vite 8)
│   ├── core/                       # Shared system layer (auth, theme, layout, common UI, http, utils)
│   └── tools/                      # Isolated tool modules (route.tsx, components/, hooks/, utils/, configs/)
│       ├── routes.ts               # Aggregates RouteObject[] for react-router-dom
│       ├── registry.ts             # Tool metadata derived from toolRouteModules
│       ├── json-formatter/
│       ├── base64/
│       ├── uuid/
│       ├── timestamp/
│       ├── url-encoder/
│       ├── regex-tester/
│       ├── api-client/
│       ├── docker-infra/
│       └── notes/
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

Frontend quality gates:
```powershell
npm run lint
npm run build
npm test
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

Backend test suite:
```powershell
cd backend
php artisan test
```

---

## Security & CORS Handling

1. **Auth & Token Hygiene:**
   - User sessions use short-lived JWT access tokens (`devforge_jwt`) paired with single-use rotating refresh tokens (`devforge_refresh_jwt`) and automatic single-flight 401 retry.
   - Never commit `.env` files or place private secrets in `VITE_*` client variables.
2. **CORS Proxy & Request Safety:**
   - The local Vite dev proxy (`/api/proxy`) strips hop-by-hop/sensitive headers (`host`, `origin`, `referer`) and restricts protocols to `http`/`https`.
   - API Client requests enforce `AbortController` cancellation, 30s timeouts, and a 5MB response size cap.

---

## Changelog

### [1.4.0] - 2026-12-14
- Added **Laravel 12 + PostgreSQL** modular backend (`Core`, `Auth`, `ApiClient`, `Notes`, `Theme`) with dynamic module routing.
- Added **Auth & Security** (JWT + refresh token rotation, Google OAuth, env-toggleable 2FA) and **Admin Theme** module with interactive visual effects.
- Added **Docker & Infra Suite** and **Developer Notes & Folders** tools.
- Upgraded **JSON Formatter**, **API Client** (cloud-synced collections, cURL, codegen, environments, assertions), **Base64**, **UUID**, **Timestamp**, **URL Encoder**, and **Regex Tester**; removed deprecated API Explorer.
- Added route lazy-loading and Rolldown vendor chunk splitting in `vite.config.ts`.

See [CHANGELOG.md](./CHANGELOG.md) for the complete version history.
