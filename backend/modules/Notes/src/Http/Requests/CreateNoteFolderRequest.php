<?php

declare(strict_types=1);

namespace Modules\Notes\Http\Requests;

use Modules\Core\Http\Requests\ApiFormRequest;

class CreateNoteFolderRequest extends ApiFormRequest
{
    /**
     * @return array<string, array<int, string>>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:120'],
        ];
    }
}
