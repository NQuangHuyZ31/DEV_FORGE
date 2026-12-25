<?php

declare(strict_types=1);

namespace Modules\Auth\Http\Requests;

use Modules\Core\Http\Requests\ApiFormRequest;

class UpdatePreferencesRequest extends ApiFormRequest
{
    /** @return array<string, array<int, string>> */
    public function rules(): array
    {
        return [
            'pinned_tools' => ['sometimes', 'array', 'max:30'],
            'pinned_tools.*' => ['string', 'max:64'],
            'collapsed_groups' => ['sometimes', 'array', 'max:20'],
            'collapsed_groups.*' => ['string', 'max:64'],
        ];
    }
}
