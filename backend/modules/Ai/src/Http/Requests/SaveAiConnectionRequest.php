<?php

declare(strict_types=1);

namespace Modules\Ai\Http\Requests;

use Modules\Core\Http\Requests\ApiFormRequest;

class SaveAiConnectionRequest extends ApiFormRequest
{
    /** @return array<string, array<int, string>> */
    public function rules(): array
    {
        return [
            'id' => ['nullable', 'integer', 'min:1'],
            'provider' => ['required', 'string', 'in:'.implode(',', array_keys((array) config('ai.providers', [])))],
            'label' => ['required', 'string', 'max:120'],
            'api_key' => ['nullable', 'string', 'max:500'],
            'base_url' => ['nullable', 'url', 'max:500'],
            'model' => ['required', 'string', 'max:120', 'regex:/^[A-Za-z0-9._:\/-]+$/', 'not_regex:/\.\./'],
            'temperature' => ['sometimes', 'numeric', 'min:0', 'max:2'],
            'max_tokens' => ['sometimes', 'integer', 'min:128', 'max:32768'],
            'system_instruction' => ['nullable', 'string', 'max:4000'],
            'task_role' => ['sometimes', 'string', 'in:'.implode(',', (array) config('ai.task_roles', []))],
            'is_default' => ['sometimes', 'boolean'],
            'is_fallback' => ['sometimes', 'boolean'],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }
}
