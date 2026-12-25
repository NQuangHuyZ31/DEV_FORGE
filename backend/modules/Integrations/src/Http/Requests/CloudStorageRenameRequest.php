<?php

declare(strict_types=1);

namespace Modules\Integrations\Http\Requests;

use Modules\Core\Http\Requests\ApiFormRequest;

class CloudStorageRenameRequest extends ApiFormRequest
{
    /** @return array<string, array<int, string>> */
    public function rules(): array
    {
        return [
            'provider' => ['required', 'string', 'in:'.implode(',', (array) config('integrations.cloud_storage_providers', []))],
            'object_key' => ['required', 'string', 'max:500', 'not_regex:/\.\./'],
            'new_name' => ['required', 'string', 'max:200', 'not_regex:/\.\./'],
        ];
    }
}
