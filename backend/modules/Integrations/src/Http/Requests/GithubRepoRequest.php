<?php

declare(strict_types=1);

namespace Modules\Integrations\Http\Requests;

use Modules\Core\Http\Requests\ApiFormRequest;

class GithubRepoRequest extends ApiFormRequest
{
    /** @return array<string, array<int, string>> */
    public function rules(): array
    {
        return [
            'owner' => ['required', 'string', 'regex:/^[A-Za-z0-9_.-]+$/', 'max:100'],
            'repo' => ['required', 'string', 'regex:/^[A-Za-z0-9_.-]+$/', 'max:100'],
            'branch' => ['nullable', 'string', 'max:160'],
            'sha' => ['nullable', 'string', 'regex:/^[a-fA-F0-9]{6,40}$/'],
            'state' => ['nullable', 'string', 'in:open,closed,all'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
            'page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ];
    }
}
