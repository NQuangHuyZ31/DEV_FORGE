<?php

declare(strict_types=1);

return [
    'max_batch_size' => (int) env('TELEMETRY_MAX_BATCH_SIZE', 50),
    'retention_days' => (int) env('TELEMETRY_RETENTION_DAYS', 90),

    /*
    |--------------------------------------------------------------------------
    | Allowed First-Party Telemetry Events (event_name => category)
    |--------------------------------------------------------------------------
    | Add new events here to track additional system actions without migrations.
    */
    'allowed_events' => [
        'tool.opened' => 'navigation',
        'feature.used' => 'feature',
        'search.performed' => 'search',
        'ai.prompt_sent' => 'ai',
        'cloud.sync_completed' => 'cloud',
        'export.generated' => 'feature',
        'feedback.submitted' => 'support',
        'error.client' => 'error',
    ],
];
