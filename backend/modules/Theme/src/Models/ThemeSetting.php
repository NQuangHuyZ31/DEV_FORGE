<?php

declare(strict_types=1);

namespace Modules\Theme\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * Global website theme and interactive effects configuration.
 *
 * @property int $id
 * @property string $active_theme
 * @property bool $effects_enabled
 * @property bool $click_burst
 * @property bool $click_ripple
 * @property bool $cursor_trail
 * @property bool $card_spotlight
 * @property bool $ambient_particles
 * @property array<string, mixed>|null $custom_config
 * @property int|null $updated_by
 */
class ThemeSetting extends Model
{
    protected $fillable = [
        'active_theme',
        'effects_enabled',
        'click_burst',
        'click_ripple',
        'cursor_trail',
        'card_spotlight',
        'ambient_particles',
        'custom_config',
        'updated_by',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'effects_enabled' => 'boolean',
            'click_burst' => 'boolean',
            'click_ripple' => 'boolean',
            'cursor_trail' => 'boolean',
            'card_spotlight' => 'boolean',
            'ambient_particles' => 'boolean',
            'custom_config' => 'array',
        ];
    }
}
