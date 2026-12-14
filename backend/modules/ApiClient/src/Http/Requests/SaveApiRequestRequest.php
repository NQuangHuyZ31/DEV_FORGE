<?php

declare(strict_types=1);

namespace Modules\ApiClient\Http\Requests;

use Modules\Core\Http\Requests\ApiFormRequest;

class SaveApiRequestRequest extends ApiFormRequest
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
            'id' => ['nullable', 'integer', 'min:1'],
            'folder_id' => ['required', 'integer', 'min:1'],
            'name' => ['required', 'string', 'max:160'],
            'method' => ['required', 'string', 'in:GET,POST,PUT,PATCH,DELETE'],
            'url' => ['required', 'string', 'max:4000'],
            'payload' => ['nullable', 'array'],
        ];
    }
}
