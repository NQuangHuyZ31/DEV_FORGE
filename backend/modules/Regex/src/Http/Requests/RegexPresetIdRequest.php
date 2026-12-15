<?php

declare(strict_types=1);

namespace Modules\Regex\Http\Requests;

use Modules\Core\Http\Requests\ApiFormRequest;

class RegexPresetIdRequest extends ApiFormRequest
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
            'id' => ['required', 'integer', 'min:1'],
        ];
    }
}
