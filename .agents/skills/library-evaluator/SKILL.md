---
name: library-evaluator
description: Workflow for evaluating existing or candidate npm/Composer libraries before writing custom code (Library-First).
---

# Library-First Evaluation Skill

Use this skill during **Explore** and **Plan** whenever a task involves parsing, formatting, validation, editing, visualization, or non-trivial utilities.

Rules: `.agents/rules/complexity.md` | `.agents/rules/frontend.md` | `.agents/rules/backend.md`

---

## 1. Evaluation Steps

1. **Check Built-ins & Installed Dependencies:**
   - **Frontend:** Inspect `package.json` (`antd`, `@ant-design/icons`, `axios`) and Web Standard APIs (`crypto.randomUUID`, `URL`, `URLSearchParams`, `TextEncoder`, `Intl`).
   - **Backend:** Inspect `composer.json` and Laravel built-ins (`Http`, `Str`, `Arr`, `Cache`, `Validator`, `Sanctum`).
2. **Decide Install vs. Write:**
   - If logic is < ~30 lines and trivial with standard APIs → use standard APIs directly.
   - If logic is non-trivial (e.g., YAML/TOML/XML/JWT/Cron/Markdown/SQL formatting, diffing, code editor, QR generation, syntax highlighting) → **search for a reputable package** instead of writing a custom parser/widget.
3. **Package Vetting Criteria:**
   - Active maintenance, strong community adoption, MIT/Apache/BSD license.
   - Native TypeScript types (or `@types/*`), React 19 compatibility (for UI libs), reasonable bundle size (tree-shakeable).
4. **Propose in Plan:**
   - List the candidate package name, purpose, and why it beats hand-rolling in the **Plan** step.
   - Wait for user approval before running `npm install <pkg>` or `composer require <pkg>`.
