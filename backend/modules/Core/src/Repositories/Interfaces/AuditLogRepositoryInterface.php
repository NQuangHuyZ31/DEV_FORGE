<?php

declare(strict_types=1);

namespace Modules\Core\Repositories\Interfaces;

use Modules\Core\Models\AuditLog;

interface AuditLogRepositoryInterface extends BaseRepositoryInterface
{
    /**
     * @param  array<string, mixed>  $attributes
     */
    public function recordLog(array $attributes): AuditLog;
}
