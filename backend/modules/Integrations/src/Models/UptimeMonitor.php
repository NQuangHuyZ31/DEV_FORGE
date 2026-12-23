<?php

declare(strict_types=1);

namespace Modules\Integrations\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id
 * @property int $user_id
 * @property string $name
 * @property string $url
 * @property int|null $last_status_code
 * @property int|null $last_latency_ms
 * @property \Illuminate\Support\Carbon|null $ssl_expires_at
 * @property bool|null $is_up
 * @property string|null $last_error
 * @property \Illuminate\Support\Carbon|null $last_checked_at
 */
class UptimeMonitor extends Model
{
    protected $table = 'uptime_monitors';

    protected $fillable = [
        'user_id', 'name', 'url', 'last_status_code', 'last_latency_ms',
        'ssl_expires_at', 'is_up', 'last_error', 'last_checked_at',
    ];

    protected $casts = [
        'last_status_code' => 'integer',
        'last_latency_ms' => 'integer',
        'ssl_expires_at' => 'datetime',
        'is_up' => 'boolean',
        'last_checked_at' => 'datetime',
    ];
}
