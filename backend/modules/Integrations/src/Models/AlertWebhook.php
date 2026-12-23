<?php

declare(strict_types=1);

namespace Modules\Integrations\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id
 * @property int $user_id
 * @property string $name
 * @property string $channel
 * @property string $encrypted_target
 * @property string|null $chat_id
 * @property bool $notify_on_down
 * @property list<string>|null $events
 * @property bool $is_active
 */
class AlertWebhook extends Model
{
    protected $table = 'alert_webhooks';

    protected $fillable = [
        'user_id', 'name', 'channel', 'encrypted_target', 'chat_id', 'notify_on_down', 'events', 'is_active',
    ];

    protected $casts = [
        'notify_on_down' => 'boolean',
        'events' => 'array',
        'is_active' => 'boolean',
    ];
}
