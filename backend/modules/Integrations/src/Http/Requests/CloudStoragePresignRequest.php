<?php

declare(strict_types=1);

namespace Modules\Integrations\Http\Requests;

use Modules\Core\Http\Requests\ApiFormRequest;

class CloudStoragePresignRequest extends ApiFormRequest
{
    /** @return array<string, array<int, string>> */
    public function rules(): array
    {
        return [
            'provider' => ['required', 'string', 'in:'.implode(',', (array) config('integrations.cloud_storage_providers', []))],
            'filename' => ['required', 'string', 'max:255'],
            'mime_type' => ['required', 'string', 'in:'.implode(',', (array) config('integrations.allowed_mime_types', []))],
            'size_bytes' => ['required', 'integer', 'min:1', 'max:52428800'],
            'folder' => ['nullable', 'string', 'max:300', 'not_regex:/\.\./'],
        ];
    }
}
