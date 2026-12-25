<?php

declare(strict_types=1);

namespace Modules\Database\Http\Requests;

use Modules\Core\Http\Requests\ApiFormRequest;

class SaveDbConnectionRequest extends ApiFormRequest
{
    /** @return array<string, array<int, string>> */
    public function rules(): array
    {
        return [
            'id' => ['nullable', 'integer', 'min:1'],
            'name' => ['required', 'string', 'max:120'],
            'driver' => ['required', 'string', 'in:'.implode(',', (array) config('database_module.drivers', []))],
            'host' => ['required', 'string', 'max:255', 'regex:/^[a-zA-Z0-9.\-:\[\]]+$/'],
            'port' => ['required', 'integer', 'min:1', 'max:65535'],
            'database_name' => ['required', 'string', 'max:120', 'regex:/^[^\s;\x00-\x1F\x7F]+$/'],
            'username' => ['required', 'string', 'max:120'],
            'password' => ['nullable', 'string', 'max:500'],
            'ssl_mode' => ['nullable', 'string', 'in:'.implode(',', (array) config('database_module.ssl_modes', []))],
        ];
    }
}
