<?php

declare(strict_types=1);

namespace Modules\Integrations\Models;

use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Persisted metadata and public URL for an image uploaded to a user's cloud storage.
 */
class SavedCloudImage extends Model
{
    protected $table = 'saved_cloud_images';

    /** @var list<string> */
    protected $fillable = [
        'user_id',
        'provider',
        'bucket',
        'object_key',
        'url',
        'filename',
        'mime_type',
        'size_bytes',
        'width',
        'height',
    ];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'size_bytes' => 'integer',
            'width' => 'integer',
            'height' => 'integer',
        ];
    }

    /** @return BelongsTo<User, $this> */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
