<?php

declare(strict_types=1);

namespace Modules\Core\Http\Requests;

/**
 * Shared FormRequest validating a positive integer resource ID.
 */
class ResourceIdRequest extends ApiFormRequest
{
    public function rules(): array
    {
        return [
            'id' => ['required', 'integer', 'min:1'],
        ];
    }
}
