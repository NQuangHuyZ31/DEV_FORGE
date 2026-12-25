<?php

declare(strict_types=1);

namespace Modules\Integrations\Http\Requests;

use Modules\Core\Http\Requests\ApiFormRequest;

class CloudStorageFolderRequest extends ApiFormRequest
{
    /** @return array<string, array<int, string>> */
    public function rules(): array
    {
        return [
            'provider' => ['required', 'string', 'in:aws_s3,cloudinary,google_drive'],
            'folder' => ['required', 'string', 'max:300', 'not_regex:/\.\./'],
        ];
    }
}
