# Backend Engineering Rules (PHP 8.3+ / Laravel Modular Architecture)

Scope: `backend/` (`backend/modules/Core/` and `backend/modules/<ModuleName>/src/`) when backend is integrated into DevForge.

## 1. Modular Architecture (`Core` + Feature Modules)
- **Module `Core` (`modules/Core/`):** Shared `BaseController`, `BaseRepository`, `ApiResponseTrait`, shared middleware, and cross-cutting traits/helpers. `Core` MUST NOT import from domain feature modules.
- **Feature Modules (`modules/<ModuleName>/`):** Each backend feature/tool backend is an independent module. Modules MUST NOT couple tightly to each other's internals; communicate via `Core` contracts or service interfaces.

## 2. Strict 3-Layer Architecture (`Controller → Service → Repository`)
1. **Controller Layer (`src/Http/Controllers/`):**
   - Extends `Modules\Core\Http\Controllers\BaseController`.
   - Handles HTTP input/output, validation via `FormRequest`, and standardized responses (`respondSuccess`, `respondError`, `respondPaginated`, or API Resources).
   - MUST ONLY invoke the **Service Layer**. NEVER inject Repositories or run Eloquent queries in controllers.
   - **Route Safety:** Every `public` controller method exposed to dynamic routing may become an endpoint; internal helpers MUST be `protected` or `private`.
2. **Service Layer (`src/Services/`):**
   - Owns business logic, `DB::transaction()` boundaries, queue dispatches, and external HTTP integrations.
   - Depends ONLY on **Repository Interfaces** via Dependency Injection.
   - **FORBIDDEN:** Direct `Model::where()`, `Model::create()`, or `DB::table()` queries for business persistence. Delegate data access to Repositories.
3. **Repository Layer (`src/Repositories/`):**
   - Encapsulates all Eloquent queries, eager loading (`with`), filtering, and pagination.
   - Extends `Modules\Core\Repositories\BaseRepository` and implements `<Model>RepositoryInterface` in `src/Repositories/Interfaces/`.
   - Bind interfaces in `<ModuleName>ServiceProvider`.

## 3. Library-First Principle (Composer & Laravel Built-ins)
- Prefer Laravel built-in features (`Http` client, `Cache`, `Validator`, `Queue`, `Storage`, `Sanctum`) and reputable Composer packages (proposed in **Plan** before `composer require`) over hand-rolled utilities.

## 4. Validation, API Contracts & Reliability
- Validate all inputs via dedicated `FormRequest` classes in `src/Http/Requests/`.
- Return explicit API Resources (`src/Resources/`) or standardized JSON envelopes; NEVER expose raw Eloquent models with hidden/sensitive attributes.
- Queue jobs (`src/Jobs/`) MUST be idempotent. External HTTP calls MUST specify timeouts and retry backoffs.
- Split Controllers/Services exceeding ~300 lines or >7 dependencies into focused sub-services.
