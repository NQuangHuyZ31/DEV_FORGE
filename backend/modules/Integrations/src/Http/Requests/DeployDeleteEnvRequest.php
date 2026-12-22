<?php

declare(strict_types=1);

namespace Modules\Integrations\Http\Requests;

use Modules\Core\Http\Requests\ApiFormRequest;

class DeployDeleteEnvRequest extends ApiFormRequest
{
    /** @return array<string, array<int, string>> */
    public function rules(): array
    {
        return [
            'provider' => ['required', 'string', 'in:vercel,netlify,cloudflare_pages'],
            'project_id' => ['required', 'string', 'max:200'],
            'env_id' => ['required', 'string', 'max:200'],
        ];
    }
}
