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

    /**
     * @param  list<array<string, mixed>>  $rows
     */
    public function recordBatch(array $rows): void;

    public function countSince(Carbon $since, ?string $eventName = null): int;

    /**
     * @return list<array{tool_id: string, hits: int}>
     */
    public function topTools(Carbon $since, int $limit = 10): array;

    /**
     * @return list<array{event_name: string, category: string, hits: int}>
     */
    public function eventBreakdown(Carbon $since, int $limit = 10): array;
}
