<?php

declare(strict_types=1);

namespace Modules\Database\Repositories;

use Illuminate\Support\Collection;
use Modules\Core\Repositories\BaseRepository;
use Modules\Database\Models\DbConnection;
use Modules\Database\Repositories\Interfaces\DatabaseConnectionRepositoryInterface;

class DatabaseConnectionRepository extends BaseRepository implements DatabaseConnectionRepositoryInterface
{
    public function __construct(DbConnection $model)
    {
        parent::__construct($model);
    }

    public function listForUser(int $userId): Collection
    {
        return $this->queryOwnedByUser($this->model, $userId)
            ->orderByDesc('updated_at')
            ->get();
    }

    public function findForUser(int $userId, int $id): ?DbConnection
    {
        /** @var DbConnection|null $record */
        $record = $this->queryOwnedByUser($this->model, $userId)
            ->where('id', $id)
            ->first();

        return $record;
    }

    public function saveForUser(int $userId, ?int $id, array $attributes): DbConnection
    {
        if ($id !== null) {
            $existing = $this->findForUser($userId, $id);
            if ($existing) {
                $existing->fill($attributes);
                $existing->save();

                return $existing;
            }
        }

        /** @var DbConnection $created */
        $created = $this->query()->create(array_merge($attributes, ['user_id' => $userId]));

        return $created;
    }

    public function deleteForUser(int $userId, int $id): bool
    {
        return $this->queryOwnedByUser($this->model, $userId)
            ->where('id', $id)
            ->delete() > 0;
    }
}
