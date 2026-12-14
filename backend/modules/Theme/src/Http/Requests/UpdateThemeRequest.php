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
            'cursor_trail' => ['sometimes', 'boolean'],
            'card_spotlight' => ['sometimes', 'boolean'],
            'ambient_particles' => ['sometimes', 'boolean'],
        ];
    }
}
