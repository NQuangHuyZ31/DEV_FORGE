<?php

declare(strict_types=1);

namespace Modules\ApiClient\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class ApiEnvironment extends Model
{
    use SoftDeletes;

    protected $table = 'api_environments';

    protected $fillable = [
        'user_id',
        'name',
        'variables',
        'is_active',
    ];

    protected $casts = [
        'variables' => 'array',
        'is_active' => 'boolean',
    ];
}
