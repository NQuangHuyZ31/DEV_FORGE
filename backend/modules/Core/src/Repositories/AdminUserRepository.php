<?php

declare(strict_types=1);

namespace Modules\Core\Repositories;

use App\Models\User;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Carbon;
use Modules\Core\Repositories\Interfaces\AdminUserRepositoryInterface;

class AdminUserRepository extends BaseRepository implements AdminUserRepositoryInterface
{
    public function __construct(User $model)
    {
        parent::__construct($model);
    }

    public function countAll(): int
    {
        return $this->query()->count();
    }

    public function countCreatedSince(Carbon $since): int
    {
        return $this->query()->where('created_at', '>=', $since)->count();
    }

    public function listUsers(?string $search = null, int $limit = 50): Collection
    {
        return $this->query()
            ->when($search !== null && trim($search) !== '', function ($q) use ($search): void {
                $term = '%'.trim((string) $search).'%';
                $q->where(fn ($sub) => $sub->where('name', 'like', $term)->orWhere('email', 'like', $term));
            })
            ->orderByDesc('id')
            ->limit($limit)
            ->get();
    }
}
