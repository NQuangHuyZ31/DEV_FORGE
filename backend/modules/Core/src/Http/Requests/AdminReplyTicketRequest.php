<?php

declare(strict_types=1);

namespace Modules\Core\Http\Requests;

class AdminReplyTicketRequest extends ApiFormRequest
{
    /** @return array<string, array<int, string>> */
    public function rules(): array
    {
        return [
            'id' => ['required', 'integer', 'min:1'],
            'status' => ['required', 'string', 'in:open,in_progress,resolved,closed'],
            'admin_reply' => ['nullable', 'string', 'max:4000'],
        ];
    }
}
