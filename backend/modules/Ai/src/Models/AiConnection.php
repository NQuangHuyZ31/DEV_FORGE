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
        'is_default',
        'is_active',
        'last_tested_at',
    ];

    protected $hidden = [
        'encrypted_api_key',
    ];

    protected $casts = [
        'is_default' => 'boolean',
        'is_active' => 'boolean',
        'last_tested_at' => 'datetime',
    ];
}
