<?php

declare(strict_types=1);

namespace Modules\ApiClient\Http\Requests;

use Modules\Core\Http\Requests\ApiFormRequest;

class CreateFolderRequest extends ApiFormRequest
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
            'name' => ['required', 'string', 'max:120'],
            'parent_id' => ['nullable', 'integer', 'min:1'],
        ];
    }
}
