<?php

declare(strict_types=1);

namespace Modules\Integrations\Http\Requests;

use Modules\Core\Http\Requests\ApiFormRequest;

class CloudStorageSyncRequest extends ApiFormRequest
{
    /** @return array<string, array<int, string>> */
    public function rules(): array
    {
        $cloudIn = 'in:'.implode(',', (array) config('integrations.cloud_storage_providers', []));

        return [
            'source_provider' => ['required', 'string', $cloudIn],
            'source_folder' => ['nullable', 'string', 'max:300', 'not_regex:/\.\./'],
            'target_provider' => ['required', 'string', $cloudIn],
            'target_folder' => ['nullable', 'string', 'max:300', 'not_regex:/\.\./'],
        ];
    }
}
