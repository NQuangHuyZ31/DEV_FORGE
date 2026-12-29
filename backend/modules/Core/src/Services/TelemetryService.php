<?php

declare(strict_types=1);

namespace Modules\Core\Services;

use App\Models\User;
use Modules\Core\Repositories\Interfaces\AuditLogRepositoryInterface;
use Modules\Core\Repositories\Interfaces\ToolUsageRepositoryInterface;
use Throwable;

/**
 * Records first-party tool usage events and security/admin audit logs.
 */
class TelemetryService
{
    public function __construct(
        private readonly ToolUsageRepositoryInterface $toolUsage,
        private readonly AuditLogRepositoryInterface $auditLogs,
    ) {}

    public function recordToolUsage(?User $user, string $toolId, string $path): void
    {
        try {
            $this->toolUsage->recordEvent([
                'user_id' => $user?->getKey(),
                'tool_id' => mb_substr(trim($toolId), 0, 64),
                'path' => mb_substr(trim($path), 0, 255),
                'is_authenticated' => $user !== null,
                'created_at' => now(),
            ]);
        } catch (Throwable) {
            // Never disrupt user requests on telemetry failure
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
