---
name: release-and-deploy
description: SemVer release workflow, CHANGELOG.md generation, Git tagging, GitHub Releases, and Static SPA deployment (Vercel, Netlify, Cloudflare Pages) for DevForge.
---

# Release & Deploy Skill

Use this skill when preparing a new version release, updating `CHANGELOG.md`, tagging a release, publishing a GitHub Release, or deploying the Static SPA.

Rules: `.agents/rules/release-and-deploy.md` | `.agents/rules/git-workflow.md` | `.agents/rules/agents.md`

---

## 1. Pre-Release Verification

```powershell
# 1. Inspect current branch, status, and commits since last tag
git status --short
git branch --show-current
git describe --tags --abbrev=0 2>$null
git log --oneline -n 20

# 2. Run mandatory Quality Gates
npm run lint
npm run build
npm test
```

If any check fails or uncommitted unrelated changes exist, **STOP** and resolve before proceeding.

---

## 2. Bump Version & Update `CHANGELOG.md`

1. Switch to `chore` branch (never commit directly to `main`):
   ```powershell
   git checkout chore   # or: git checkout -b chore origin/main
   ```
2. Determine bump type from commits since the last tag (`major`, `minor`, or `patch`), then update `package.json` and `package-lock.json` without auto-tagging:
   ```powershell
   npm version <patch|minor|major> --no-git-tag-version
   ```
3. Update `CHANGELOG.md` (create at repo root if it does not exist yet):
   - Add `## [X.Y.Z] - YYYY-MM-DD` at the top below the header.
   - Group commits into `### Added` (`feat`), `### Fixed` (`fix`), and `### Changed` (`refactor`, `chore`, `docs`).
4. Review `README.md` / `DEVFORGE.md` if architecture or setup changed.

---

## 3. Commit, Merge PR, Tag & GitHub Release (Only When User Requests)

1. Stage explicit files and commit on `chore`:
   ```powershell
   git add package.json package-lock.json CHANGELOG.md
   git commit -m "chore(release): vX.Y.Z"
   git push -u origin chore
   ```
2. Open and merge the PR from `chore` → `main`.
3. Pull the merged `main` and create an annotated tag:
   ```powershell
   git checkout main
   git pull origin main
   git tag -a vX.Y.Z -m "Release vX.Y.Z"
   git push origin vX.Y.Z
   ```
4. Create a GitHub Release for `vX.Y.Z` (via GitHub UI or `gh release create vX.Y.Z --title "vX.Y.Z" --notes-file ...`) using the `CHANGELOG.md` section for `X.Y.Z`.

---

## 4. Deploy Static SPA (Vercel / Netlify / Cloudflare Pages)

Ensure `npm run build` succeeds and `dist/` is fresh. Confirm all required `VITE_*` environment variables are configured in the hosting dashboard (never commit `.env`).

- **Vercel:**
  - Preview: `vercel`
  - Production (only when explicitly requested): `vercel --prod`
- **Netlify:**
  - Preview: `netlify deploy --dir=dist`
  - Production (only when explicitly requested): `netlify deploy --prod --dir=dist`
- **Cloudflare Pages:**
  - Production (only when explicitly requested): `wrangler pages deploy dist --project-name=devforge`

### Post-Deploy Smoke Check & Rollback
1. Open the deployed URL, verify HTTP 200, zero console errors, and test navigation across tools.
2. If a regression occurs in production:
   - **Host rollback:** Promote the previous healthy deployment in the Vercel / Netlify / Cloudflare Pages dashboard.
   - **Code hotfix:** Follow `.agents/rules/git-workflow.md` using the `hotfix` branch, release a `PATCH` version (`vX.Y.Z+1`), and redeploy.
