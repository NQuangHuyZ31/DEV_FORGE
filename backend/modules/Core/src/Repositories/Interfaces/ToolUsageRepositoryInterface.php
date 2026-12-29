<?php

declare(strict_types=1);

namespace Modules\Core\Repositories\Interfaces;

use Illuminate\Support\Carbon;
use Modules\Core\Models\ToolUsageEvent;

interface ToolUsageRepositoryInterface extends BaseRepositoryInterface
{
    /**
     * @param  array<string, mixed>  $attributes
     */
    public function recordEvent(array $attributes): ToolUsageEvent;

    public function countSince(Carbon $since): int;

    /**
     * @return list<array{tool_id: string, hits: int}>
     */
    public function topTools(Carbon $since, int $limit = 10): array;
}
