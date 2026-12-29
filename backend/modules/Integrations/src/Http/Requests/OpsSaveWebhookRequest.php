<?php

declare(strict_types=1);

namespace Modules\Integrations\Http\Requests;

use Modules\Core\Http\Requests\ApiFormRequest;

class OpsSaveWebhookRequest extends ApiFormRequest
{
    /** @return array<string, array<int, string>> */
    public function rules(): array
    {
        return [
            'id' => ['nullable', 'integer', 'min:1'],
            'channel' => ['required', 'string', 'max:40'],
            'name' => ['required', 'string', 'max:120'],
            'target' => ['required', 'string', 'max:1000'],
            'chat_id' => ['nullable', 'string', 'max:120'],
            'notify_on_down' => ['sometimes', 'boolean'],
            'events' => ['nullable', 'array'],
            'events.*' => ['string', 'max:80'],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }
}
