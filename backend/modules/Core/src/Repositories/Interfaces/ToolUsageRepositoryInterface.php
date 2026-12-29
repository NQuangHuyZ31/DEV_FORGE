<?php

declare(strict_types=1);

namespace Modules\Core\Repositories\Interfaces;

use Modules\Core\Models\ToolUsageEvent;

interface ToolUsageRepositoryInterface extends BaseRepositoryInterface
{
    /**
     * @param  array<string, mixed>  $attributes
     */
    public function recordEvent(array $attributes): ToolUsageEvent;
}
