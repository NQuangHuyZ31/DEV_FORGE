<?php

declare(strict_types=1);

namespace Modules\Regex\Http\Requests;

use Modules\Core\Http\Requests\ApiFormRequest;

class SaveRegexPresetRequest extends ApiFormRequest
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
            'name' => ['required', 'string', 'max:120'],
            'category' => ['required', 'string', 'in:web,format,validation,vietnam,custom'],
            'pattern' => ['required', 'string', 'max:5000'],
            'flags' => ['nullable', 'string', 'max:16'],
            'description' => ['nullable', 'string', 'max:500'],
            'sample_text' => ['nullable', 'string', 'max:20000'],
        ];
    }
}
