<?php

declare(strict_types=1);

namespace Modules\Core\Repositories;

use Illuminate\Support\Carbon;
use Modules\Core\Models\ToolUsageEvent;
use Modules\Core\Repositories\Interfaces\ToolUsageRepositoryInterface;

class ToolUsageRepository extends BaseRepository implements ToolUsageRepositoryInterface
{
    public function __construct(ToolUsageEvent $model)
    {
        parent::__construct($model);
    }

    public function recordEvent(array $attributes): ToolUsageEvent
    {
        /** @var ToolUsageEvent */
        return $this->query()->create($attributes);
    }

    public function recordBatch(array $rows): void
    {
        if ($rows === []) {
            return;
        }

        $this->query()->insert($rows);
    }

    public function countSince(Carbon $since, ?string $eventName = null): int
    {
        return $this->query()
            ->where('created_at', '>=', $since)
            ->when($eventName !== null && $eventName !== '', fn ($q) => $q->where('event_name', $eventName))
            ->count();
    }

    public function topTools(Carbon $since, int $limit = 10): array
    {
        return $this->query()
            ->selectRaw('tool_id, COUNT(*) as hits')
            ->where('created_at', '>=', $since)
            ->where('event_name', 'tool.opened')
            ->whereNotNull('tool_id')
            ->groupBy('tool_id')
            ->orderByDesc('hits')
            ->limit($limit)
            ->get()
            ->map(fn ($row): array => [
                'tool_id' => (string) $row->tool_id,
                'hits' => (int) $row->hits,
            ])
            ->values()
            ->all();
    }

    public function eventBreakdown(Carbon $since, int $limit = 10): array
    {
        return $this->query()
            ->selectRaw('event_name, category, COUNT(*) as hits')
            ->where('created_at', '>=', $since)
            ->groupBy('event_name', 'category')
            ->orderByDesc('hits')
            ->limit($limit)
            ->get()
            ->map(fn ($row): array => [
                'event_name' => (string) $row->event_name,
                'category' => (string) $row->category,
                'hits' => (int) $row->hits,
            ])
            ->values()
            ->all();
    }
}
