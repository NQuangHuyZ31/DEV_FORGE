<?php

declare(strict_types=1);

namespace Modules\Core\Repositories;

use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use Modules\Core\Repositories\Interfaces\BaseRepositoryInterface;

/**
 * Base Eloquent repository implementation for DevForge modules.
 */
abstract class BaseRepository implements BaseRepositoryInterface
{
    public function __construct(
        protected readonly Model $model,
    ) {}

    /**
     * Start a new query builder with optional eager-loaded relationships.
     */
    protected function query(array $with = []): Builder
    {
        $query = $this->model->newQuery();

        if ($with !== []) {
            $query->with($with);
        }

        return $query;
    }

    public function find(int|string $id, array $with = []): ?Model
    {
        return $this->query($with)->find($id);
    }

    public function findOrFail(int|string $id, array $with = []): Model
    {
        return $this->query($with)->findOrFail($id);
    }

    public function all(array $with = []): Collection
    {
        return $this->query($with)->get();
    }

    public function paginate(int $perPage = 15, array $with = []): LengthAwarePaginator
    {
        return $this->query($with)->paginate($perPage);
    }

    public function create(array $attributes): Model
    {
        return $this->model->newQuery()->create($attributes);
    }

    public function update(int|string $id, array $attributes): Model
    {
        $record = $this->findOrFail($id);
        $record->update($attributes);

        return $record;
    }

    public function delete(int|string $id): bool
    {
        $record = $this->findOrFail($id);

        return (bool) $record->delete();
    }

    /**
     * Build a query scoped to records owned by the given user ID.
     */
    protected function queryOwnedByUser(Model $model, int $userId, string $column = 'user_id'): Builder
    {
        return $model->newQuery()->where($column, $userId);
    }

    /**
     * Find a single record by primary key scoped to the given user ID.
     */
    protected function findOwnedByUser(Model $model, int $userId, int|string $id, string $column = 'user_id'): ?Model
    {
        return $this->queryOwnedByUser($model, $userId, $column)->find($id);
    }

    /**
     * Create or update a record scoped to the given user ID.
     *
     * @param  array<string, mixed>  $attributes
     */
    protected function saveOwnedByUser(
        Model $model,
        int $userId,
        array $attributes,
        int|string|null $id = null,
        string $column = 'user_id',
    ): Model {
        if ($id !== null) {
            $existing = $this->findOwnedByUser($model, $userId, $id, $column);
            if ($existing !== null) {
                $existing->update($attributes);

                return $existing->refresh();
            }
        }

        return $model->newQuery()->create([
            ...$attributes,
            $column => $userId,
        ]);
    }

    /**
     * Delete a single record scoped to the given user ID.
     */
    protected function deleteOwnedByUser(Model $model, int $userId, int|string $id, string $column = 'user_id'): bool
    {
        $record = $this->findOwnedByUser($model, $userId, $id, $column);
        if ($record === null) {
            return false;
        }

        return (bool) $record->delete();
    }
}
