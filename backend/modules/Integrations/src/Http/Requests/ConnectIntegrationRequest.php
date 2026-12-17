<?php

declare(strict_types=1);

namespace Modules\Integrations\Http\Requests;

use Modules\Core\Http\Requests\ApiFormRequest;

class ConnectIntegrationRequest extends ApiFormRequest
{
    /** @return array<string, array<int, string>> */
    public function rules(): array
    {
        return [
            'provider' => ['required', 'string', 'in:github'],
            'token' => ['required', 'string', 'min:10', 'max:300'],
        ];
    }
}
