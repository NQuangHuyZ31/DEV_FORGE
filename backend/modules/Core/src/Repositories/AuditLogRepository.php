<?php

declare(strict_types=1);

namespace Modules\Core\Repositories;

use Illuminate\Database\Eloquent\Collection;
use Modules\Core\Models\AuditLog;
use Modules\Core\Repositories\Interfaces\AuditLogRepositoryInterface;

class AuditLogRepository extends BaseRepository implements AuditLogRepositoryInterface
{
    public function __construct(AuditLog $model)
    {
        parent::__construct($model);
    }

    public function recordLog(array $attributes): AuditLog
    {
        /** @var AuditLog */
        return $this->query()->create($attributes);
    }

    public function listRecent(?string $action = null, int $limit = 50): Collection
    {
        return $this->query()
            ->when($action !== null && $action !== '', fn ($q) => $q->where('action', $action))
            ->orderByDesc('id')
            ->limit($limit)
            ->get();
    }
}
