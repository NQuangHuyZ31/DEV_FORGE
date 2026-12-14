<?php

declare(strict_types=1);

namespace Modules\Notes\Http\Requests;

use Modules\Core\Http\Requests\ApiFormRequest;

class SaveNoteRequest extends ApiFormRequest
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
            'title' => ['required', 'string', 'max:200'],
            'content' => ['nullable', 'string', 'max:100000'],
            'tags' => ['nullable', 'array'],
            'tags.*' => ['string', 'max:40'],
            'is_pinned' => ['nullable', 'boolean'],
        ];
    }
}
