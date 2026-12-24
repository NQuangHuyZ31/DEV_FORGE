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
            'provider' => ['required', 'string', 'in:gemini,openai,anthropic,groq,openrouter,custom'],
            'label' => ['required', 'string', 'max:120'],
            'api_key' => ['nullable', 'string', 'max:500'],
            'base_url' => ['nullable', 'url', 'max:500'],
            'model' => ['required', 'string', 'max:120'],
            'is_default' => ['sometimes', 'boolean'],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }
}
