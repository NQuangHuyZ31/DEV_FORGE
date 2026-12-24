<?php

declare(strict_types=1);

namespace Modules\Core\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * Stores global website maintenance mode configuration.
 *
 * @property int $id
 * @property bool $enabled
 * @property string|null $title
 * @property string|null $message
 * @property \Illuminate\Support\Carbon|null $estimated_end_at
 * @property bool $allow_admin_bypass
 * @property int|null $updated_by
 */
class MaintenanceSetting extends Model
{
    protected $table = 'maintenance_settings';

    protected $fillable = [
        'enabled',
        'title',
        'message',
        'estimated_end_at',
        'allow_admin_bypass',
        'updated_by',
    ];

    protected function casts(): array
    {
        return [
            'enabled' => 'boolean',
            'allow_admin_bypass' => 'boolean',
            'estimated_end_at' => 'datetime',
        ];
    }
}
