<?php

declare(strict_types=1);

namespace Modules\Ai\Repositories\Interfaces;

use Illuminate\Support\Collection;
use Modules\Ai\Models\AiConnection;

interface AiRepositoryInterface
{
    /** @return Collection<int, AiConnection> */
    public function listForUser(int $userId): Collection;

    public function countForUser(int $userId): int;

    public function findForUser(int $userId, int $id): ?AiConnection;

    public function findDefaultForUser(int $userId): ?AiConnection;

    public function findByRoleForUser(int $userId, string $role): ?AiConnection;

    public function findFallbackForUser(int $userId, int $excludeId): ?AiConnection;

    /** @param array<string, mixed> $attributes */
    public function saveForUser(int $userId, ?int $id, array $attributes): AiConnection;

    public function clearDefaultForUser(int $userId): void;

    public function deleteForUser(int $userId, int $id): bool;
}
