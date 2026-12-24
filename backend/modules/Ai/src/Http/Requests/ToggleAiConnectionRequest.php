<?php

declare(strict_types=1);

namespace Modules\Ai\Http\Requests;

use Modules\Core\Http\Requests\ApiFormRequest;

class ToggleAiConnectionRequest extends ApiFormRequest
{
    /** @return array<string, array<int, string>> */
    public function rules(): array
    {
        return [
            'id' => ['required', 'integer', 'min:1'],
            'is_active' => ['required', 'boolean'],
        ];
    }
}
