<?php

declare(strict_types=1);

namespace Modules\Ai\Http\Requests;

use Modules\Core\Http\Requests\ApiFormRequest;

class CompleteAiPromptRequest extends ApiFormRequest
{
    /** @return array<string, array<int, string>> */
    public function rules(): array
    {
        return [
            'prompt' => ['required', 'string', 'max:16000'],
            'system_prompt' => ['nullable', 'string', 'max:4000'],
            'connection_id' => ['nullable', 'integer', 'min:1'],
            'task_role' => ['nullable', 'string', 'in:'.implode(',', (array) config('ai.task_roles', []))],
        ];
    }
}
