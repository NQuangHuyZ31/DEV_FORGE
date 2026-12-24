<?php

declare(strict_types=1);

namespace Modules\Webhook\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class WebhookEndpoint extends Model
{
    protected $table = 'webhook_endpoints';

    protected $fillable = [
        'user_id',
        'name',
        'token',
        'response_status',
        'response_content_type',
        'response_body',
        'response_headers',
        'response_delay_ms',
        'is_active',
    ];

    protected $casts = [
        'response_status' => 'integer',
        'response_headers' => 'array',
        'response_delay_ms' => 'integer',
        'is_active' => 'boolean',
    ];

    /** @return HasMany<WebhookRequest, $this> */
    public function requests(): HasMany
    {
        return $this->hasMany(WebhookRequest::class, 'endpoint_id');
    }
}
