<?php

declare(strict_types=1);

namespace Modules\Core\Http\Requests;

class UpdateMaintenanceRequest extends ApiFormRequest
{
    /** @return array<string, array<int, string>> */
    public function rules(): array
    {
        return [
            'enabled' => ['required', 'boolean'],
            'title' => ['nullable', 'string', 'max:160'],
            'message' => ['nullable', 'string', 'max:2000'],
            'estimated_end_at' => ['nullable', 'date'],
            'allow_admin_bypass' => ['sometimes', 'boolean'],
        ];
    }
}
