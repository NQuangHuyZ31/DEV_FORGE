<?php

declare(strict_types=1);

namespace Modules\Core\Repositories\Interfaces;

use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;

/**
 * Base contract for all Eloquent repositories in DevForge modules.
 */
interface BaseRepositoryInterface
{
    /**
     * Find a model record by its primary key.
     */
    public function find(int|string $id, array $with = []): ?Model;

    /**
     * Find a model record by its primary key or throw ModelNotFoundException.
     */
    public function findOrFail(int|string $id, array $with = []): Model;

    /**
     * Retrieve all records.
     */
    public function all(array $with = []): Collection;

    /**
     * Paginate records.
     */
    public function paginate(int $perPage = 15, array $with = []): LengthAwarePaginator;

    /**
     * Create a new record.
     */
    public function create(array $attributes): Model;

    /**
     * Update an existing record by primary key.
     */
    public function update(int|string $id, array $attributes): Model;

    /**
     * Delete a record by primary key.
     */
    public function delete(int|string $id): bool;
}
