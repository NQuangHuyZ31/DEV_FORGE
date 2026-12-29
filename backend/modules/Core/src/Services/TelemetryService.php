<?php

declare(strict_types=1);

namespace Modules\Core\Services;

use App\Models\User;
use Modules\Core\Repositories\Interfaces\AuditLogRepositoryInterface;
use Modules\Core\Repositories\Interfaces\ToolUsageRepositoryInterface;
use Throwable;

/**
 * Records first-party generic telemetry events (single & batch) and security audit logs.
 */
class TelemetryService
{
    public function __construct(
        private readonly ToolUsageRepositoryInterface $toolUsage,
        private readonly AuditLogRepositoryInterface $auditLogs,
    ) {}

    public function recordToolUsage(?User $user, string $toolId, string $path): void
    {
        $this->recordBatch($user, [[
            'event_name' => 'tool.opened',
            'tool_id' => $toolId,
            'path' => $path,
            'target' => $toolId,
        ]]);
    }

    /**
     * @param  list<array<string, mixed>>  $events
     */
    public function recordBatch(?User $user, array $events): int
    {
        try {
            $allowed = (array) config('telemetry.allowed_events', ['tool.opened' => 'navigation']);
            $now = now();
            $rows = [];

            foreach ($events as $item) {
                $eventName = trim((string) ($item['event_name'] ?? ''));
                if ($eventName === '' || ! array_key_exists($eventName, $allowed)) {
                    continue;
                }
                $toolId = isset($item['tool_id']) && trim((string) $item['tool_id']) !== ''
                    ? mb_substr(trim((string) $item['tool_id']), 0, 64)
                    : null;
                $path = isset($item['path']) && trim((string) $item['path']) !== ''
                    ? mb_substr(trim((string) $item['path']), 0, 255)
                    : null;
                $target = isset($item['target']) && trim((string) $item['target']) !== ''
                    ? mb_substr(trim((string) $item['target']), 0, 120)
                    : $toolId;
                $props = isset($item['properties']) && is_array($item['properties']) && $item['properties'] !== []
                    ? json_encode($item['properties'], JSON_UNESCAPED_UNICODE)
                    : null;

                $rows[] = [
                    'user_id' => $user?->getKey(),
                    'event_name' => mb_substr($eventName, 0, 64),
                    'category' => mb_substr((string) $allowed[$eventName], 0, 32),
                    'target' => $target,
                    'tool_id' => $toolId,
                    'path' => $path,
                    'properties' => $props,
                    'is_authenticated' => $user !== null,
                    'created_at' => $now,
                ];
            }

            if ($rows !== []) {
                $this->toolUsage->recordBatch($rows);
            }

            return count($rows);
        } catch (Throwable) {
            return 0;
        }
    }

    /**
     * @param  array<string, mixed>  $metadata
     */
    public function recordAudit(
        ?User $user,
        string $action,
        ?string $target = null,
        ?string $ipAddress = null,
        array $metadata = [],
        ?string $actorEmail = null,
    ): void {
        try {
            $email = $actorEmail ?? ($user?->email ?? null);
            $this->auditLogs->recordLog([
                'user_id' => $user?->getKey(),
                'actor_email' => $email ? mb_substr($email, 0, 180) : null,
                'action' => mb_substr(trim($action), 0, 64),
                'target' => $target ? mb_substr(trim($target), 0, 120) : null,
                'ip_address' => $ipAddress ? mb_substr(trim($ipAddress), 0, 45) : null,
                'metadata' => $metadata !== [] ? $metadata : null,
                'created_at' => now(),
            ]);
        } catch (Throwable) {
            // Never disrupt user requests on audit logging failure
        }
    }
}
