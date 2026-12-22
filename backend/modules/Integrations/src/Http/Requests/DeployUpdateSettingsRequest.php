<?php

declare(strict_types=1);

namespace Modules\Integrations\Http\Requests;

use Modules\Core\Http\Requests\ApiFormRequest;

class DeployUpdateSettingsRequest extends ApiFormRequest
{
    /** @return array<string, array<int, string>> */
    public function rules(): array
    {
        return [
            'provider' => ['required', 'string', 'in:vercel,netlify,cloudflare_pages'],
            'project_id' => ['required', 'string', 'max:200'],
            'framework' => ['nullable', 'string', 'max:60'],
            'build_command' => ['nullable', 'string', 'max:250'],
            'install_command' => ['nullable', 'string', 'max:250'],
            'output_directory' => ['nullable', 'string', 'max:200'],
            'root_directory' => ['nullable', 'string', 'max:200'],
        ];
    }
}
