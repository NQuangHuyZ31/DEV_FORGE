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

    public function countSince(Carbon $since): int
    {
        return $this->query()->where('created_at', '>=', $since)->count();
    }

    public function topTools(Carbon $since, int $limit = 10): array
    {
        return $this->query()
            ->selectRaw('tool_id, COUNT(*) as hits')
            ->where('created_at', '>=', $since)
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
}
