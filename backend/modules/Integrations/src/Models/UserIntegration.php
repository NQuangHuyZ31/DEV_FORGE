<?php

declare(strict_types=1);

namespace Modules\Integrations\Models;

use Illuminate\Database\Eloquent\Model;

class UserIntegration extends Model
{
    protected $table = 'user_integrations';

    protected $fillable = [
        'user_id',
        'provider',
        'account_username',
        'encrypted_token',
        'metadata',
    ];

    protected $hidden = [
        'encrypted_token',
    ];

    protected $casts = [
        'metadata' => 'array',
    ];
}
