<?php

declare(strict_types=1);

namespace Modules\ApiClient\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class ApiSavedRequest extends Model
{
    use SoftDeletes;

    protected $table = 'api_saved_requests';

    protected $fillable = [
        'user_id',
        'folder_id',
        'name',
        'method',
        'url',
        'payload',
    ];

    protected $casts = [
        'payload' => 'array',
    ];

    /**
     * @return BelongsTo<ApiFolder, $this>
     */
    public function folder(): BelongsTo
    {
        return $this->belongsTo(ApiFolder::class, 'folder_id');
    }
}
