<?php

declare(strict_types=1);

namespace Modules\Integrations\Http\Requests;

use Modules\Core\Http\Requests\ApiFormRequest;

class CloudStorageSyncRequest extends ApiFormRequest
{
    /** @return array<string, array<int, string>> */
    public function rules(): array
    {
        return [
            'source_provider' => ['required', 'string', 'in:aws_s3,cloudinary'],
            'source_folder' => ['nullable', 'string', 'max:300', 'not_regex:/\.\./'],
            'target_provider' => ['required', 'string', 'in:aws_s3,cloudinary'],
            'target_folder' => ['nullable', 'string', 'max:300', 'not_regex:/\.\./'],
        ];
    }
}
