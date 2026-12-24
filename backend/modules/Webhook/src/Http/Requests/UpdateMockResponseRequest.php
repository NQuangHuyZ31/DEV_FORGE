<?php

declare(strict_types=1);

namespace Modules\Webhook\Http\Requests;

use Modules\Core\Http\Requests\ApiFormRequest;

class UpdateMockResponseRequest extends ApiFormRequest
{
    /** @return array<string, array<int, string>> */
    public function rules(): array
    {
        return [
            'endpoint_id' => ['required', 'integer', 'min:1'],
            'name' => ['sometimes', 'string', 'max:120'],
            'response_status' => ['required', 'integer', 'min:100', 'max:599'],
            'response_content_type' => ['required', 'string', 'max:120'],
            'response_body' => ['nullable', 'string', 'max:65535'],
            'response_headers' => ['nullable', 'array', 'max:20'],
            'response_headers.*' => ['nullable', 'string', 'max:1000'],
            'response_delay_ms' => ['nullable', 'integer', 'min:0', 'max:5000'],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }
}
