<?php

declare(strict_types=1);

namespace Modules\Database\Http\Requests;

use Modules\Core\Http\Requests\ApiFormRequest;

class RunDbQueryRequest extends ApiFormRequest
{
    /** @return array<string, array<int, string>> */
    public function rules(): array
    {
        return [
            'connection_id' => ['required', 'integer', 'min:1'],
            'sql' => ['required', 'string', 'max:20000'],
            'allow_write' => ['nullable', 'boolean'],
        ];
    }
}
