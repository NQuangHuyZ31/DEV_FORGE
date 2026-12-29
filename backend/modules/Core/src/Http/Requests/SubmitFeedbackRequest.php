<?php

declare(strict_types=1);

namespace Modules\Core\Http\Requests;

class SubmitFeedbackRequest extends ApiFormRequest
{
    /** @return array<string, array<int, string>> */
    public function rules(): array
    {
        return [
            'type' => ['required', 'string', 'in:bug,feature,support,other'],
            'subject' => ['required', 'string', 'min:3', 'max:180'],
            'message' => ['required', 'string', 'min:5', 'max:4000'],
            'contact_email' => ['nullable', 'email', 'max:180'],
            'page_path' => ['nullable', 'string', 'max:255'],
        ];
    }
}
