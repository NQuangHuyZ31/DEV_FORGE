# Database & Data Integrity Rules (Laravel Migrations & Models)

Scope: Backend `database/migrations/`, `modules/*/database/migrations/`, and `src/Models/`. Read when modifying schemas or models.

## 1. Migration Invariants
- **Additive & Backward Compatible:** Migrations MUST be additive (nullable/defaulted columns, new indexes, new tables).
- **NEVER Edit Merged Migrations:** Never modify an existing, committed migration file. Always create a new timestamped migration.
- **Destructive Changes:** Dropping tables/columns or renaming columns requires explicit human approval and a rollback plan.
- **Test Database Compatibility:** Keep migrations compatible with the automated test database driver (e.g., SQLite `:memory:` or configured test DB).
- **Zero Production Mutation:** Agents MUST NEVER mutate or delete real production data.

## 2. Naming Conventions & Schema Standards
- **Tables:** Plural `snake_case` (e.g., `api_collections`, `saved_requests`, `users`).
- **Foreign Keys:** Singular parent model + `_id`: `$table->foreignId('collection_id')->constrained()->cascadeOnDelete()`.
- **Soft Deletes:** Use `$table->softDeletes()` consistently with sibling tables in the domain.
- **Indexes:** Add explicit indexes on columns used in `WHERE`, `JOIN`, or `ORDER BY` clauses.
- **N+1 Prevention:** Repositories MUST eager-load relationships via `with([...])`.

## 3. Eloquent Models
- **Mass Assignment:** Declare explicit `$fillable` arrays on all models. NEVER use `$guarded = []`.
- **Type Casting:** Declare explicit `$casts` (or `casts()` method) for booleans, JSON columns, encrypted fields, and dates.
- **Sensitive Fields:** Always list tokens, secrets, and passwords in `$hidden`.
