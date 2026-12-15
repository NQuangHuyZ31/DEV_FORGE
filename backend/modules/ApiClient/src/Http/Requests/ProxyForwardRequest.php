<?php

declare(strict_types=1);

namespace Modules\ApiClient\Http\Requests;

use Modules\Core\Http\Requests\ApiFormRequest;

class ProxyForwardRequest extends ApiFormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, array<int, string>>
     */
    public function rules(): array
    {
        return [
            'url' => ['required', 'url', 'max:4000'],
            'method' => ['required', 'string', 'in:GET,POST,PUT,PATCH,DELETE'],
            'headers' => ['nullable', 'array'],
            'data' => ['nullable', 'string', 'max:1048576'],
            'timeoutMs' => ['nullable', 'integer', 'min:1000', 'max:30000'],
        ];
    }
}
