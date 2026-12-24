<?php

declare(strict_types=1);

namespace Modules\Ai\Repositories;

use Illuminate\Support\Collection;
use Modules\Ai\Models\AiConnection;
use Modules\Ai\Repositories\Interfaces\AiRepositoryInterface;
use Modules\Core\Repositories\BaseRepository;

class AiRepository extends BaseRepository implements AiRepositoryInterface
{
    public function __construct(AiConnection $model)
    {
        parent::__construct($model);
    }

    public function listForUser(int $userId): Collection
    {
        return $this->queryOwnedByUser($this->model, $userId)
            ->orderByDesc('is_default')
            ->orderByDesc('id')
            ->get();
    }

    public function countForUser(int $userId): int
    {
        return $this->queryOwnedByUser($this->model, $userId)->count();
    }

    public function findForUser(int $userId, int $id): ?AiConnection
    {
        /** @var AiConnection|null $record */
        $record = $this->queryOwnedByUser($this->model, $userId)->where('id', $id)->first();

        return $record;
    }

    public function findDefaultForUser(int $userId): ?AiConnection
    {
        /** @var AiConnection|null $record */
        $record = $this->queryOwnedByUser($this->model, $userId)
            ->where('is_active', true)
            ->orderByDesc('is_default')
            ->orderByDesc('id')
            ->first();

        return $record;
    }

    public function findByRoleForUser(int $userId, string $role): ?AiConnection
    {
        /** @var AiConnection|null $record */
        $record = $this->queryOwnedByUser($this->model, $userId)
            ->where('is_active', true)
            ->where('task_role', $role)
            ->orderByDesc('is_default')
            ->orderByDesc('id')
            ->first();

        return $record;
    }

    public function findFallbackForUser(int $userId, int $excludeId): ?AiConnection
    {
        /** @var AiConnection|null $record */
        $record = $this->queryOwnedByUser($this->model, $userId)
            ->where('is_active', true)
            ->where('is_fallback', true)
            ->where('id', '!=', $excludeId)
            ->orderByDesc('id')
            ->first();

        return $record;
    }

    public function saveForUser(int $userId, ?int $id, array $attributes): AiConnection
    {
        if ($id !== null) {
            /** @var AiConnection $existing */
            $existing = $this->queryOwnedByUser($this->model, $userId)->where('id', $id)->firstOrFail();
            $existing->fill($attributes);
            $existing->save();

            return $existing;
        }

        /** @var AiConnection $created */
        $created = $this->query()->create([
            ...$attributes,
            'user_id' => $userId,
        ]);

        return $created;
    }

    public function clearDefaultForUser(int $userId): void
    {
        $this->queryOwnedByUser($this->model, $userId)->update(['is_default' => false]);
    }

    public function deleteForUser(int $userId, int $id): bool
    {
        return $this->queryOwnedByUser($this->model, $userId)->where('id', $id)->delete() > 0;
    }
}
