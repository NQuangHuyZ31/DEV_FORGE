<?php

declare(strict_types=1);

namespace Modules\Webhook\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class WebhookRequest extends Model
{
    public $timestamps = false;

    protected $table = 'webhook_requests';

    protected $fillable = [
        'endpoint_id',
        'method',
        'ip_address',
        'headers',
        'query_params',
        'body',
        'content_type',
        'size_bytes',
        'received_at',
    ];

    protected $casts = [
        'headers' => 'array',
        'query_params' => 'array',
        'size_bytes' => 'integer',
        'received_at' => 'datetime',
    ];

    /** @return BelongsTo<WebhookEndpoint, $this> */
    public function endpoint(): BelongsTo
    {
        return $this->belongsTo(WebhookEndpoint::class, 'endpoint_id');
    }
}
