<?php

declare(strict_types=1);

namespace Modules\ApiClient\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class ApiFolder extends Model
{
    use SoftDeletes;

    protected $table = 'api_folders';

    protected $fillable = [
        'user_id',
        'parent_id',
        'name',
    ];

    /**
     * @return BelongsTo<ApiFolder, $this>
     */
    public function parent(): BelongsTo
    {
        return $this->belongsTo(self::class, 'parent_id');
    }

    /**
     * @return HasMany<ApiFolder, $this>
     */
    public function children(): HasMany
    {
        return $this->hasMany(self::class, 'parent_id');
    }

    /**
     * @return HasMany<ApiSavedRequest, $this>
     */
    public function requests(): HasMany
    {
        return $this->hasMany(ApiSavedRequest::class, 'folder_id');
    }
}
