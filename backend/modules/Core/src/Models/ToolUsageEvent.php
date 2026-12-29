<?php

declare(strict_types=1);

namespace Modules\Core\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * Records non-blocking tool open events for first-party admin analytics.
 *
 * @property int $id
 * @property int|null $user_id
 * @property string $tool_id
 * @property string $path
 * @property bool $is_authenticated
 * @property \Illuminate\Support\Carbon $created_at
 */
class ToolUsageEvent extends Model
{
    public const UPDATED_AT = null;

    protected $table = 'tool_usage_events';

    protected $fillable = [
        'user_id',
        'tool_id',
        'path',
        'is_authenticated',
        'created_at',
    ];

    protected function casts(): array
    {
        return [
            'is_authenticated' => 'boolean',
            'created_at' => 'datetime',
        ];
    }
}
