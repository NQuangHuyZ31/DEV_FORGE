<?php

declare(strict_types=1);

namespace Modules\Integrations\Models;

use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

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

    /** @return BelongsTo<User, $this> */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
