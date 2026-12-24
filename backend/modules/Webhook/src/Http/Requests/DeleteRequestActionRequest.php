<?php

declare(strict_types=1);

namespace Modules\Webhook\Http\Requests;

use Modules\Core\Http\Requests\ApiFormRequest;

class DeleteRequestActionRequest extends ApiFormRequest
{
    /** @return array<string, array<int, string>> */
    public function rules(): array
    {
        return [
            'endpoint_id' => ['required', 'integer', 'min:1'],
            'request_id' => ['required', 'integer', 'min:1'],
        ];
    }
}
