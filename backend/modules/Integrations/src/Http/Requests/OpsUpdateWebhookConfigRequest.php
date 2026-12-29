<?php

declare(strict_types=1);

namespace Modules\Integrations\Http\Requests;

use Modules\Core\Http\Requests\ApiFormRequest;

class OpsUpdateWebhookConfigRequest extends ApiFormRequest
{
    /** @return array<string, array<int, string>> */
    public function rules(): array
    {
        return [
            'id' => ['required', 'integer', 'min:1'],
            'events' => ['nullable', 'array'],
            'events.*' => ['string', 'max:80'],
            'notify_on_down' => ['sometimes', 'boolean'],
        ];
    }
}
