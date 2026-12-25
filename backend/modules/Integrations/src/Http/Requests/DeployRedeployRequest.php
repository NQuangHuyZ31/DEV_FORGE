<?php

declare(strict_types=1);

namespace Modules\Integrations\Http\Requests;

use Modules\Core\Http\Requests\ApiFormRequest;

class DeployRedeployRequest extends ApiFormRequest
{
    /** @return array<string, array<int, string>> */
    public function rules(): array
    {
        return [
            'provider' => ['required', 'string', 'in:'.implode(',', (array) config('integrations.deploy_providers', []))],
            'project_id' => ['required', 'string', 'max:200'],
            'deployment_id' => ['required', 'string', 'max:200'],
        ];
    }
}
