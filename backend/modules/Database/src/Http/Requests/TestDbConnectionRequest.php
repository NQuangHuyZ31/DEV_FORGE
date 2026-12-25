<?php

declare(strict_types=1);

namespace Modules\Database\Http\Requests;

use Modules\Core\Http\Requests\ApiFormRequest;

class TestDbConnectionRequest extends ApiFormRequest
{
    /** @return array<string, array<int, string>> */
    public function rules(): array
    {
        return [
            'connection_id' => ['nullable', 'integer', 'min:1'],
            'driver' => ['required_without:connection_id', 'string', 'in:'.implode(',', (array) config('database_module.drivers', []))],
            'host' => ['required_without:connection_id', 'string', 'max:255', 'regex:/^[a-zA-Z0-9.\-:\[\]]+$/'],
            'port' => ['required_without:connection_id', 'integer', 'min:1', 'max:65535'],
            'database_name' => ['required_without:connection_id', 'string', 'max:120', 'regex:/^[^\s;\x00-\x1F\x7F]+$/'],
            'username' => ['required_without:connection_id', 'string', 'max:120'],
            'password' => ['nullable', 'string', 'max:500'],
            'ssl_mode' => ['nullable', 'string', 'in:'.implode(',', (array) config('database_module.ssl_modes', []))],
        ];
    }
}
