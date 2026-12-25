<?php

declare(strict_types=1);

namespace Modules\Integrations\Http\Requests;

use Modules\Core\Http\Requests\ApiFormRequest;

class CloudStorageTransferRequest extends ApiFormRequest
{
    /** @return array<string, array<int, string>> */
    public function rules(): array
    {
        $cloudIn = 'in:'.implode(',', (array) config('integrations.cloud_storage_providers', []));

        return [
            'source_provider' => ['required', 'string', $cloudIn],
            'target_provider' => ['required', 'string', $cloudIn],
            'target_folder' => ['nullable', 'string', 'max:300', 'not_regex:/\.\./'],
            'mode' => ['required', 'string', 'in:copy,move'],
            'items' => ['required', 'array', 'min:1', 'max:20'],
            'items.*.object_key' => ['required', 'string', 'max:500', 'not_regex:/\.\./'],
            'items.*.name' => ['required', 'string', 'max:255'],
            'items.*.url' => ['required', 'url', 'max:1000'],
            'items.*.mime_type' => ['nullable', 'string', 'max:120'],
        ];
    }
}
