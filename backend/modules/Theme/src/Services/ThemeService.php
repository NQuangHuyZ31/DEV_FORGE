<?php

declare(strict_types=1);

namespace Modules\Theme\Services;

use App\Models\User;
use Modules\Theme\Repositories\Interfaces\ThemeRepositoryInterface;

/**
 * Manages global seasonal/festival UI theme and default effect settings.
 */
class ThemeService
{
    /** @var array<int, string> */
    public const AVAILABLE_THEMES = [
        'default',
        'winter',
        'summer',
        'tet',
        'christmas',
        'halloween',
        'sakura',
        'cyberpunk',
        'aurora',
    ];

    public function __construct(
        private readonly ThemeRepositoryInterface $themes,
    ) {}

    /**
     * @return array{
     *     active_theme: string,
     *     effects_enabled: bool,
     *     click_burst: bool,
     *     cursor_trail: bool,
     *     card_spotlight: bool,
     *     ambient_particles: bool
     * }
     */
    public function getCurrentSettings(): array
    {
        $record = $this->themes->getCurrent();

        if ($record === null) {
            return [
                'active_theme' => 'default',
                'effects_enabled' => true,
                'click_burst' => true,
                'click_ripple' => true,
                'cursor_trail' => true,
                'card_spotlight' => true,
                'ambient_particles' => true,
                'custom_config' => null,
            ];
        }

        return [
            'active_theme' => $record->active_theme,
            'effects_enabled' => $record->effects_enabled,
            'click_burst' => $record->click_burst,
            'click_ripple' => (bool) ($record->click_ripple ?? true),
            'cursor_trail' => $record->cursor_trail,
            'card_spotlight' => $record->card_spotlight,
            'ambient_particles' => $record->ambient_particles,
            'custom_config' => $record->custom_config,
        ];
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    public function updateSettings(User $admin, array $data): array
    {
        $saved = $this->themes->saveCurrent([
            'active_theme' => $data['active_theme'],
            'effects_enabled' => (bool) ($data['effects_enabled'] ?? true),
            'click_burst' => (bool) ($data['click_burst'] ?? true),
            'click_ripple' => (bool) ($data['click_ripple'] ?? true),
            'cursor_trail' => (bool) ($data['cursor_trail'] ?? true),
            'card_spotlight' => (bool) ($data['card_spotlight'] ?? true),
            'ambient_particles' => (bool) ($data['ambient_particles'] ?? true),
            'custom_config' => $data['custom_config'] ?? null,
            'updated_by' => $admin->getKey(),
        ]);

        return [
            'active_theme' => $saved->active_theme,
            'effects_enabled' => $saved->effects_enabled,
            'click_burst' => $saved->click_burst,
            'click_ripple' => (bool) ($saved->click_ripple ?? true),
            'cursor_trail' => $saved->cursor_trail,
            'card_spotlight' => $saved->card_spotlight,
            'ambient_particles' => $saved->ambient_particles,
            'custom_config' => $saved->custom_config,
        ];
    }
}
