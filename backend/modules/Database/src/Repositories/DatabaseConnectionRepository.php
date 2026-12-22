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
        return DbConnection::query()
            ->where('user_id', $userId)
            ->orderByDesc('updated_at')
            ->get();
    }

    public function findForUser(int $userId, int $id): ?DbConnection
    {
        return DbConnection::query()
            ->where('user_id', $userId)
            ->where('id', $id)
            ->first();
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

        return DbConnection::query()->create(array_merge($attributes, ['user_id' => $userId]));
    }

    public function deleteForUser(int $userId, int $id): bool
    {
        return DbConnection::query()
            ->where('user_id', $userId)
            ->where('id', $id)
            ->delete() > 0;
    }
}
