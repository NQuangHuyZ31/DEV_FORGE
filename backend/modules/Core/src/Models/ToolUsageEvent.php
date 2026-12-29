<?php

declare(strict_types=1);

namespace Modules\Core\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * Records generic first-party telemetry events for extensible admin analytics.
 *
 * @property int $id
 * @property int|null $user_id
 * @property string $event_name
 * @property string $category
 * @property string|null $target
 * @property string|null $tool_id
 * @property string|null $path
 * @property array<string, mixed>|null $properties
 * @property bool $is_authenticated
 * @property \Illuminate\Support\Carbon $created_at
 */
class ToolUsageEvent extends Model
{
    public const UPDATED_AT = null;

    protected $table = 'tool_usage_events';

    protected $fillable = [
        'user_id',
        'event_name',
        'category',
        'target',
        'tool_id',
        'path',
        'properties',
        'is_authenticated',
        'created_at',
    ];

    protected function casts(): array
    {
        return [
            'properties' => 'array',
            'is_authenticated' => 'boolean',
            'created_at' => 'datetime',
        ];
    }
}
