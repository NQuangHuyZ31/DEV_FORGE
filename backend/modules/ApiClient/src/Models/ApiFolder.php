<?php

declare(strict_types=1);

namespace Modules\ApiClient\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class ApiFolder extends Model
{
    use SoftDeletes;

    protected $table = 'api_folders';

    protected $fillable = [
        'user_id',
        'name',
    ];

    /**
     * @return HasMany<ApiSavedRequest, $this>
     */
    public function requests(): HasMany
    {
        return $this->hasMany(ApiSavedRequest::class, 'folder_id');
    }
}
