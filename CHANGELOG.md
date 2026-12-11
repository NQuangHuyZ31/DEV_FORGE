# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.3.0] - 2026-12-11

### Added
- HTTP API Client tool with request builder, response viewer, and CORS proxy support (`src/tools/api-client/`).
- HTTP client service with request builder, response parsing, and error mapping (`src/services/http/`).
- Base64 encoder/decoder and Regex Tester developer tools (`src/tools/base64/`, `src/tools/regex-tester/`).
- `AppLayout`, header components, and global theme styles.
- Project engineering rules and skills under `.agents/rules/`, `.agents/skills/`, and `AGENTS.md` (architecture FE/BE split, git workflow, release & deploy, responsive frontend standard).

### Changed
- Enforced fixed category branches (`feature`, `fix`, `refactor`, `hotfix`, `test`, `chore`), post-commit `main` merge prompt, and tracked `.agents/` in Git.
