<?php

declare(strict_types=1);

namespace Modules\Core\Repositories\Interfaces;

use Illuminate\Database\Eloquent\Collection;
use Modules\Core\Models\AuditLog;

interface AuditLogRepositoryInterface extends BaseRepositoryInterface
{
    /**
     * @param  array<string, mixed>  $attributes
     */
    public function recordLog(array $attributes): AuditLog;

    /**
     * @return Collection<int, AuditLog>
     */
    public function listRecent(?string $action = null, int $limit = 50): Collection;
}
