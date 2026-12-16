<?php

declare(strict_types=1);

namespace Modules\Theme\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Modules\Theme\Services\ThemeService;

class UpdateThemeRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            'active_theme' => ['required', 'string', Rule::in(ThemeService::AVAILABLE_THEMES)],
            'effects_enabled' => ['sometimes', 'boolean'],
            'click_burst' => ['sometimes', 'boolean'],
            'click_ripple' => ['sometimes', 'boolean'],
            'cursor_trail' => ['sometimes', 'boolean'],
            'card_spotlight' => ['sometimes', 'boolean'],
            'ambient_particles' => ['sometimes', 'boolean'],
            'custom_config' => ['sometimes', 'nullable', 'array'],
            'custom_config.clickStyle' => ['sometimes', 'string', Rule::in(['themed-shapes', 'confetti', 'fireworks', 'starburst'])],
            'custom_config.ambientStyle' => ['sometimes', 'string', Rule::in(['auto', 'snowfall', 'petals', 'fireflies', 'bubbles', 'matrix', 'stars', 'none'])],
            'custom_config.trailStyle' => ['sometimes', 'string', Rule::in(['glow', 'ring', 'sparkle'])],
            'custom_config.accentColor' => ['sometimes', 'nullable', 'string', 'max:32'],
            'custom_config.customGlyphs' => ['sometimes', 'nullable', 'string', 'max:32'],
        ];
    }
}
