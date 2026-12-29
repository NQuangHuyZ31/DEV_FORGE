<?php

declare(strict_types=1);

namespace Modules\Core\Repositories;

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
}
