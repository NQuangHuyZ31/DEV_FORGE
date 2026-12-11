# Release & Deployment Rules

Scope: Versioning, changelogs, Git tags, GitHub Releases, and Static SPA deployments (Vercel / Netlify / Cloudflare Pages) for DevForge.

## 1. Versioning (SemVer)
- Follow Semantic Versioning (`MAJOR.MINOR.PATCH`) in `package.json` (and `package-lock.json`).
- Determine the next version from Conventional Commits since the last tag:
  - `BREAKING CHANGE` or `type(scope)!:` → **MAJOR** (`X.0.0`)
  - `feat` → **MINOR** (`x.Y.0`)
  - `fix` / `perf` / `refactor` (user-visible fixes) → **PATCH** (`x.y.Z`)
- Never reuse or overwrite an existing release tag (`vX.Y.Z`).

## 2. Release Invariants & Safety
- **Clean `main` Only:** Releases MUST be tagged from a clean, up-to-date `main` branch after all release PRs are merged.
- **Branching Rule:** Prepare version bumps and `CHANGELOG.md` updates on the fixed `chore` branch and merge into `main` via PR (never push release commits directly to `main`, per `.agents/rules/git-workflow.md`).
- **Mandatory Quality Gates:** `npm run lint`, `npm run build`, and `npm test` MUST pass with 0 errors before tagging or deploying.
- **No Unrequested Releases or Deploys:** NEVER bump versions, create/push Git tags, publish GitHub Releases, or deploy to production unless explicitly requested by the user.
- **Tag-Version Match:** Every annotated Git tag (`vX.Y.Z`) and GitHub Release MUST exactly match `version` in `package.json`.

## 3. Changelog & Release Notes
- Maintain `CHANGELOG.md` at the repository root in English, grouped by release version (`## [X.Y.Z] - YYYY-MM-DD`).
- Summarize changes from Conventional Commits since the previous tag under clear sections (`Added`, `Fixed`, `Changed`).
- Reuse the same summary for GitHub Release Notes.

## 4. Static SPA Deployment Rules (Vercel / Netlify / Cloudflare Pages)
- **Build Artifact:** Production builds MUST use `npm run build` (`tsc -b && vite build`), outputting to `dist/`.
- **Environment & Secrets:** NEVER commit `.env*` files or embed private secrets in `VITE_*` variables (all `VITE_*` values are exposed in the client bundle).
- **SPA Routing:** Ensure the hosting platform serves `index.html` fallback for client-side routes (e.g., `vercel.json`, `_redirects`, or platform SPA settings).
- **Post-Deploy Verification:** Verify the deployed URL loads without console/network errors and key tools/routes work. Keep rollback instructions ready (revert to previous deployment on host or redeploy previous `vX.Y.Z` tag).
