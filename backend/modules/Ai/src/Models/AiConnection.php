<?php

declare(strict_types=1);

namespace Modules\Ai\Models;

use Illuminate\Database\Eloquent\Model;

class AiConnection extends Model
{
    protected $table = 'ai_connections';

    protected $fillable = [
        'user_id',
        'provider',
        'label',
        'encrypted_api_key',
        'base_url',
        'model',
        'temperature',
        'max_tokens',
        'system_instruction',
        'task_role',
        'is_default',
        'is_fallback',
        'is_active',
        'last_tested_at',
        'total_requests',
        'total_tokens',
        'last_latency_ms',
        'last_error',
    ];

    protected $hidden = [
        'encrypted_api_key',
    ];

    protected $casts = [
        'temperature' => 'float',
        'max_tokens' => 'integer',
        'is_default' => 'boolean',
        'is_fallback' => 'boolean',
        'is_active' => 'boolean',
        'last_tested_at' => 'datetime',
        'total_requests' => 'integer',
        'total_tokens' => 'integer',
        'last_latency_ms' => 'integer',
    ];
}
