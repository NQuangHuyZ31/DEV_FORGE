<?php

declare(strict_types=1);

namespace Modules\Core\Http\Requests;

class TrackTelemetryBatchRequest extends ApiFormRequest
{
    /** @return array<string, array<int, string>> */
    public function rules(): array
    {
        $allowedEvents = array_keys((array) config('telemetry.allowed_events', ['tool.opened' => 'navigation']));
        $maxBatch = max(1, (int) config('telemetry.max_batch_size', 50));

        return [
            'events' => ['required', 'array', 'min:1', "max:{$maxBatch}"],
            'events.*.event_name' => ['required', 'string', 'max:64', 'in:'.implode(',', $allowedEvents)],
            'events.*.tool_id' => ['nullable', 'string', 'max:64', 'regex:/^[a-z0-9-]+$/'],
            'events.*.path' => ['nullable', 'string', 'max:255'],
            'events.*.target' => ['nullable', 'string', 'max:120'],
            'events.*.properties' => ['nullable', 'array'],
        ];
    }
}
