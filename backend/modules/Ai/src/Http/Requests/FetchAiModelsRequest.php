<?php

declare(strict_types=1);

namespace Modules\Ai\Http\Requests;

use Modules\Core\Http\Requests\ApiFormRequest;

class FetchAiModelsRequest extends ApiFormRequest
{
    /** @return array<string, array<int, string>> */
    public function rules(): array
    {
        return [
            'provider' => ['required', 'string', 'in:'.implode(',', array_keys((array) config('ai.providers', [])))],
            'api_key' => ['nullable', 'string', 'max:500'],
            'connection_id' => ['nullable', 'integer', 'min:1'],
            'base_url' => ['nullable', 'url', 'max:500'],
        ];
    }
}
