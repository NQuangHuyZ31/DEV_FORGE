<?php

declare(strict_types=1);

namespace Modules\Integrations\Models;

use Illuminate\Database\Eloquent\Model;

class PinnedIntegrationResource extends Model
{
    protected $table = 'pinned_integration_resources';

    protected $fillable = [
        'user_id',
        'provider',
        'resource_key',
        'label',
        'metadata',
    ];

    protected $casts = [
        'metadata' => 'array',
    ];
}
