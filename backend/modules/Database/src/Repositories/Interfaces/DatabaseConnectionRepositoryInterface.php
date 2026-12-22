<?php

declare(strict_types=1);

namespace Modules\Database\Repositories\Interfaces;

use Illuminate\Support\Collection;
use Modules\Database\Models\DbConnection;

interface DatabaseConnectionRepositoryInterface
{
    /** @return Collection<int, DbConnection> */
    public function listForUser(int $userId): Collection;

    public function findForUser(int $userId, int $id): ?DbConnection;

    /** @param array<string, mixed> $attributes */
    public function saveForUser(int $userId, ?int $id, array $attributes): DbConnection;

    public function deleteForUser(int $userId, int $id): bool;
}
