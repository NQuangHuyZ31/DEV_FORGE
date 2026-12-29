<?php

declare(strict_types=1);

namespace Modules\Core\Http\Requests;

class TrackToolUsageRequest extends ApiFormRequest
{
    /** @return array<string, array<int, string>> */
    public function rules(): array
    {
        return [
            'tool_id' => ['required', 'string', 'max:64', 'regex:/^[a-z0-9-]+$/'],
            'path' => ['required', 'string', 'max:255'],
        ];
    }
}
