<?php

declare(strict_types=1);

namespace Modules\Integrations\Http\Requests;

use Modules\Core\Http\Requests\ApiFormRequest;

class ConnectIntegrationRequest extends ApiFormRequest
{
    /** @return array<string, array<int, string>> */
    public function rules(): array
    {
        $allProviders = array_merge(
            (array) config('integrations.other_providers', []),
            (array) config('integrations.cloud_storage_providers', []),
            (array) config('integrations.deploy_providers', []),
        );
        $deployIn = implode(',', (array) config('integrations.deploy_providers', []));

        return [
            'provider' => ['required', 'string', 'in:'.implode(',', $allProviders)],
            'token' => ['required_if:provider,github', 'nullable', 'string', 'min:10', 'max:300'],
            'credentials' => ['required_unless:provider,github', 'nullable', 'array'],
            'credentials.access_key_id' => ['required_if:provider,aws_s3', 'nullable', 'string', 'max:128'],
            'credentials.secret_access_key' => ['required_if:provider,aws_s3', 'nullable', 'string', 'max:256'],
            'credentials.api_key' => ['required_if:provider,cloudinary', 'nullable', 'string', 'max:128'],
            'credentials.api_secret' => ['required_if:provider,cloudinary', 'nullable', 'string', 'max:256'],
            'credentials.client_id' => ['required_if:provider,google_drive', 'nullable', 'string', 'max:256'],
            'credentials.client_secret' => ['required_if:provider,google_drive', 'nullable', 'string', 'max:256'],
            'credentials.refresh_token' => ['required_if:provider,google_drive', 'nullable', 'string', 'max:1024'],
            'credentials.token' => ["required_if:provider,{$deployIn}", 'nullable', 'string', 'min:8', 'max:512'],
            'config' => ['required_if:provider,aws_s3,cloudinary,cloudflare_pages', 'nullable', 'array'],
            'config.region' => ['required_if:provider,aws_s3', 'nullable', 'string', 'max:64'],
            'config.bucket' => ['required_if:provider,aws_s3', 'nullable', 'string', 'max:128'],
            'config.prefix' => ['nullable', 'string', 'max:128'],
            'config.endpoint' => ['nullable', 'url', 'max:255'],
            'config.public_url' => ['nullable', 'url', 'max:255'],
            'config.cloud_name' => ['required_if:provider,cloudinary', 'nullable', 'string', 'max:128'],
            'config.folder' => ['nullable', 'string', 'max:128'],
            'config.root_folder_id' => ['nullable', 'string', 'max:128'],
            'config.team_id' => ['nullable', 'string', 'max:128'],
            'config.account_id' => ['required_if:provider,cloudflare_pages', 'nullable', 'string', 'max:128'],
        ];
    }
}
