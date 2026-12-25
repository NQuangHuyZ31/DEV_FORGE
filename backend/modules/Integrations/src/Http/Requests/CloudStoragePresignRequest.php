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
            'provider' => ['required', 'string', 'in:aws_s3,cloudinary,google_drive'],
            'filename' => ['required', 'string', 'max:255'],
            'mime_type' => ['required', 'string', 'in:image/png,image/jpeg,image/webp,image/gif,image/avif,image/svg+xml,image/x-icon,image/vnd.microsoft.icon,application/octet-stream'],
            'size_bytes' => ['required', 'integer', 'min:1', 'max:52428800'],
            'folder' => ['nullable', 'string', 'max:300', 'not_regex:/\.\./'],
        ];
    }
}
