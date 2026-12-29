<?php

declare(strict_types=1);

namespace Modules\Core\Repositories\Interfaces;

use App\Models\User;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Carbon;

interface AdminUserRepositoryInterface extends BaseRepositoryInterface
{
    public function countAll(): int;

    public function countCreatedSince(Carbon $since): int;

    /**
     * @return Collection<int, User>
     */
    public function listUsers(?string $search = null, int $limit = 50): Collection;
}
