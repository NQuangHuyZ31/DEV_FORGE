<?php

declare(strict_types=1);

namespace Modules\Webhook\Http\Requests;

use Modules\Core\Http\Requests\ApiFormRequest;

class SendOutboundWebhookRequest extends ApiFormRequest
{
    /** @return array<string, array<int, string>> */
    public function rules(): array
    {
        return [
            'url' => ['required', 'url', 'max:500'],
            'method' => ['required', 'string', 'in:POST,PUT,PATCH,DELETE,GET'],
            'headers' => ['nullable', 'array', 'max:30'],
            'headers.*' => ['nullable', 'string', 'max:2000'],
            'body' => ['nullable', 'string', 'max:262144'],
        ];
    }
}
