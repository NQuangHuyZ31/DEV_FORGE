<?php

declare(strict_types=1);

namespace Modules\Integrations\Http\Requests;

use Modules\Core\Http\Requests\ApiFormRequest;

class DeployCreateProjectRequest extends ApiFormRequest
{
    /** @return array<string, array<int, string>> */
    public function rules(): array
    {
        return [
            'provider' => ['required', 'string', 'in:'.implode(',', (array) config('integrations.deploy_providers', []))],
            'name' => ['required', 'string', 'regex:/^[a-z0-9][a-z0-9._-]{0,99}$/'],
            'repo' => ['required', 'string', 'regex:/^[a-zA-Z0-9._-]+\/[a-zA-Z0-9._-]+$/'],
            'branch' => ['required', 'string', 'max:120'],
            'framework' => ['nullable', 'string', 'max:60'],
            'build_command' => ['nullable', 'string', 'max:250'],
            'install_command' => ['nullable', 'string', 'max:250'],
            'output_directory' => ['nullable', 'string', 'max:200'],
            'root_directory' => ['nullable', 'string', 'max:200'],
            'env_vars' => ['nullable', 'array', 'max:30'],
            'env_vars.*.key' => ['required_with:env_vars', 'string', 'regex:/^[A-Za-z_][A-Za-z0-9_]*$/', 'max:128'],
            'env_vars.*.value' => ['required_with:env_vars', 'string', 'max:4096'],
            'env_vars.*.targets' => ['nullable', 'array'],
            'env_vars.*.targets.*' => ['string', 'in:production,preview,development'],
        ];
    }
}
