<?php

declare(strict_types=1);

namespace Modules\Integrations\Http\Requests;

use Modules\Core\Http\Requests\ApiFormRequest;

class DeploySaveEnvRequest extends ApiFormRequest
{
    /** @return array<string, array<int, string>> */
    public function rules(): array
    {
        return [
            'provider' => ['required', 'string', 'in:'.implode(',', (array) config('integrations.deploy_providers', []))],
            'project_id' => ['required', 'string', 'max:200'],
            'env_id' => ['nullable', 'string', 'max:200'],
            'key' => ['required', 'string', 'regex:/^[A-Za-z_][A-Za-z0-9_]*$/', 'max:128'],
            'value' => ['required', 'string', 'max:8192'],
            'targets' => ['required', 'array', 'min:1'],
            'targets.*' => ['required', 'string', 'in:production,preview,development'],
        ];
    }
}
